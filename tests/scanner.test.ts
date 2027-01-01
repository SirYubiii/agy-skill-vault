import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { AUTO_CATEGORIES, type WatcherState } from '../shared/types';
import { CurationStore } from '../electron/curationStore';
import {
  assertPathWithinAllowedRoots,
  buildPacks,
  computeSkillId,
  readBundleTextFile,
  readSkillDetail,
  scanAllRoots,
  stripBom,
} from '../electron/scanner';
import { VaultWatcher } from '../electron/watcher';

const tempDirs: string[] = [];

function makeTempDir(prefix: string): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  tempDirs.push(dir);
  return dir;
}

function writeFile(filePath: string, content: string | Buffer): void {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content);
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop()!;
    try {
      fs.rmSync(dir, { recursive: true, force: true });
    } catch {
      // Ignore Windows transient locks in temp cleanup
    }
  }
});

describe('real Antigravity roots scan (read-only)', () => {
  const result = scanAllRoots({ includeContent: true, groupCustomSuites: false });

  it('discovers all 318+ raw and 284+ primary skills across 3 roots', () => {
    expect(result.missingRoots).toEqual([]);
    expect(result.watchedRoots).toHaveLength(3);
    expect(result.stats.totalRaw).toBeGreaterThanOrEqual(318);
    expect(result.stats.totalPrimary).toBeGreaterThanOrEqual(284);
    expect(result.stats.mirrorCount).toBeGreaterThanOrEqual(34);
    expect(result.stats.customCount).toBeGreaterThanOrEqual(34);
    expect(result.stats.pluginCount).toBeGreaterThanOrEqual(27);
    expect(result.stats.builtinCount).toBeGreaterThanOrEqual(21);
    expect(result.skills.every((s) => s.id.length === 16)).toBe(true);
    expect(new Set(result.skills.map((s) => s.id)).size).toBe(result.skills.length);
  });

  it('detects ui-ux-pro-max in ui-design with bundle files excluding __pycache__', () => {
    const skill = result.skills.find(
      (s) => s.root === 'custom' && s.folderName === 'ui-ux-pro-max'
    );
    expect(skill).toBeDefined();
    expect(skill!.autoCategory).toBe('ui-design');
    expect(skill!.lineEnding).toBe('crlf');
    expect(skill!.hasSubdirs).toBe(true);
    expect(skill!.bundleCount).toBeGreaterThanOrEqual(90);

    const detail = readSkillDetail(skill!);
    expect(detail.content.length).toBeGreaterThan(1000);
    expect(detail.rawMarkdown.startsWith('---')).toBe(true);
    const hasPycache = JSON.stringify(detail.bundleTree).includes('__pycache__');
    expect(hasPycache).toBe(false);

    const ref = readBundleTextFile(skill!, 'references/quick-reference.md');
    expect(ref.binary).toBe(false);
    expect(ref.content.length).toBeGreaterThan(10);

    expect(() => readBundleTextFile(skill!, '../../config.json')).toThrow();
  });

  it('parses BOM plugin.json manifests (antislop and ponytail) without error', () => {
    const antislop = result.pluginsMeta.get('antislop');
    const ponytail = result.pluginsMeta.get('ponytail');

    expect(antislop).toBeDefined();
    expect(antislop!.parseWarning).toBeUndefined();
    expect(antislop!.version).toBeTruthy();

    expect(ponytail).toBeDefined();
    expect(ponytail!.parseWarning).toBeUndefined();
    expect(ponytail!.version).toBeTruthy();
  });

  it('flags all 34 mirror copies accurately (openclaw, upstream, figquery)', () => {
    const openclaw = result.skills.filter((s) => s.mirrorKind === 'openclaw');
    const upstream = result.skills.filter((s) => s.mirrorKind === 'upstream');
    const figquery = result.skills.filter((s) => s.mirrorKind === 'figquery');

    expect(openclaw.length).toBe(6);
    expect(upstream.length).toBe(10);
    expect(figquery.length).toBe(18);
    expect(result.skills.filter((s) => s.isMirror).length).toBe(34);
  });

  it('detects duplicate groups including 3 builtin swarm skills with distinct IDs', () => {
    const swarms = result.skills.filter(
      (s) => s.root === 'builtin' && s.name === 'swarm'
    );
    expect(swarms.length).toBe(3);
    expect(new Set(swarms.map((s) => s.id)).size).toBe(3);
    for (const s of swarms) {
      expect(s.duplicateStatus).toBe('diverged');
      expect(s.duplicatePeerIds).toHaveLength(2);
    }

    const identicalPeers = result.skills.filter((s) => s.duplicateStatus === 'identical');
    expect(identicalPeers.length).toBeGreaterThan(0);

    const figmaGen = result.skills.filter(
      (s) => s.pluginId === 'figma' && s.name === 'figma-generate-design'
    );
    expect(figmaGen.length).toBe(2);
    expect(figmaGen[0].duplicateStatus).toBe('diverged');
  });

  it('maps 100% of skills across the 9 categories with zero uncategorized', () => {
    const validIds = new Set(AUTO_CATEGORIES.map((c) => c.id));
    for (const s of result.skills) {
      expect(validIds.has(s.autoCategory)).toBe(true);
    }

    const rawSum = Object.values(result.stats.categoryCountsRaw).reduce((a, b) => a + b, 0);
    const primarySum = Object.values(result.stats.categoryCountsPrimary).reduce((a, b) => a + b, 0);
    expect(rawSum).toBe(result.stats.totalRaw);
    expect(primarySum).toBe(result.stats.totalPrimary);

    // Exact counts if the inventory still matches the 318 audit snapshot
    if (result.stats.totalRaw === 318) {
      expect(result.stats.categoryCountsRaw['science-research']).toBe(70);
      expect(result.stats.categoryCountsRaw['cloud-backend-devops']).toBe(66);
      expect(result.stats.categoryCountsRaw['ui-design']).toBe(58);
      expect(result.stats.categoryCountsRaw['coding-web']).toBe(42);
      expect(result.stats.categoryCountsRaw['ai-agents-system']).toBe(26);
      expect(result.stats.categoryCountsRaw['video-motion']).toBe(20);
      expect(result.stats.categoryCountsRaw['academic-writing']).toBe(16);
      expect(result.stats.categoryCountsRaw['slides-presentations']).toBe(11);
      expect(result.stats.categoryCountsRaw['productivity-workspace']).toBe(9);

      expect(result.stats.categoryCountsPrimary['cloud-backend-devops']).toBe(56);
      expect(result.stats.categoryCountsPrimary['ui-design']).toBe(43);
      expect(result.stats.categoryCountsPrimary['coding-web']).toBe(36);
      expect(result.stats.categoryCountsPrimary['video-motion']).toBe(18);
      expect(result.stats.categoryCountsPrimary['slides-presentations']).toBe(10);
    }
  });

  it('builds unified plugin packs, builtin pack, and optional custom suites', () => {
    const superpowers = result.packs.find((p) => p.id === 'plugin:superpowers');
    expect(superpowers).toBeDefined();
    expect(superpowers!.kind).toBe('plugin-multi');
    expect(superpowers!.totalCount).toBe(15);

    const figma = result.packs.find((p) => p.id === 'plugin:figma');
    expect(figma).toBeDefined();
    expect(figma!.totalCount).toBe(38);
    expect(figma!.primaryCount).toBe(20);
    expect(figma!.mirrorCount).toBe(18);

    const vercel = result.packs.find((p) => p.id === 'plugin:vercel-plugin');
    expect(vercel).toBeDefined();
    expect(vercel!.totalCount).toBe(50);
    expect(vercel!.primaryCount).toBe(40);

    const builtinPack = result.packs.find((p) => p.kind === 'builtin-pack');
    expect(builtinPack).toBeDefined();
    expect(builtinPack!.displayName).toBe('Antigravity Built-in');
    expect(builtinPack!.totalCount).toBe(result.stats.builtinCount);

    // Offline-first: never pass remote http/https logos
    for (const pack of result.packs) {
      if (pack.logoDataUrl) {
        expect(pack.logoDataUrl.startsWith('data:image/')).toBe(true);
      }
      if (pack.description && pack.root !== 'plugin') {
        expect(pack.description).not.toContain('\u2014');
      }
    }

    const withSuites = buildPacks(result.skills, result.pluginsMeta, true);
    const customSuites = withSuites.filter((p) => p.kind === 'custom-suite');
    expect(customSuites.map((p) => p.name).sort()).toEqual([
      'academic-writing-suite',
      'ipb-reports',
      'remotion-suite',
      'slides-suite',
    ]);
  });

  it('reads largest SKILL.md (ppki-ipb) cleanly via readSkillDetail', () => {
    const ppki = result.skills.find((s) => s.name === 'ppki-ipb');
    expect(ppki).toBeDefined();
    expect(ppki!.autoCategory).toBe('academic-writing');
    const detail = readSkillDetail(ppki!);
    expect(detail.rawMarkdown.length).toBeGreaterThan(50000);
    expect(detail.content.length).toBeGreaterThan(50000);
  });
});

