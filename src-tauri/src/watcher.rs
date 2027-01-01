use crate::scanner::{is_ignored_dir_name, path_to_display_string};
use crate::types::{now_ms, WatcherState, WatcherStatus};
use notify::event::RemoveKind;
use notify::{Event, EventKind, RecommendedWatcher, RecursiveMode, Watcher};
use std::collections::HashSet;
use std::path::{Path, PathBuf};
use std::sync::mpsc::{self, RecvTimeoutError};
use std::sync::{Arc, Mutex};
use std::thread::{self, JoinHandle};
use std::time::Duration;

fn should_ignore_path(path: &Path) -> bool {
    path.components().any(|comp| {
        comp.as_os_str()
            .to_str()
            .is_some_and(is_ignored_dir_name)
    })
}

fn is_relevant_event(event: &Event, path: &Path) -> bool {
    if should_ignore_path(path) {
        return false;
    }
    if matches!(event.kind, EventKind::Remove(RemoveKind::Folder)) {
        return true;
    }
    let Some(base) = path.file_name().and_then(|n| n.to_str()) else {
        return false;
    };
    let lower = base.to_lowercase();
    lower == "skill.md" || lower == "plugin.json" || lower == "config.json"
}

fn normalize_event_key(path: &Path) -> String {
    let raw = path.to_string_lossy().replace('\\', "/");
    if cfg!(windows) {
        raw.to_lowercase()
    } else {
        raw
    }
}

#[derive(Clone, Copy)]
enum PendingKind {
    Add,
    Change,
    Remove,
}

enum WorkerMsg {
    Event(PendingKind, String),
    Stop,
}

fn build_summary(added: &HashSet<String>, changed: &HashSet<String>, removed: &HashSet<String>) -> String {
    let mut parts = Vec::new();
    if !added.is_empty() {
        parts.push(format!("{} skill baru terdeteksi", added.len()));
    }
    if !changed.is_empty() {
        parts.push(format!("{} file diperbarui", changed.len()));
    }
    if !removed.is_empty() {
        parts.push(format!("{} skill dihapus", removed.len()));
    }
    if parts.is_empty() {
        "Perubahan lokal terdeteksi".to_string()
    } else {
        parts.join(", ")
    }
}

pub struct VaultWatcher {
    all_roots: Vec<PathBuf>,
    debounce_ms: u64,
    state: Arc<Mutex<WatcherState>>,
    on_change: Arc<dyn Fn(String) -> Result<u64, String> + Send + Sync>,
    on_state_change: Arc<dyn Fn(WatcherState) + Send + Sync>,
    watcher: Option<RecommendedWatcher>,
    worker_tx: Option<mpsc::Sender<WorkerMsg>>,
    worker_handle: Option<JoinHandle<()>>,
}

impl VaultWatcher {
    pub fn new(
        all_roots: Vec<PathBuf>,
        debounce_ms: u64,
        on_change: Arc<dyn Fn(String) -> Result<u64, String> + Send + Sync>,
        on_state_change: Arc<dyn Fn(WatcherState) + Send + Sync>,
    ) -> Self {
        Self {
            all_roots,
            debounce_ms,
            state: Arc::new(Mutex::new(WatcherState {
                status: WatcherStatus::Scanning,
                watched_roots: Vec::new(),
                missing_roots: Vec::new(),
                last_scan_at: None,
                error_message: None,
                last_change_summary: None,
            })),
            on_change,
            on_state_change,
            watcher: None,
            worker_tx: None,
            worker_handle: None,
        }
    }

    pub fn get_state(&self) -> WatcherState {
        self.state
            .lock()
            .map(|s| s.clone())
            .unwrap_or_else(|e| e.into_inner().clone())
    }

    pub fn update_scan_metadata(&self, last_scan_at: u64, last_change_summary: Option<String>) {
        let snapshot = {
            let mut guard = self.state.lock().unwrap_or_else(|e| e.into_inner());
            guard.last_scan_at = Some(last_scan_at);
            if let Some(summary) = last_change_summary {
                guard.last_change_summary = Some(summary);
            }
            guard.clone()
        };
        (self.on_state_change)(snapshot);
    }

    fn update_state<F: FnOnce(&mut WatcherState)>(&self, f: F) -> WatcherState {
        let snapshot = {
            let mut guard = self.state.lock().unwrap_or_else(|e| e.into_inner());
            f(&mut guard);
            guard.clone()
        };
        (self.on_state_change)(snapshot.clone());
        snapshot
    }

    fn stop_internal(&mut self) {
        self.watcher = None;
        if let Some(tx) = self.worker_tx.take() {
            let _ = tx.send(WorkerMsg::Stop);
        }
        if let Some(handle) = self.worker_handle.take() {
            let _ = handle.join();
        }
    }

