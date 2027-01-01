mod curation_store;
mod scanner;
mod types;
mod watcher;

use curation_store::{default_curation_file_path, ActiveSkillRef, CurationStore};
use scanner::{
    assert_path_within_allowed_roots, build_packs, default_skill_roots, path_to_display_string,
    read_bundle_text_file as scanner_read_bundle_text_file,
    read_skill_detail as scanner_read_skill_detail, scan_all_roots, PluginMeta, SkillRootsConfig,
};
use std::collections::{BTreeMap, HashMap};
use std::path::{Path, PathBuf};
use std::process::Command;
use std::sync::{Arc, Mutex};
use tauri::{AppHandle, Emitter, Manager, State};
use types::{
    today_iso_date, BackupOperationResult, BundleTextFileResult, CopyResult, CurationStoreData,
    CustomCategoryDef, OkResult, SkillCurationPatch, SkillDetailResult, SkillEntry,
    UserPreferencesPatch, VaultSnapshot, WatcherState, WatcherStatus,
};
use watcher::VaultWatcher;

const EVENT_VAULT_UPDATED: &str = "vault:updated";
const EVENT_WATCHER_STATE: &str = "vault:watcher-state";

#[cfg(target_os = "windows")]
const CREATE_NO_WINDOW: u32 = 0x0800_0000;

struct VaultCore {
    store: CurationStore,
    roots: SkillRootsConfig,
    allowed_roots: Vec<PathBuf>,
    skills: Vec<SkillEntry>,
    plugins_meta: BTreeMap<String, PluginMeta>,
    snapshot: Option<VaultSnapshot>,
}

impl VaultCore {
    fn new(roots: SkillRootsConfig) -> Self {
        let allowed_roots = roots.allowed_root_paths();
        let mut store = CurationStore::new(default_curation_file_path());
        store.load();
        if let Some(err) = store.get_last_error() {
            eprintln!("[AGY Skill Vault] {err}");
        }

        Self {
            store,
            roots,
            allowed_roots,
            skills: Vec::new(),
            plugins_meta: BTreeMap::new(),
            snapshot: None,
        }
    }

    fn perform_scan(
        &mut self,
        watcher_state_override: Option<WatcherState>,
        change_summary: Option<String>,
    ) -> VaultSnapshot {
        let prev_map: HashMap<String, (String, String)> = self
            .skills
            .iter()
            .map(|s| (s.id.clone(), (s.name.clone(), s.abs_path.clone())))
            .collect();
        let group_custom_suites = self.store.get_data().preferences.group_custom_suites;

        let result = scan_all_roots(&self.roots, group_custom_suites, true);

        let active_refs: Vec<ActiveSkillRef> = result
            .skills
            .iter()
            .map(|s| ActiveSkillRef {
                id: s.id.clone(),
                name: s.name.clone(),
                abs_path: s.abs_path.clone(),
            })
            .collect();

        // Guard against temporarily missing all roots wiping curation into orphans
        let curation = if !result.watched_roots.is_empty() {
            self.store.reconcile_orphans(&active_refs, &prev_map)
        } else {
            self.store.get_data()
        };

        let mut next_watcher = watcher_state_override.unwrap_or_else(|| {
            self.snapshot
                .as_ref()
                .map(|s| s.watcher.clone())
                .unwrap_or(WatcherState {
                    status: WatcherStatus::Watching,
                    watched_roots: Vec::new(),
                    missing_roots: Vec::new(),
                    last_scan_at: None,
                    error_message: None,
                    last_change_summary: None,
                })
        });
        next_watcher.watched_roots = result.watched_roots;
        next_watcher.missing_roots = result.missing_roots;
        next_watcher.last_scan_at = Some(result.scanned_at);
        if let Some(summary) = change_summary {
            next_watcher.last_change_summary = Some(summary);
        }

        self.skills = result.skills.clone();
        self.plugins_meta = result.plugins_meta;

        let snapshot = VaultSnapshot {
            skills: result.skills,
            packs: result.packs,
            curation,
            watcher: next_watcher,
            stats: result.stats,
        };
        self.snapshot = Some(snapshot.clone());
        snapshot
    }

    fn sync_curation(&mut self, curation: CurationStoreData, rebuild_packs: bool) -> VaultSnapshot {
        let Some(ref mut snapshot) = self.snapshot else {
            return self.perform_scan(None, None);
        };
        snapshot.curation = curation;
        if rebuild_packs {
            snapshot.packs = build_packs(
                &self.skills,
                &self.plugins_meta,
                snapshot.curation.preferences.group_custom_suites,
            );
        }
        snapshot.clone()
    }