describe('synthetic scanner, security, and fallback tests', () => {
  it('strips UTF-8 BOM safely', () => {
    expect(stripBom('\uFEFF{"a":1}')).toBe('{"a":1}');
    expect(stripBom('{"a":1}')).toBe('{"a":1}');
  });

  it('falls back cleanly when SKILL.md has corrupted or missing frontmatter', () => {
    const root = makeTempDir('agy-scan-');
    const custom = path.join(root, 'custom');
    const plugin = path.join(root, 'plugin');
    const builtin = path.join(root, 'builtin');
    fs.mkdirSync(plugin, { recursive: true });
    fs.mkdirSync(builtin, { recursive: true });

    writeFile(
      path.join(custom, 'broken-yaml', 'SKILL.md'),
      '---\nname: [unclosed\ndescription: >-\n  broken\n---\n\n# Broken\n\nParagraf pembuka fallback untuk skill rusak.\n'
    );
    writeFile(
      path.join(custom, 'no-fm', 'SKILL.md'),
      '# Judul\n\nIni deskripsi tanpa frontmatter.\n'
    );
    writeFile(
      path.join(custom, 'multiline-ok', 'SKILL.md'),
      '---\nname: multiline-ok\ndescription: >-\n  Baris pertama.\n  Baris kedua dengan Unicode → sukses.\n---\nBody teks.\n'
    );

    const res = scanAllRoots({
      rootsOverride: { custom, plugin, builtin },
    });

    const broken = res.skills.find((s) => s.folderName === 'broken-yaml');
    expect(broken).toBeDefined();
    expect(broken!.name).toBe('broken-yaml');
    expect(broken!.description).toContain('Paragraf pembuka fallback');
    expect(broken!.parseWarning).toBeTruthy();
    expect(broken!.parseWarning).not.toContain('\u2014');

    const noFm = res.skills.find((s) => s.folderName === 'no-fm');
    expect(noFm).toBeDefined();
    expect(noFm!.name).toBe('no-fm');
    expect(noFm!.description).toContain('Ini deskripsi tanpa frontmatter');
    expect(noFm!.parseWarning).toBeTruthy();

    const ok = res.skills.find((s) => s.folderName === 'multiline-ok');
    expect(ok).toBeDefined();
    expect(ok!.parseWarning).toBeUndefined();
    expect(ok!.description).toBe('Baris pertama. Baris kedua dengan Unicode → sukses.');
  });

  it('rejects path traversal and prefix collision attempts', () => {
    const root = makeTempDir('agy-sec-');
    const allowed = path.join(root, 'allowed');
    const sibling = path.join(root, 'allowed-evil');
    const insideFile = path.join(allowed, 'sub', 'ok.txt');
    const siblingFile = path.join(sibling, 'secret.txt');

    writeFile(insideFile, 'safe');
    writeFile(siblingFile, 'secret');

    expect(assertPathWithinAllowedRoots(insideFile, [allowed])).toBeTruthy();
    expect(() => assertPathWithinAllowedRoots(siblingFile, [allowed])).toThrow();
    expect(() =>
      assertPathWithinAllowedRoots(path.join(allowed, '..', 'allowed-evil', 'secret.txt'), [allowed])
    ).toThrow();
  });

  it('handles binary detection and 128KB truncation in readBundleTextFile', () => {
    const root = makeTempDir('agy-bundle-');
    const custom = path.join(root, 'custom');
    const plugin = path.join(root, 'plugin');
    const builtin = path.join(root, 'builtin');
    fs.mkdirSync(plugin, { recursive: true });
    fs.mkdirSync(builtin, { recursive: true });

    const skillDir = path.join(custom, 'demo-bundle');
    writeFile(
      path.join(skillDir, 'SKILL.md'),
      '---\nname: demo-bundle\ndescription: Demo bundle\n---\nHello\n'
    );
    writeFile(path.join(skillDir, 'data.bin'), Buffer.from([0x41, 0x00, 0x42, 0x43]));
    writeFile(path.join(skillDir, 'big.txt'), 'A'.repeat(140 * 1024));

    const res = scanAllRoots({ rootsOverride: { custom, plugin, builtin } });
    const skill = res.skills[0];

    const binRes = readBundleTextFile(skill, 'data.bin');
    expect(binRes.binary).toBe(true);
    expect(binRes.content).toBe('');

    const bigRes = readBundleTextFile(skill, 'big.txt');
    expect(bigRes.binary).toBe(false);
    expect(bigRes.truncated).toBe(true);
    expect(bigRes.content.length).toBe(128 * 1024);

    expect(() => readBundleTextFile(skill, '../outside.txt')).toThrow();
    expect(() => readBundleTextFile(skill, path.join(root, 'abs.txt'))).toThrow();
  });
});