    pub fn start(&mut self) -> WatcherState {
        self.stop_internal();

        let mut watched_roots = Vec::new();
        let mut watched_display = Vec::new();
        let mut missing_display = Vec::new();

        for root in &self.all_roots {
            let display = path_to_display_string(root);
            if root.exists() {
                watched_roots.push(root.clone());
                watched_display.push(display);
            } else {
                missing_display.push(display);
            }
        }

        if watched_roots.is_empty() {
            return self.update_state(|s| {
                s.status = WatcherStatus::Error;
                s.watched_roots = Vec::new();
                s.missing_roots = missing_display;
                s.error_message =
                    Some("Tidak ada direktori sumber skill yang ditemukan di disk.".to_string());
            });
        }

        self.update_state(|s| {
            s.status = WatcherStatus::Scanning;
            s.watched_roots = watched_display.clone();
            s.missing_roots = missing_display.clone();
            s.error_message = None;
        });

        let (tx, rx) = mpsc::channel::<WorkerMsg>();
        let debounce = Duration::from_millis(self.debounce_ms);
        let state_arc = Arc::clone(&self.state);
        let on_change = Arc::clone(&self.on_change);
        let on_state_change = Arc::clone(&self.on_state_change);

        let worker_handle = thread::spawn(move || {
            let mut pending_added = HashSet::new();
            let mut pending_changed = HashSet::new();
            let mut pending_removed = HashSet::new();
            let mut has_pending = false;

            loop {
                let recv_res = if has_pending {
                    rx.recv_timeout(debounce)
                } else {
                    rx.recv().map_err(|_| RecvTimeoutError::Disconnected)
                };

                match recv_res {
                    Ok(WorkerMsg::Event(kind, key)) => {
                        match kind {
                            PendingKind::Add => {
                                if pending_removed.remove(&key) {
                                    pending_changed.insert(key);
                                } else {
                                    pending_added.insert(key);
                                }
                            }
                            PendingKind::Change => {
                                if !pending_added.contains(&key) {
                                    pending_changed.insert(key);
                                }
                            }
                            PendingKind::Remove => {
                                if !pending_added.remove(&key) {
                                    pending_changed.remove(&key);
                                    pending_removed.insert(key);
                                }
                            }
                        }
                        has_pending = true;
                    }
                    Ok(WorkerMsg::Stop) | Err(RecvTimeoutError::Disconnected) => break,
                    Err(RecvTimeoutError::Timeout) => {
                        let summary =
                            build_summary(&pending_added, &pending_changed, &pending_removed);
                        pending_added.clear();
                        pending_changed.clear();
                        pending_removed.clear();
                        has_pending = false;

                        let scanning_state = {
                            let mut guard = state_arc.lock().unwrap_or_else(|e| e.into_inner());
                            guard.status = WatcherStatus::Scanning;
                            guard.last_change_summary = Some(summary.clone());
                            guard.clone()
                        };
                        (on_state_change)(scanning_state);

                        match (on_change)(summary.clone()) {
                            Ok(scanned_at) => {
                                let next_state = {
                                    let mut guard =
                                        state_arc.lock().unwrap_or_else(|e| e.into_inner());
                                    guard.status = WatcherStatus::Watching;
                                    guard.last_scan_at = Some(if scanned_at > 0 {
                                        scanned_at
                                    } else {
                                        now_ms()
                                    });
                                    guard.last_change_summary = Some(summary);
                                    guard.error_message = None;
                                    guard.clone()
                                };
                                (on_state_change)(next_state);
                            }
                            Err(err) => {
                                let err_state = {
                                    let mut guard =
                                        state_arc.lock().unwrap_or_else(|e| e.into_inner());
                                    guard.status = WatcherStatus::Error;
                                    guard.error_message = Some(err);
                                    guard.clone()
                                };
                                (on_state_change)(err_state);
                            }
                        }
                    }
                }
            }
        });

        let event_tx = tx.clone();
        let watcher_result = notify::recommended_watcher(move |res: notify::Result<Event>| {
            let Ok(event) = res else {
                return;
            };
            let kind = match event.kind {
                EventKind::Create(_) => PendingKind::Add,
                EventKind::Modify(_) => PendingKind::Change,
                EventKind::Remove(_) => PendingKind::Remove,
                _ => return,
            };
            for path in &event.paths {
                if is_relevant_event(&event, path) {
                    let key = normalize_event_key(path);
                    let _ = event_tx.send(WorkerMsg::Event(kind, key));
                }
            }
        });

        let mut watcher = match watcher_result {
            Ok(w) => w,
            Err(err) => {
                let _ = tx.send(WorkerMsg::Stop);
                let _ = worker_handle.join();
                return self.update_state(|s| {
                    s.status = WatcherStatus::Error;
                    s.watched_roots = Vec::new();
                    s.missing_roots = missing_display;
                    s.error_message = Some(format!("Watcher gagal dipasang: {err}"));
                });
            }
        };

        let mut actually_watched = Vec::new();
        let mut watch_errors = Vec::new();
        for root in &watched_roots {
            match watcher.watch(root, RecursiveMode::Recursive) {
                Ok(()) => actually_watched.push(path_to_display_string(root)),
                Err(err) => watch_errors.push(format!(
                    "{}: {err}",
                    path_to_display_string(root)
                )),
            }
        }

        if actually_watched.is_empty() {
            let _ = tx.send(WorkerMsg::Stop);
            let _ = worker_handle.join();
            return self.update_state(|s| {
                s.status = WatcherStatus::Error;
                s.watched_roots = Vec::new();
                s.missing_roots = missing_display;
                s.error_message = Some(format!(
                    "Gagal memantau direktori skill: {}",
                    watch_errors.join("; ")
                ));
            });
        }

        self.watcher = Some(watcher);
        self.worker_tx = Some(tx);
        self.worker_handle = Some(worker_handle);

        self.update_state(|s| {
            s.status = WatcherStatus::Watching;
            s.watched_roots = actually_watched;
            s.missing_roots = missing_display;
            s.error_message = if watch_errors.is_empty() {
                None
            } else {
                Some(watch_errors.join("; "))
            };
        })
    }

    pub fn retry(&mut self) -> WatcherState {
        self.update_state(|s| {
            s.status = WatcherStatus::Reconnecting;
            s.error_message = None;
        });
        self.start()
    }
}

impl Drop for VaultWatcher {
    fn drop(&mut self) {
        self.stop_internal();
    }
}