    fn get_skill_by_id(&self, skill_id: &str) -> Result<SkillEntry, String> {
        self.skills
            .iter()
            .find(|s| s.id == skill_id)
            .cloned()
            .ok_or_else(|| "Skill tidak ditemukan di indeks lokal.".to_string())
    }
}

pub struct AppState {
    core: Arc<Mutex<VaultCore>>,
    watcher: Arc<Mutex<VaultWatcher>>,
}

#[tauri::command]
fn get_snapshot(state: State<'_, AppState>) -> Result<VaultSnapshot, String> {
    let mut core = state.core.lock().map_err(|_| "State aplikasi terkunci.".to_string())?;
    if let Some(ref snapshot) = core.snapshot {
        return Ok(snapshot.clone());
    }
    Ok(core.perform_scan(None, None))
}

#[tauri::command]
fn rescan(app: AppHandle, state: State<'_, AppState>) -> Result<VaultSnapshot, String> {
    let watcher_state = state
        .watcher
        .lock()
        .map(|w| w.get_state())
        .ok();
    let snapshot = {
        let mut core = state.core.lock().map_err(|_| "State aplikasi terkunci.".to_string())?;
        core.perform_scan(watcher_state, Some("Pemindaian manual selesai".to_string()))
    };
    if let Some(scanned_at) = snapshot.watcher.last_scan_at {
        if let Ok(watcher) = state.watcher.lock() {
            watcher.update_scan_metadata(scanned_at, Some("Pemindaian manual selesai".to_string()));
        }
    }
    let _ = app.emit(EVENT_VAULT_UPDATED, &snapshot);
    Ok(snapshot)
}

#[tauri::command]
fn retry_watcher(state: State<'_, AppState>) -> Result<WatcherState, String> {
    let mut watcher = state
        .watcher
        .lock()
        .map_err(|_| "Watcher sedang sibuk.".to_string())?;
    Ok(watcher.retry())
}

#[tauri::command]
fn read_skill_detail(
    state: State<'_, AppState>,
    skill_id: String,
) -> Result<SkillDetailResult, String> {
    let skill = {
        let core = state.core.lock().map_err(|_| "State aplikasi terkunci.".to_string())?;
        core.get_skill_by_id(&skill_id)?
    };
    scanner_read_skill_detail(&skill)
}

#[tauri::command]
fn read_bundle_text_file(
    state: State<'_, AppState>,
    skill_id: String,
    rel_path: String,
) -> Result<BundleTextFileResult, String> {
    let skill = {
        let core = state.core.lock().map_err(|_| "State aplikasi terkunci.".to_string())?;
        core.get_skill_by_id(&skill_id)?
    };
    scanner_read_bundle_text_file(&skill, &rel_path)
}

#[tauri::command]
fn open_in_explorer(state: State<'_, AppState>, skill_id: String) -> Result<OkResult, String> {
    let safe_path = {
        let core = state.core.lock().map_err(|_| "State aplikasi terkunci.".to_string())?;
        let skill = match core.get_skill_by_id(&skill_id) {
            Ok(s) => s,
            Err(err) => return Ok(OkResult { ok: false, error: Some(err) }),
        };
        match assert_path_within_allowed_roots(Path::new(&skill.abs_path), &core.allowed_roots) {
            Ok(p) => p,
            Err(err) => return Ok(OkResult { ok: false, error: Some(err) }),
        }
    };

    let display = path_to_display_string(&safe_path);

    #[cfg(target_os = "windows")]
    let spawn_res = {
        use std::os::windows::process::CommandExt;
        Command::new("explorer")
            .raw_arg(format!("/select,\"{display}\""))
            .spawn()
    };

    #[cfg(target_os = "macos")]
    let spawn_res = Command::new("open").args(["-R", &display]).spawn();

    #[cfg(all(not(target_os = "windows"), not(target_os = "macos")))]
    let spawn_res = {
        let parent = safe_path.parent().unwrap_or(&safe_path);
        Command::new("xdg-open").arg(parent).spawn()
    };

    match spawn_res {
        Ok(_) => Ok(OkResult { ok: true, error: None }),
        Err(err) => Ok(OkResult {
            ok: false,
            error: Some(format!("Gagal membuka Explorer: {err}")),
        }),
    }
}