describe('CurationStore persistence, orphan handling, and backup roundtrip', () => {
  it('persists atomically, handles orphans & restore, and roundtrips backups safely', () => {
    const dir = makeTempDir('agy-store-');
    const storePath = path.join(dir, 'curation.json');
    const backupPath = path.join(dir, 'backup.json');
    const idA = computeSkillId('custom', 'alpha/SKILL.md');
    const idB = computeSkillId('custom', 'beta/SKILL.md');

    const store = new CurationStore(storePath);
    store.load();

    store.upsertCustomCategory({ id: 'skripsi', label: 'Skripsi IPB', description: 'Riset akhir' });
    store.updateSkillCuration(idA, {
      pinned: true,
      customCategory: 'skripsi',
      tags: ['utama', 'ipb'],
      note: 'Catatan penting alpha',
    });
    store.recordUsage(idA, 'open');
    store.recordUsage(idA, 'copy');
    store.setDormantHidden(idB, true);
    store.updatePreferences({ showMirrors: true, dormantDays: 14, groupCustomSuites: true });

    // Reload from disk to verify atomic write durability
    const reloaded = new CurationStore(storePath);
    const data = reloaded.load();
    expect(data.skills[idA].pinned).toBe(true);
    expect(data.skills[idA].tags).toEqual(['utama', 'ipb']);
    expect(data.usage[idA].openCount).toBe(1);
    expect(data.usage[idA].copyCount).toBe(1);
    expect(data.usage[idB].dormantHidden).toBe(true);
    expect(data.preferences.dormantDays).toBe(14);
    expect(data.preferences.groupCustomSuites).toBe(true);

    // Export backup before orphan transition
    const exportRes = reloaded.exportBackupToPath(backupPath);
    expect(exportRes.ok).toBe(true);

    // Simulate skill A disappearing -> moves to orphans instead of losing note/tags/pin
    const prevMap = new Map([[idA, { name: 'alpha', absPath: 'C:/skills/alpha/SKILL.md' }]]);
    const afterDelete = reloaded.reconcileOrphans(
      [{ id: idB, name: 'beta', absPath: 'C:/skills/beta/SKILL.md' }],
      prevMap
    );
    expect(afterDelete.skills[idA]).toBeUndefined();
    expect(afterDelete.orphans[idA]).toBeDefined();
    expect(afterDelete.orphans[idA].lastKnownName).toBe('alpha');
    expect(afterDelete.orphans[idA].curation?.note).toBe('Catatan penting alpha');

    // Simulate skill A reappearing -> restored automatically
    const afterRestore = reloaded.reconcileOrphans([
      { id: idA, name: 'alpha', absPath: 'C:/skills/alpha/SKILL.md' },
      { id: idB, name: 'beta', absPath: 'C:/skills/beta/SKILL.md' },
    ]);
    expect(afterRestore.orphans[idA]).toBeUndefined();
    expect(afterRestore.skills[idA].note).toBe('Catatan penting alpha');
    expect(afterRestore.usage[idA].copyCount).toBe(1);

    // Delete custom category -> clears reference while keeping other curation intact
    const afterCatDelete = reloaded.deleteCustomCategory('skripsi');
    expect(afterCatDelete.customCategories).toHaveLength(0);
    expect(afterCatDelete.skills[idA].customCategory).toBeNull();
    expect(afterCatDelete.skills[idA].pinned).toBe(true);

    // Import backup into fresh store
    const freshPath = path.join(dir, 'fresh.json');
    const fresh = new CurationStore(freshPath);
    fresh.load();
    const importRes = fresh.importBackupFromPath(backupPath);
    expect(importRes.ok).toBe(true);
    expect(importRes.importedCount).toBeGreaterThan(0);
    expect(fresh.getData().skills[idA].customCategory).toBe('skripsi');
    expect(fresh.getData().customCategories[0].id).toBe('skripsi');

    // Reject invalid backup schema cleanly
    const badPath = path.join(dir, 'bad.json');
    writeFile(badPath, '{"version": 99}');
    const badRes = fresh.importBackupFromPath(badPath);
    expect(badRes.ok).toBe(false);
    expect(badRes.error).toBeTruthy();

    // Corrupted main file should NOT be deleted or crash
    const corruptPath = path.join(dir, 'corrupt.json');
    writeFile(corruptPath, '{invalid json');
    const corruptStore = new CurationStore(corruptPath);
    corruptStore.load();
    expect(corruptStore.getLastError()).toBeTruthy();
    expect(fs.readFileSync(corruptPath, 'utf8')).toBe('{invalid json');
  });
});

