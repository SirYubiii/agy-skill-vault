import fs from 'node:fs';
import path from 'node:path';
import chokidar, { type FSWatcher } from 'chokidar';
import type { WatcherState } from '../shared/types';

const IGNORED_SEGMENTS = new Set(['node_modules', '.git', '__pycache__']);

function shouldIgnorePath(targetPath: string): boolean {
  const parts = targetPath.split(/[\\/]/);
  return parts.some((part) => IGNORED_SEGMENTS.has(part));
}

function isRelevantEvent(eventName: string, filePath: string): boolean {
  if (eventName === 'unlinkDir') return true;
  const base = path.basename(filePath).toLowerCase();
  return base === 'skill.md' || base === 'plugin.json' || base === 'config.json';
}

export interface VaultWatcherOptions {
  roots: string[];
  debounceMs?: number;
  stabilityThresholdMs?: number;
  onChange: (summary: string) => void | Promise<void>;
  onStateChange: (state: WatcherState) => void;
}

export class VaultWatcher {
  private readonly allRoots: string[];
  private readonly debounceMs: number;
  private readonly stabilityThresholdMs: number;
  private readonly onChange: (summary: string) => void | Promise<void>;
  private readonly onStateChange: (state: WatcherState) => void;

  private watcher: FSWatcher | null = null;
  private debounceTimer: ReturnType<typeof setTimeout> | null = null;
  private pendingAdded = new Set<string>();
  private pendingChanged = new Set<string>();
  private pendingRemoved = new Set<string>();
  private closed = false;

  private state: WatcherState = {
    status: 'scanning',
    watchedRoots: [],
    missingRoots: [],
    lastScanAt: null,
  };

  constructor(options: VaultWatcherOptions) {
    this.allRoots = options.roots;
    this.debounceMs = options.debounceMs ?? 350;
    this.stabilityThresholdMs = options.stabilityThresholdMs ?? 250;
    this.onChange = options.onChange;
    this.onStateChange = options.onStateChange;
  }

  getState(): WatcherState {
    return { ...this.state };
  }

  updateScanMetadata(lastScanAt: number, lastChangeSummary?: string): void {
    this.emitState({
      lastScanAt,
      ...(lastChangeSummary ? { lastChangeSummary } : {}),
    });
  }

  private emitState(patch: Partial<WatcherState>): void {
    this.state = { ...this.state, ...patch };
    this.onStateChange(this.getState());
  }

  private buildSummary(): string {
    const added = this.pendingAdded.size;
    const changed = this.pendingChanged.size;
    const removed = this.pendingRemoved.size;

    const parts: string[] = [];
    if (added > 0) parts.push(`${added} skill baru terdeteksi`);
    if (changed > 0) parts.push(`${changed} file diperbarui`);
    if (removed > 0) parts.push(`${removed} skill dihapus`);

    return parts.length > 0 ? parts.join(', ') : 'Perubahan lokal terdeteksi';
  }

  private scheduleFlush(): void {
    if (this.closed) return;
    if (this.debounceTimer) clearTimeout(this.debounceTimer);

    this.debounceTimer = setTimeout(() => {
      this.debounceTimer = null;
      const summary = this.buildSummary();
      this.pendingAdded.clear();
      this.pendingChanged.clear();
      this.pendingRemoved.clear();

      this.emitState({ status: 'scanning', lastChangeSummary: summary });
      Promise.resolve(this.onChange(summary))
        .then(() => {
          if (!this.closed && this.watcher) {
            this.emitState({
              status: 'watching',
              lastScanAt: Date.now(),
              lastChangeSummary: summary,
              errorMessage: undefined,
            });
          }
        })
        .catch((err) => {
          const msg = err instanceof Error ? err.message : 'Gagal memindai ulang perubahan.';
          if (!this.closed) {
            this.emitState({ status: 'error', errorMessage: msg });
          }
        });
    }, this.debounceMs);
  }

  private recordEvent(eventName: 'add' | 'change' | 'unlink' | 'unlinkDir', filePath: string): void {
    if (!isRelevantEvent(eventName, filePath)) return;
    const norm = path.resolve(filePath).toLowerCase();

    if (eventName === 'add') {
      if (this.pendingRemoved.has(norm)) {
        this.pendingRemoved.delete(norm);
        this.pendingChanged.add(norm);
      } else {
        this.pendingAdded.add(norm);
      }
    } else if (eventName === 'change') {
      if (!this.pendingAdded.has(norm)) {
        this.pendingChanged.add(norm);
      }
    } else {
      if (this.pendingAdded.has(norm)) {
        this.pendingAdded.delete(norm);
      } else {
        this.pendingChanged.delete(norm);
        this.pendingRemoved.add(norm);
      }
    }

    this.scheduleFlush();
  }

  async start(): Promise<WatcherState> {
    this.closed = false;
    await this.stopWatcherOnly();

    const watchedRoots = this.allRoots.filter((r) => fs.existsSync(r));
    const missingRoots = this.allRoots.filter((r) => !fs.existsSync(r));

    if (watchedRoots.length === 0) {
      this.emitState({
        status: 'error',
        watchedRoots: [],
        missingRoots,
        errorMessage: 'Tidak ada direktori sumber skill yang ditemukan di disk.',
      });
      return this.getState();
    }

    this.emitState({
      status: 'scanning',
      watchedRoots,
      missingRoots,
      errorMessage: undefined,
    });

    try {
      const watcher = chokidar.watch(watchedRoots, {
        ignoreInitial: true,
        persistent: true,
        awaitWriteFinish: {
          stabilityThreshold: this.stabilityThresholdMs,
          pollInterval: 50,
        },
        ignored: (targetPath) => shouldIgnorePath(targetPath),
      });

      await new Promise<void>((resolve, reject) => {
        let settled = false;
        const onReady = (): void => {
          if (settled) return;
          settled = true;
          watcher.off('error', onInitError);
          resolve();
        };
        const onInitError = (err: unknown): void => {
          if (settled) return;
          settled = true;
          watcher.off('ready', onReady);
          reject(err);
        };
        watcher.once('ready', onReady);
        watcher.once('error', onInitError);
      });

      watcher.on('add', (p) => this.recordEvent('add', p));
      watcher.on('change', (p) => this.recordEvent('change', p));
      watcher.on('unlink', (p) => this.recordEvent('unlink', p));
      watcher.on('unlinkDir', (p) => this.recordEvent('unlinkDir', p));
      watcher.on('error', (err) => {
        const msg = err instanceof Error ? err.message : 'Pemantauan filesystem terhenti.';
        if (!this.closed) {
          this.emitState({ status: 'error', errorMessage: msg });
        }
      });

      this.watcher = watcher;
      this.emitState({
        status: 'watching',
        watchedRoots,
        missingRoots,
        errorMessage: undefined,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Watcher gagal dipasang.';
      this.emitState({
        status: 'error',
        watchedRoots: [],
        missingRoots,
        errorMessage: msg,
      });
    }

    return this.getState();
  }

  async retry(): Promise<WatcherState> {
    this.emitState({ status: 'reconnecting', errorMessage: undefined });
    return this.start();
  }

  private async stopWatcherOnly(): Promise<void> {
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
      this.debounceTimer = null;
    }
    this.pendingAdded.clear();
    this.pendingChanged.clear();
    this.pendingRemoved.clear();

    if (this.watcher) {
      const old = this.watcher;
      this.watcher = null;
      await old.close().catch(() => {});
    }
  }

  async close(): Promise<void> {
    this.closed = true;
    await this.stopWatcherOnly();
  }
}