#[tauri::command]
fn open_in_editor(state: State<'_, AppState>, skill_id: String) -> Result<OkResult, String> {
    let safe_path = {
        let core = state.core.lock().map_err(|_| "State aplikasi terkunci.".to_string())?;
        let skill = match core.get_skill_by_id(&skill_id) {
            Ok(s) => s,
            Err(err) => return Ok(OkResult { ok: false, error: Some(err) }),
        };
        match assert_path_within_allowed_roots(Path::new(&skill.abs_path), &core.allowed_roots) {
            Ok(p) => p,
            Err(err) => return Ok(OkResult { ok: false, error: Some(err) }),
        }
    };

    let display = path_to_display_string(&safe_path);

    #[cfg(target_os = "windows")]
    let spawn_res = {
        use std::os::windows::process::CommandExt;
        Command::new("cmd")
            .args(["/C", "start", "", &display])
            .creation_flags(CREATE_NO_WINDOW)
            .spawn()
    };

    #[cfg(target_os = "macos")]
    let spawn_res = Command::new("open").arg(&display).spawn();

    #[cfg(all(not(target_os = "windows"), not(target_os = "macos")))]
    let spawn_res = Command::new("xdg-open").arg(&display).spawn();

    match spawn_res {
        Ok(_) => Ok(OkResult { ok: true, error: None }),
        Err(err) => Ok(OkResult {
            ok: false,
            error: Some(format!("Gagal membuka file di editor: {err}")),
        }),
    }
}

#[tauri::command]
fn copy_to_clipboard(text: String) -> Result<CopyResult, String> {
    let mut clipboard =
        arboard::Clipboard::new().map_err(|e| format!("Clipboard tidak tersedia: {e}"))?;
    clipboard
        .set_text(text)
        .map_err(|e| format!("Gagal menyalin ke clipboard: {e}"))?;
    Ok(CopyResult { ok: true })
}

#[tauri::command]
fn update_skill_curation(
    state: State<'_, AppState>,
    skill_id: String,
    patch: SkillCurationPatch,
) -> Result<VaultSnapshot, String> {
    let mut core = state.core.lock().map_err(|_| "State aplikasi terkunci.".to_string())?;
    let curation = core.store.update_skill_curation(&skill_id, patch)?;
    Ok(core.sync_curation(curation, false))
}

#[tauri::command]
fn record_usage(
    state: State<'_, AppState>,
    skill_id: String,
    event: String,
) -> Result<VaultSnapshot, String> {
    let mut core = state.core.lock().map_err(|_| "State aplikasi terkunci.".to_string())?;
    let curation = core.store.record_usage(&skill_id, &event)?;
    Ok(core.sync_curation(curation, false))
}

#[tauri::command]
fn set_dormant_hidden(
    state: State<'_, AppState>,
    skill_id: String,
    hidden: bool,
) -> Result<VaultSnapshot, String> {
    let mut core = state.core.lock().map_err(|_| "State aplikasi terkunci.".to_string())?;
    let curation = core.store.set_dormant_hidden(&skill_id, hidden)?;
    Ok(core.sync_curation(curation, false))
}

#[tauri::command]
fn upsert_custom_category(
    state: State<'_, AppState>,
    category: CustomCategoryDef,
) -> Result<VaultSnapshot, String> {
    let mut core = state.core.lock().map_err(|_| "State aplikasi terkunci.".to_string())?;
    let curation = core.store.upsert_custom_category(category)?;
    Ok(core.sync_curation(curation, false))
}

#[tauri::command]
fn delete_custom_category(
    state: State<'_, AppState>,
    category_id: String,
) -> Result<VaultSnapshot, String> {
    let mut core = state.core.lock().map_err(|_| "State aplikasi terkunci.".to_string())?;
    let curation = core.store.delete_custom_category(&category_id)?;
    Ok(core.sync_curation(curation, false))
}

#[tauri::command]
fn update_preferences(
    app: AppHandle,
    state: State<'_, AppState>,
    patch: UserPreferencesPatch,
) -> Result<VaultSnapshot, String> {
    let (snapshot, rebuild_packs) = {
        let mut core = state.core.lock().map_err(|_| "State aplikasi terkunci.".to_string())?;
        let prev_group = core.store.get_data().preferences.group_custom_suites;
        let curation = core.store.update_preferences(patch)?;
        let rebuild = prev_group != curation.preferences.group_custom_suites;
        let snapshot = core.sync_curation(curation, rebuild);
        (snapshot, rebuild)
    };
    if rebuild_packs {
        let _ = app.emit(EVENT_VAULT_UPDATED, &snapshot);
    }
    Ok(snapshot)
}

#[tauri::command]
fn purge_orphan(state: State<'_, AppState>, skill_id: String) -> Result<VaultSnapshot, String> {
    let mut core = state.core.lock().map_err(|_| "State aplikasi terkunci.".to_string())?;
    let curation = core.store.purge_orphan(&skill_id)?;
    Ok(core.sync_curation(curation, false))
}