describe('VaultWatcher live filesystem detection (temp dir only)', () => {
  it('detects add and delete of SKILL.md cleanly with honest states', async () => {
    const dir = makeTempDir('agy-watch-');
    const customRoot = path.join(dir, 'custom');
    fs.mkdirSync(customRoot, { recursive: true });

    const states: WatcherState[] = [];
    const summaries: string[] = [];

    const waitForSummary = (predicate: (s: string) => boolean, timeoutMs = 6000): Promise<string> =>
      new Promise((resolve, reject) => {
        const start = Date.now();
        const check = (): void => {
          const found = summaries.find(predicate);
          if (found) {
            resolve(found);
            return;
          }
          if (Date.now() - start > timeoutMs) {
            reject(new Error(`Timeout waiting for watcher event. Seen: ${JSON.stringify(summaries)}`));
            return;
          }
          setTimeout(check, 50);
        };
        check();
      });

    const watcher = new VaultWatcher({
      roots: [customRoot],
      debounceMs: 120,
      stabilityThresholdMs: 80,
      onChange: (summary) => {
        summaries.push(summary);
      },
      onStateChange: (state) => {
        states.push(state);
      },
    });

    try {
      const initial = await watcher.start();
      expect(initial.status).toBe('watching');
      expect(initial.watchedRoots).toEqual([customRoot]);

      const skillFile = path.join(customRoot, 'live-demo', 'SKILL.md');
      writeFile(
        skillFile,
        '---\nname: live-demo\ndescription: Live watcher test\n---\nHello\n'
      );

      const addSummary = await waitForSummary((s) => s.includes('baru'));
      expect(addSummary).toContain('skill baru terdeteksi');
      expect(addSummary).not.toContain('\u2014');

      fs.rmSync(skillFile, { force: true });
      const delSummary = await waitForSummary((s) => s.includes('dihapus'));
      expect(delSummary).toContain('skill dihapus');
      expect(states.some((s) => s.status === 'watching')).toBe(true);
    } finally {
      await watcher.close();
    }
  });
});