#[tauri::command]
async fn export_backup(state: State<'_, AppState>) -> Result<BackupOperationResult, String> {
    let default_name = format!("agy-skill-vault-backup-{}.json", today_iso_date());
    let docs_dir = dirs::document_dir().or_else(dirs::home_dir);

    let selected = tauri::async_runtime::spawn_blocking(move || {
        let mut dialog = rfd::FileDialog::new()
            .set_title("Ekspor Cadangan Metadata AGY Skill Vault")
            .set_file_name(&default_name)
            .add_filter("JSON Backup", &["json"]);
        if let Some(dir) = docs_dir {
            dialog = dialog.set_directory(dir);
        }
        dialog.save_file()
    })
    .await
    .map_err(|e| format!("Dialog simpan gagal: {e}"))?;

    let Some(file_path) = selected else {
        return Ok(BackupOperationResult {
            ok: false,
            canceled: Some(true),
            file_path: None,
            error: None,
            imported_count: None,
        });
    };

    let core = state.core.lock().map_err(|_| "State aplikasi terkunci.".to_string())?;
    Ok(core.store.export_backup_to_path(&file_path))
}

#[tauri::command]
async fn import_backup(
    app: AppHandle,
    state: State<'_, AppState>,
) -> Result<BackupOperationResult, String> {
    let docs_dir = dirs::document_dir().or_else(dirs::home_dir);

    let selected = tauri::async_runtime::spawn_blocking(move || {
        let mut dialog = rfd::FileDialog::new()
            .set_title("Impor Cadangan Metadata AGY Skill Vault")
            .add_filter("JSON Backup", &["json"]);
        if let Some(dir) = docs_dir {
            dialog = dialog.set_directory(dir);
        }
        dialog.pick_file()
    })
    .await
    .map_err(|e| format!("Dialog pilih file gagal: {e}"))?;

    let Some(file_path) = selected else {
        return Ok(BackupOperationResult {
            ok: false,
            canceled: Some(true),
            file_path: None,
            error: None,
            imported_count: None,
        });
    };

    let (result, updated_snapshot) = {
        let mut core = state.core.lock().map_err(|_| "State aplikasi terkunci.".to_string())?;
        let import_res = core.store.import_backup_from_path(&file_path);
        let snap = if import_res.ok {
            let curation = core.store.get_data();
            Some(core.sync_curation(curation, true))
        } else {
            None
        };
        (import_res, snap)
    };

    if let Some(snapshot) = updated_snapshot {
        let _ = app.emit(EVENT_VAULT_UPDATED, &snapshot);
    }

    Ok(result)
}

pub fn run() {
    tauri::Builder::default()
        .setup(|app| {
            let roots = default_skill_roots();
            let allowed_roots = roots.allowed_root_paths();
            let core = Arc::new(Mutex::new(VaultCore::new(roots)));

            // Perform initial scan before starting watcher so lastScanAt is preserved
            let initial_snapshot = {
                let mut guard = core.lock().unwrap_or_else(|e| e.into_inner());
                guard.perform_scan(None, None)
            };

            let app_handle_for_change = app.handle().clone();
            let core_for_change = Arc::clone(&core);
            let on_change = Arc::new(move |summary: String| -> Result<u64, String> {
                let snapshot = {
                    let mut guard = core_for_change
                        .lock()
                        .map_err(|_| "State aplikasi terkunci.".to_string())?;
                    guard.perform_scan(None, Some(summary))
                };
                let scanned_at = snapshot.watcher.last_scan_at.unwrap_or(0);
                let _ = app_handle_for_change.emit(EVENT_VAULT_UPDATED, &snapshot);
                Ok(scanned_at)
            });

            let app_handle_for_state = app.handle().clone();
            let core_for_state = Arc::clone(&core);
            let on_state_change = Arc::new(move |watcher_state: WatcherState| {
                if let Ok(mut guard) = core_for_state.lock() {
                    if let Some(ref mut snapshot) = guard.snapshot {
                        snapshot.watcher = watcher_state.clone();
                    }
                }
                let _ = app_handle_for_state.emit(EVENT_WATCHER_STATE, &watcher_state);
            });

            let mut watcher = VaultWatcher::new(allowed_roots, 350, on_change, on_state_change);

            // Preserve initial lastScanAt instead of resetting to None
            if let Some(last_scan_at) = initial_snapshot.watcher.last_scan_at {
                watcher.update_scan_metadata(
                    last_scan_at,
                    initial_snapshot.watcher.last_change_summary.clone(),
                );
            }

            watcher.start();

            app.manage(AppState {
                core,
                watcher: Arc::new(Mutex::new(watcher)),
            });

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            get_snapshot,
            rescan,
            retry_watcher,
            read_skill_detail,
            read_bundle_text_file,
            open_in_explorer,
            open_in_editor,
            copy_to_clipboard,
            update_skill_curation,
            record_usage,
            set_dormant_hidden,
            upsert_custom_category,
            delete_custom_category,
            update_preferences,
            purge_orphan,
            export_backup,
            import_backup,
        ])
        .run(tauri::generate_context!())
        .expect("error while running AGY Skill Vault");
}
