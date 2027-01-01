# Local Antigravity Skill Inventory Audit

**Project:** AGY Skill Vault (Desktop App)
**Audit scope:** Read-only inspection of the three local Antigravity skill roots and `C:\Users\Ayubi\.gemini\config\` manifests on Windows.
**Status:** Verified directly from disk using Python 3.12 (`PyYAML`, strict UTF-8 / BOM checks, SHA-256 duplicate hashing).

---

## 1. Executive Summary

- **Total `SKILL.md` files on disk:** **318** (all exact uppercase `SKILL.md`; 0 lowercase/mixed-case variants).
- **Root breakdown:**
  - Custom skills (`C:\Users\Ayubi\.gemini\config\skills`): **34** (10.7%, including newly added `ui-ux-pro-max`)
  - Plugin skills (`C:\Users\Ayubi\.gemini\config\plugins`): **263** (82.7%) across **27** installed plugin directories
  - Built-in skills (`C:\Users\Ayubi\.gemini\antigravity\builtin\skills`): **21** (6.6%)
- **Canonical vs. raw count:**
  - Excluding **34** nested/vendored plugin mirror files (`.openclaw/` = 6, `upstream/` = 10, `skills-figquery/` = 18) leaves **284** primary `SKILL.md` entries.
  - Unique frontmatter `name` values across all 318 files: **267** (**51** extra copies spread across **38** duplicate `name` groups: 20 byte-identical, 18 diverged).
- **Total footprint:** **4,010,057 bytes** (~3.82 MiB) of `SKILL.md` markdown across **2,882 total files** inside the 318 skill directories (including 96 files in `custom:ui-ux-pro-max/`, of which 3 are `__pycache__`).
- **Parser readiness:** **0** missing frontmatter blocks, **0** YAML parse errors, **0** missing `name` or `description` fields, **0** non-UTF-8 `SKILL.md` files, and **0** UTF-8 BOMs inside `SKILL.md` files.
- **Key Windows/scanner gotchas found:**
  1. **2 `plugin.json` manifests have a UTF-8 BOM** (`antislop/plugin.json` and `ponytail/plugin.json`), which breaks strict `JSON.parse()` / `encoding="utf-8"` readers unless stripped (`utf-8-sig` or `.replace(/^\uFEFF/, '')`).
  2. **37 non-standard plugin `SKILL.md` paths** break naive `<plugin>/skills/<skill>/SKILL.md` scanners.
  3. **16 unique top-level YAML frontmatter keys** exist across roots (plus **28** `metadata.*` subkeys), requiring an extensible parser rather than a fixed `{ name, description }` struct.
  4. **117 files use YAML multiline block scalars** (`>-`, `>`, `|`), including **115 multiline descriptions**.
  5. **45 files use CRLF (`\r\n`)** line endings and **273 use LF (`\n`)**; **239 files contain non-ASCII Unicode** (emojis, arrows, CJK, Indonesian/typographic punctuation).

---

## 2. Inventory by Root

| Root Key | Path | `SKILL.md` Count | Share | Standard Layout | Notes |
| --- | --- | ---: | ---: | --- | --- |
| `custom` | `C:\Users\Ayubi\.gemini\config\skills` | 34 | 10.7% | `<skill>/SKILL.md` | 100% standard depth (2 path segments). 6 overlap with `ponytail` plugin. Includes `ui-ux-pro-max`. |
| `plugin` | `C:\Users\Ayubi\.gemini\config\plugins` | 263 | 82.7% | `<plugin>/skills/<skill>/SKILL.md` | 226 standard paths + 37 non-standard paths across 27 plugins. |
| `builtin` | `C:\Users\Ayubi\.gemini\antigravity\builtin\skills` | 21 | 6.6% | `<skill>/SKILL.md` | 100% standard depth. 3 files share `name: swarm`. |
| **Total** | | **318** | **100.0%** | | **267** unique frontmatter names; **284** excluding mirror folders. |

### File Size and Line Count Distribution (`SKILL.md` only)

| Metric | Value | File |
| --- | --- | --- |
| Smallest (bytes) | 427 B (12 lines) | `builtin:memory/SKILL.md` |
| Median (p50 bytes) | 8,544 B | `plugin:chemistry/skills/literature_search_openalex/SKILL.md` |
| p90 (bytes) | 26,669 B | `plugin:figma/skills/figma-code-connect/SKILL.md` |
| Largest (bytes) | 102,665 B (954 lines) | `custom:ppki-ipb/SKILL.md` |
| Median (p50 lines) | 152 lines | `plugin:chrome-devtools-plugin/skills/cookie-debugging/SKILL.md` |
| p90 (lines) | 449 lines | `plugin:gslides/skills/gslides/SKILL.md` |
| Longest (lines) | 1,500 lines | `plugin:vercel-plugin/skills/vercel-sandbox/SKILL.md` |
| Largest skill folder | 218 files total | `custom:academic-paper/` |

*(Newly added custom skill check: `custom:ui-ux-pro-max/SKILL.md` is **18,973 B**, **245 lines**, CRLF, valid UTF-8 without BOM, contains non-ASCII Unicode, frontmatter keys `name` + `description` only, and bundles **96** files across `data/` (40 files), `references/` (2 files: `pro-rules.md`, `quick-reference.md`), and `scripts/` (53 files incl. 3 `__pycache__`; 93 files total excluding `__pycache__`).)*

Top 5 largest `SKILL.md` files:
1. `custom:ppki-ipb/SKILL.md` (102,665 B, 954 lines)
2. `custom:academic-paper/SKILL.md` (71,490 B, 690 lines)
3. `custom:academic-pipeline/SKILL.md` (60,478 B, 777 lines)
4. `custom:academic-paper-reviewer/SKILL.md` (58,947 B, 573 lines)
5. `plugin:antislop/skills/antislop/SKILL.md` (54,543 B, 701 lines)

Top 5 smallest `SKILL.md` files:
1. `builtin:memory/SKILL.md` (427 B, 12 lines)
2. `plugin:invideo/skills/runway-to-invideo/SKILL.md` (552 B, 14 lines)
3. `plugin:invideo/skills/magnific-to-invideo/SKILL.md` (554 B, 14 lines)
4. `plugin:invideo/skills/higgsfield-to-invideo/SKILL.md` (568 B, 14 lines)
5. `plugin:invideo/skills/openedit-to-invideo/SKILL.md` (574 B, 14 lines)

---

## 3. Config-Level Manifests (`C:\Users\Ayubi\.gemini\config\`)

The expected manifest filenames `skills.json`, `plugins.json`, and root `plugin.json` do **not** exist. Instead, Antigravity stores state in these four JSON files:

| File | Exists | Size | Top-Level Keys / Role |
| --- | --- | ---: | --- |
| `skills.json` | No | - | Not present. Custom skills are discovered by folder scan. |
| `plugins.json` | No | - | Not present. |
| `plugin.json` | No | - | Only present inside individual plugin folders (all 27 plugins have one). |
| `config.json` | Yes | 8,102 B | `plugins` (28 entries), `sidecars` (6 entries), `userSettings` (18 keys). Tracks plugin `enabled`, `installedFrom`, and `installProvenance`. |
| `import_manifest.json` | Yes | 21 B | `{"imports": null}`. |
| `mcp_config.json` | Yes | 317 B | `mcpServers` (1 global entry: `cisco-packet-tracer`). |
| `remote_plugin_sync_state.json` | Yes | 10,365 B | `userScope`, `bootstrapped`, `syncTime`, `plugins` (22 entries), `unmatched` (2 entries), `matchEpoch`. |

**Important `config.json` notes:**
- All 27 on-disk plugins are present in `config.json`'s `plugins` object, and **none** currently have `enabled: false`.
- 6 plugins explicitly set `enabled: true` (`android-cli-plugin`, `antislop`, `figcraft`, `ponytail`, `superpowers`, plus `swarm`); the other 22 rely on default enabled state (`installedFrom` only).
- `config.json` contains a 28th plugin key, `swarm`, which does **not** exist in `C:\Users\Ayubi\.gemini\config\plugins` (it maps to built-in swarm functionality).
- **Security note for AGY Skill Vault:** Treat `config.json` and `mcp_config.json` as read-only or allowlist-parsed; never display or export raw credential/userSettings fields unintentionally.

---

## 4. Installed Plugins Breakdown (27 Plugins, 263 Skills)

All 27 plugin folders contain a `plugin.json` with `name`, `displayName`, `description`, and `version` (26/27 also include `logo`).

| Plugin Directory | Skills | Version | Extra Config Files | Notes |
| --- | ---: | --- | --- | --- |
| `vercel-plugin` | 50 | `0.57.0-agy.1246ba50` | `mcp_config.json`, `mcp.json` | Includes 10 `upstream/SKILL.md` vendored copies. Declares `"skills": ["./skills"]`. |
| `figma` | 38 | `2.2.239-agy.82ddeba0` | `mcp_config.json`, `mcp.json` | 18 in `skills/`, 18 in `skills-figquery/`, 2 in `workflow-skills/`. Declares `"category": "Design"`. |
| `scientific-literature` | 19 | `1.1.0` | `mcp_config.json`, `auth.json` | Shares `credentials`, `uv`, `workflow_skill_creator`, `literature_search_openalex`, `pubmed_database`. |
| `genomics` | 18 | `1.1.0` | - | Shares `credentials`, `uv`, `workflow_skill_creator`. |
| `structural-biology` | 18 | `1.3.0` | `mcp_config.json` | Shares `credentials`, `uv`, `workflow_skill_creator`. |
| `canva` | 15 | `1.2.0-agy.6746c964` | `mcp_config.json`, `mcp.json` | Explicitly lists all 15 `./skills/...` paths in `plugin.json`. |
| `superpowers` | 15 | `7.0.2` | - | Declares `"category": "Developer Tools"`. |
| `chemistry` | 14 | `1.1.0` | - | Shares 5 science helper skills with `scientific-literature`/`genomics`/`structural-biology`. |
| `firebase` | 13 | `1.0.3-agy.d2375b50` | - | Underscore folder names mapped to hyphenated frontmatter `name`. |
| `ponytail` | 12 | `5.3.3` | - | **UTF-8 BOM** in `plugin.json`. 6 in `skills/` + 6 older copies in `.openclaw/skills/`. |
| `invideo` | 11 | `0.1.5-agy.e79acd56` | `mcp_config.json` | Very short bridge skills (~550 B each) plus core `invideo*` skills. |
| `antislop` | 7 | `4.0.1` | `mcp_config.json` | **UTF-8 BOM** in `plugin.json`. All 7 files use CRLF and `allowed-tools`. |
| `chrome-devtools-plugin` | 7 | `1.14.0` | - | Browser debugging & Core Web Vitals skills. |
| `gemini-api` | 6 | `2.16.0` | `mcp_config.json` | Gemini API, RAG, Live API, Omni Flash, Genie 4. |
| `mobbin` | 4 | `1.5.0` | `mcp_config.json`, `mcp.json` | UI research, redesign, plain writing. |
| `android-cli-plugin` | 3 | `1.0.16625370` | - | One `SKILL.md` sits directly at `skills/SKILL.md` (no `<skill>` subfolder). |
| `modern-web-guidance-plugin` | 2 | `1.0.5` | - | Web guidance and Chrome extensions. |
| `supabase` | 2 | `0.1.17-agy.a224d9f1` | `mcp_config.json` | Declares `"category": "Databases"`. |
| `figcraft` | 1 | `0.1.0` | `mcp_config.json` | Single skill `figcraft`. |
| `gcalendar` | 1 | `0.0.11` | `auth.json`, `binaries.json` | Google Workspace CLI plugin. |
| `gdocs` | 1 | `0.0.12` | `auth.json`, `binaries.json` | Google Workspace CLI plugin. |
| `gdrive` | 1 | `0.0.13` | `auth.json`, `binaries.json` | Uses `"extensions"` key in `plugin.json`. |
| `gmail` | 1 | `0.0.10` | `auth.json`, `binaries.json` | Google Workspace CLI plugin. |
| `google-antigravity-sdk` | 1 | `0.0.9` | - | SDK skill. |
| `gsheets` | 1 | `0.0.10` | `auth.json`, `binaries.json` | Google Workspace CLI plugin. |
| `gslides` | 1 | `0.0.11` | `auth.json`, `binaries.json` | Google Workspace CLI plugin. |
| `science-overview` | 1 | `1.0.2` | - | Single entry-point skill (`science_overview`). |
| **Total** | **263** | | | **13** plugins with `mcp_config.json`, **7** with `auth.json`, **6** with `binaries.json`. |

### `plugin.json` Schema Keys Observed

Across the 27 `plugin.json` files (all parsed after stripping UTF-8 BOM):
- Always present (27/27): `name`, `displayName`, `description`, `version`
- Common optional: `logo` (26), `suggestedPrompts` (23), `author` (15), `repository` (13), `keywords` (13), `license` (12), `homepage` (12)
- Rare optional: `$schema` (3), `category` (3: `Design`, `Databases`, `Developer Tools`), `skills` (2: `canva`, `vercel-plugin`), `mcpServers` (2: `figma`, plus 1 more), `extensions` (1: `gdrive`).

*(Note: `antislop` and `ponytail` failed a strict UTF-8 JSON parse before BOM stripping; once decoded with `utf-8-sig`, both contain `version`, `displayName`, `description`, `author`, `homepage`, and `repository` fields. `ponytail` omits `logo` and `suggestedPrompts`.)*

---

## 5. `SKILL.md` YAML Frontmatter Schema

All 318 files start with `---`, close cleanly with `---`, and parse cleanly under `yaml.safe_load`.

### Top-Level Keys Observed (16 Total)

| Key | Total | Custom (34) | Plugin (263) | Built-in (21) | Primary Owners / Notes |
| --- | ---: | ---: | ---: | ---: | --- |
| `name` | 318 | 34 | 263 | 21 | Required. Always non-empty string. |
| `description` | 318 | 34 | 263 | 21 | Required. Often multiline (115 files). |
| `metadata` | 147 | 9 | 133 | 5 | Nested map (28 distinct subkeys observed). |
| `disable-model-invocation` | 39 | 0 | 35 | 4 | Boolean: `False` in `figma` (35), `True` in `builtin` (4). |
| `retrieval` | 37 | 0 | 37 | 0 | Structured object; `vercel-plugin` only. |
| `chainTo` | 22 | 0 | 22 | 0 | Cross-skill chaining rules; `vercel-plugin` only. |
| `summary` | 20 | 0 | 20 | 0 | Short summary string; `vercel-plugin` only. |
| `license` | 16 | 2 | 14 | 0 | String (e.g., `MIT`). |
| `compatibility` | 13 | 7 | 6 | 0 | Runtime prerequisites (`custom`, `canva`, `firebase`). |
| `allowed-tools` | 11 | 4 | 7 | 0 | Tool allowlist string (`custom`, `antislop`). |
| `validate` | 10 | 0 | 10 | 0 | Regex lint rules list (`pattern`, `message`); `vercel-plugin` only. |
| `argument-hint` | 6 | 5 | 1 | 0 | CLI/prompt argument hint (`custom`, `ponytail`). |
| `homepage` | 6 | 0 | 6 | 0 | URL (`ponytail/.openclaw/skills/*`). |
| `disable-slash-command` | 5 | 0 | 0 | 5 | Boolean `True`; `builtin` only (e.g., `conversations`). |
| `when_to_use` | 4 | 4 | 0 | 0 | Extended trigger phrases; `custom` only (all use `>-`). |
| `version` | 2 | 1 | 1 | 0 | Top-level version (`remotion-best-practices`, `firebase`). |

### Nested `metadata` Subkeys (28 Observed)

Most frequent subkeys inside `metadata`:
- `publisher` (70), `priority` (40), `docs` (40), `bashPatterns` (39), `pathPatterns` (33), `sitemap` (30), `promptSignals` (28), `importPatterns` (27), `version` (18), `category` (17), `author` (10), `last_updated` (8), `icon` (6).
- Lower-frequency (1 to 4 occurrences): `status`, `data_access_level`, `task_type`, `related_skills`, `tags`, `last-verified`, `logo`, `depends_on`, `author_url`, `updated`, `homepage`, `organization`, `date`, `abstract`, `sessionStart`.

**App design implication:** Store `name` and `description` as indexed columns, extract high-value typed columns (`license`, `version`, `compatibility`, `allowed-tools`, `disable-model-invocation`, `disable-slash-command`, `when_to_use`, `argument-hint`, `homepage`), and persist the full parsed frontmatter JSON blob (`raw_frontmatter_json`) so unknown/plugin-specific fields (`retrieval`, `chainTo`, `validate`, `metadata.promptSignals`, etc.) round-trip losslessly on read and edit.

---

## 6. Edge Cases & Data Quality Risks

### 6.1 Non-Standard Plugin Directory Paths (37 Files)

A scanner that only globs `<plugin>/skills/<skill>/SKILL.md` would silently drop **37** files:
1. **`android-cli-plugin/skills/SKILL.md` (1 file):** Placed directly under `skills/` with no skill subfolder (`name: android-cli`).
2. **`figma/skills-figquery/<skill>/SKILL.md` (18 files):** Alternate query-focused Figma skill set mirroring the 18 skills in `figma/skills/`.
3. **`figma/workflow-skills/<skill>/SKILL.md` (2 files):** `generate-project-plan` and `video-interaction-mapper`.
4. **`ponytail/.openclaw/skills/<skill>/SKILL.md` (6 files):** Older OpenClaw-packaged copies of the 6 ponytail skills.
5. **`vercel-plugin/skills/<skill>/upstream/SKILL.md` (10 files):** Vendored upstream copies nested one level deeper inside a skill's folder.

**Recommendation:** Recursively discover `SKILL.md` files under each root (while tagging `is_mirror` / `variant` for `.openclaw/`, `upstream/`, and `skills-figquery/` so the UI can hide or group duplicates by default without deleting them).

### 6.2 Duplicate Names (38 Groups, 51 Extra Copies)

Across all 318 files, there are **267** unique frontmatter `name` values:
- **20 byte-identical duplicate groups:**
  - `figma` `skills/` vs `skills-figquery/`: 15 of the 18 pairs are byte-identical (`figma-3d-transforms`, `figma-code-connect`, `figma-code-workflows`, `figma-create-new-file`, `figma-design-to-code`, `figma-generate-diagram`, `figma-generative-plugins`, `figma-implement-motion`, `figma-shaders`, `figma-spec`, `figma-swiftui`, `figma-use-figjam`, `figma-use-motion`, `figma-use-slides`, `figma-weave-workflows`).
  - Science plugins shared helpers (5 groups): `credentials` (4 copies), `uv` (4 copies), `workflow-skill-creator` (4 copies), `literature-search-openalex` (2 copies: `chemistry` + `scientific-literature`), `pubmed-database` (2 copies: `chemistry` + `scientific-literature`).
- **18 diverged duplicate groups (different file bytes):**
  - `vercel-plugin` parent vs `upstream/` (8 identical-name pairs): `ai-sdk`, `chat-sdk`, `eve`, `flags-sdk`, `is-agentic`, `vercel-cli`, `vercel-flags`, `workflow`. *(The other 2 upstream copies use different frontmatter names: `react-best-practices` vs `vercel-react-best-practices`, and `vercel-sandbox` vs `sandbox`.)*
  - `figma` `skills/` vs `skills-figquery/` (3 diverged pairs): `figma-generate-design`, `figma-generate-library`, `figma-use`.
  - `ponytail` 3-way overlap (6 groups): `custom/ponytail*` and `plugin/ponytail/skills/ponytail*` are byte-identical, while `plugin/ponytail/.openclaw/skills/ponytail*` is an older, shorter version (e.g., `ponytail`: 3,548 B vs 3,314 B).
  - `builtin` shared `name: swarm` (3 distinct files): `native_swarm/SKILL.md`, `native_swarm_coordination/SKILL.md`, `native_swarm_sizing/SKILL.md`.

**App design implication:** **Never** use `name` alone as a primary key or React list key. Use a deterministic composite key or normalized full path hash (e.g., `sha256(root + ":" + rel_path)`).

### 6.3 Folder Name vs. Frontmatter `name` Mismatches (88 Files)

- **72** underscore-vs-hyphen mismatches (`genomics`: 16, `scientific-literature`: 16, `structural-biology`: 14, `firebase`: 12, `chemistry`: 12, `science-overview`: 1, `builtin:antigravity_guide`: 1).
- **10** `upstream` subfolder mismatches (`vercel-plugin/skills/<skill>/upstream/SKILL.md`).
- **5** semantic renames:
  - `android-cli-plugin/skills/device-hub/SKILL.md`: folder `device-hub` vs frontmatter `android-device-hub`
  - `firebase/skills/firebase_data_connect_basics/SKILL.md`: folder `firebase_data_connect_basics` vs frontmatter `firebase-data-connect`
  - `builtin/native_swarm/SKILL.md`, `native_swarm_coordination/SKILL.md`, `native_swarm_sizing/SKILL.md`: all have frontmatter `swarm`
- **1** missing skill subfolder: `android-cli-plugin/skills/SKILL.md` (parent folder `skills` vs frontmatter `android-cli`).

### 6.4 Multiline YAML Descriptions & Block Scalars

- **117** `SKILL.md` files use YAML block scalar indicators:
  - `description: >-` (58 files)
  - `description: >` (55 files)
  - `when_to_use: >-` (4 files, all custom)
  - `description: |` (1 file)
- **115** descriptions span multiple physical lines in raw YAML.
- **App design implication:** A regex line parser (`/^description:\s*(.*)$/m`) will fail on ~36% of the library. Always use a real YAML parser (e.g., `gray-matter` / `yaml` / `serde_yaml`) for frontmatter extraction and preserve original block style when writing back.

### 6.5 Encoding, Line Endings, and Non-ASCII Content

- **UTF-8 validity (`SKILL.md`):** 318/318 valid UTF-8, 0 BOMs.
- **UTF-8 BOM (`plugin.json`):** **2/27** files (`antislop/plugin.json`, `ponytail/plugin.json`) start with `EF BB BF`.
- **Line endings (`SKILL.md`):**
  - LF (`\n`): **273** files (`builtin`: 21, `plugin`: 244, `custom`: 8)
  - CRLF (`\r\n`): **45** files (`custom`: 26, `ponytail`: 12, `antislop`: 7)
  - Mixed or CR-only: **0** files.
  - Preserve each file's detected line ending on save to avoid noisy diffs.
- **Non-ASCII characters:** **239/318** files contain non-ASCII Unicode (e.g., U+2014 em dash 3,052x, arrows U+2192 877x, en dash U+2013 292x, box-drawing/check/warning symbols, CJK characters, Indonesian text). Ensure all IPC, SQLite/FTS5 indexing, and markdown rendering use UTF-8 end-to-end.

### 6.6 Bundled Subdirectories and Sibling Files

- **177/318** skills contain subdirectories; **31/318** contain sibling files alongside `SKILL.md`; **134/318** are standalone `SKILL.md`-only directories.
- Total files inside all 318 skill directories: **2,882** files (incl. 96 in `custom:ui-ux-pro-max/`, 3 `__pycache__`).
- Most common bundled subdirectories:
  - `references/` (145 skills: 130 plugin, 13 custom, 2 builtin)
  - `scripts/` (76 skills: 69 plugin, 7 custom)
  - `agents/` (10 skills: 9 custom)
  - `upstream/` (10 skills: all `vercel-plugin`)
  - `examples/` (9), `templates/` (9), `shared/` (4), `assets/` (4), `evals/` (4), `tests/` (2), `rules/` (2), `command/` (2)
  - Single-skill special dirs: `data/` (`ui-ux-pro-max`, 40 files), `docs/`, `protocols/`, `profiles/`, `reports/`, `resources/`, `reference/`, `compose-preview/`, `device-hub/`, and `remotion-*` sub-packages.
- Most common sibling files: `overlay.yaml` (10, `vercel-plugin`), `README.md` (5), `CHANGELOG.md` (3), `logo.svg` (3), `LICENSE` (2), `LICENSE-web-quality-skills` (2), `AGENTS.md` (2), plus helper scripts/prompts (`contrast-check.py`, `code-reviewer.md`, `manifest.json`).

**App design implication:** Skill export/move/delete/detail views should treat a skill as a **directory bundle** (with a file tree browser for `references/`, `scripts/`, `templates/`, `assets/`, `evals/`, etc.), not just a lone `SKILL.md` file.

---

## 7. Proposed Auto-Categorization Taxonomy (9 Categories)

The table below partitions **all 318** `SKILL.md` files deterministically (with a column showing the **284** count when nested `.openclaw/`, `upstream/`, and `skills-figquery/` mirror files are excluded). **Rule precedence matters:** evaluate top-to-bottom so specialized skills inside multi-purpose plugins (e.g., `figma-use-slides`, `figma-use-motion`, `antislop-copywriting`) land in the right bucket before broad plugin catch-alls run.

| Order | Category | Raw (318) | Share | Excl. Mirrors (284) | Mapping Rules (plugin / name / keyword) | Representative Skills |
| ---: | --- | ---: | ---: | ---: | --- | --- |
| 1 | **Science & Research** | 70 | 22.0% | 70 | `plugin` in `{chemistry, genomics, structural-biology, scientific-literature, science-overview}` (fallback keywords: `alphafold`, `pubmed`, `chembl`, `genomics`, `uniprot`, `pdb`, `arxiv`, `biorxiv`) | `alphafold3`, `chembl-database`, `clinvar-database`, `paper-finder`, `pubmed-database`, `rdkit-general`, `science-overview` |
| 2 | **Cloud, Backend & DevOps** | 66 | 20.8% | 56 | `plugin` in `{vercel-plugin, firebase, supabase}` or `name` = `permissioned-github` (keywords: `deploy`, `hosting`, `firestore`, `postgres`, `env-vars`, `ci/cd`, `serverless`, `github`) | `vercel-cli`, `vercel-sandbox`, `ai-gateway`, `firebase-firestore`, `firebase-auth-basics`, `supabase-postgres-best-practices`, `permissioned-github` |
| 3 | **UI & Design** | 58 | 18.2% | 43 | `plugin` in `{figma, canva, figcraft, mobbin}` or `name` in `{ui-ux-pro-max, figcraft-social-design, antislop, antislop-ui, antislop-layoutmobile, antislop-pixel, theme, generative_ui}` (keywords: `figma`, `canva`, `ui`, `ux`, `layout`, `brand`, `design`) | `ui-ux-pro-max`, `figma-design-to-code`, `figma-generate-library`, `canva-social-media-campaign`, `figcraft`, `figcraft-social-design`, `redesign-screen`, `antislop-ui` |
| 4 | **Coding & Web** | 42 | 13.2% | 36 | Default/engineering bucket: `ponytail`, `chrome-devtools-plugin`, `android-cli-plugin`, `modern-web-guidance-plugin`, `antislop-code`, `default-web-stack`, and engineering `superpowers` skills (`debugging`, `tdd`, `git-worktrees`, `code-review`, `plans`) | `default-web-stack`, `ponytail`, `chrome-devtools`, `debug-optimize-lcp`, `android-cli`, `modern-web-guidance`, `systematic-debugging`, `test-driven-development` |
| 5 | **AI, Agents & System** | 26 | 8.2% | 26 | `plugin` in `{gemini-api, google-antigravity-sdk}`, `root` = `builtin` (not already matched), or `superpowers` agent/meta skills (`dispatching-parallel-agents`, `subagent-driven-development`, `using-superpowers`, `diagnosing-superpowers`, `writing-skills`) | `gemini-api-dev`, `gemini-embeddings-rag`, `google-antigravity-sdk`, `swarm`, `run-workflow`, `mcp-app-development`, `agy-customizations`, `subagent-driven-development` |
| 6 | **Video & Motion** | 20 | 6.3% | 18 | `plugin` = `invideo` or `name` in `{bang-motion, lemo-opuscar, remotion-best-practices, remotion-explainer-prep, figma-use-motion, figma-implement-motion, video-interaction-mapper}` | `invideo-pipeline`, `remotion-to-invideo`, `bang-motion`, `lemo-opuscar`, `remotion-best-practices`, `remotion-explainer-prep`, `figma-implement-motion` |
| 7 | **Academic & Writing** | 16 | 5.0% | 16 | `name` in `{academic-paper, academic-paper-reviewer, academic-pdf-format, academic-pipeline, academic-report-writing-standards, academic-writing, bib-search-citation, deep-research, latex-paper-en, lkp-praktikum-ipb, paper-audit, paper-writing-studio, ppki-ipb, antislop-copywriting, antislop-human, plain-writing}` | `ppki-ipb`, `lkp-praktikum-ipb`, `academic-paper`, `academic-pipeline`, `bib-search-citation`, `latex-paper-en`, `deep-research`, `plain-writing` |
| 8 | **Slides & Presentations** | 11 | 3.5% | 10 | `plugin` = `gslides` or `name` starts with `slides-` or `name` in `{presentation-slide-standards, figma-use-slides}` | `gslides`, `presentation-slide-standards`, `slides-full`, `slides-build`, `slides-audit`, `slides-critique`, `figma-use-slides` |
| 9 | **Productivity & Workspace** | 9 | 2.8% | 9 | `plugin` in `{gcalendar, gdocs, gdrive, gmail, gsheets}` or `name` in `{document_deliverables, automation, conversations, memory}` | `gcalendar`, `gdocs`, `gdrive`, `gmail`, `gsheets`, `document_deliverables`, `automation`, `conversations`, `memory` |
| **Total** | | **318** | **100.0%** | **284** | | |

**Optional refinement for v1.1:** `figma/workflow-skills/generate-project-plan` currently lands in **UI & Design** via the `figma` plugin rule (it builds a FigJam board from a PRD + codebase); users can override any skill's category manually in local app metadata (`custom_category`), leaving the on-disk `SKILL.md` untouched.

---

## 8. Key Requirements Informed by This Audit (for PRD)

1. **Multi-root recursive scanner:** Support all 3 roots (`custom`, `plugin`, `builtin`) with recursive `SKILL.md` discovery (never hardcode `<plugin>/skills/<skill>/SKILL.md`), plus mirror/variant detection for `.openclaw/`, `upstream/`, and `skills-figquery/`.
2. **BOM-safe JSON + full YAML parser:** Strip UTF-8 BOM when reading `plugin.json`; parse `SKILL.md` frontmatter with a real YAML parser that supports multiline block scalars (`>-`, `>`, `|`) and preserves unknown keys (`retrieval`, `chainTo`, `validate`, `metadata.*`) and original LF/CRLF line endings.
3. **Path-based unique IDs:** Never key skills by `name` alone (38 duplicate groups across 318 files, 3 distinct built-in files sharing `name: swarm`).
4. **Duplicate & drift badges:** Visually surface duplicate skill names and distinguish byte-identical copies (20 groups) from diverged copies (18 groups, e.g., `ponytail` vs `.openclaw`, `figma` vs `skills-figquery`, `vercel-plugin` vs `upstream`).
5. **Read-only guards by source:** Treat `builtin` and plugin-managed skills carefully (warn before editing plugin/built-in files since updates/sync may overwrite them, and respect `config.json` state).
6. **Bundle-aware inspection:** Show bundled folders (`references/`, `scripts/`, `templates/`, `agents/`, `evals/`, `assets/`, etc.) alongside `SKILL.md` markdown preview.
7. **Deterministic auto-categorization + manual override:** Ship the 9-category rule engine above with precedence ordering, plus a non-destructive user override stored in the app's local index/database.

---

## 9. Pack & Grouping Breakdown (Unified Catalog View)

To display related skills as one unified Pack Card in the main catalog (with drill-down into individual skills), here are the exact verified counts across all 318 raw / 284 primary (mirror-excluded) `SKILL.md` files:

### 9.1 Plugins: Multi-Skill Packs vs. Single-Skill Plugins (27 Total)

- **Multi-skill plugin packs (`>= 2` skills):** **18 plugins** containing **254** raw `SKILL.md` files (**220** primary after excluding 34 mirror copies).
- **Single-skill plugins (`1` skill):** **9 plugins** containing **9** raw / **9** primary `SKILL.md` files (6 of which belong to Google Workspace: `gcalendar`, `gdocs`, `gdrive`, `gmail`, `gsheets`, `gslides`).

| Plugin Pack (`>= 2` skills) | Raw | Primary (excl. mirrors) | Mirror Copies Excluded | Categories Inside (Raw) |
| --- | ---: | ---: | --- | --- |
| `vercel-plugin` | 50 | 40 | 10 (`upstream/`) | Cloud, Backend & DevOps (50) |
| `figma` | 38 | 20 | 18 (`skills-figquery/`) | UI & Design (31), Video & Motion (5), Slides & Presentations (2) |
| `scientific-literature` | 19 | 19 | 0 | Science & Research (19) |
| `genomics` | 18 | 18 | 0 | Science & Research (18) |
| `structural-biology` | 18 | 18 | 0 | Science & Research (18) |
| `canva` | 15 | 15 | 0 | UI & Design (15) |
| `superpowers` | 15 | 15 | 0 | Coding & Web (10), AI, Agents & System (5) |
| `chemistry` | 14 | 14 | 0 | Science & Research (14) |
| `firebase` | 13 | 13 | 0 | Cloud, Backend & DevOps (13) |
| `ponytail` | 12 | 6 | 6 (`.openclaw/`) | Coding & Web (12) |
| `invideo` | 11 | 11 | 0 | Video & Motion (11) |
| `antislop` | 7 | 7 | 0 | UI & Design (4), Academic & Writing (2), Coding & Web (1) |
| `chrome-devtools-plugin` | 7 | 7 | 0 | Coding & Web (7) |
| `gemini-api` | 6 | 6 | 0 | AI, Agents & System (6) |
| `mobbin` | 4 | 4 | 0 | UI & Design (3), Academic & Writing (1) |
| `android-cli-plugin` | 3 | 3 | 0 | Coding & Web (3) |
| `modern-web-guidance-plugin` | 2 | 2 | 0 | Coding & Web (2) |
| `supabase` | 2 | 2 | 0 | Cloud, Backend & DevOps (2) |
| **Subtotal (18 packs)** | **254** | **220** | **34** | |

Single-skill plugins (9): `figcraft` (UI & Design), `gcalendar` (Productivity & Workspace), `gdocs` (Productivity & Workspace), `gdrive` (Productivity & Workspace), `gmail` (Productivity & Workspace), `google-antigravity-sdk` (AI, Agents & System), `gsheets` (Productivity & Workspace), `gslides` (Slides & Presentations), `science-overview` (Science & Research).

### 9.2 Custom Skills Families (34 Total in `~/.gemini/config/skills`)

Custom skills do not have `plugin.json` manifests, so natural suites can be surfaced as optional prefix/family groups or kept flat:

| Custom Family | Count | Member Skills | Grouping Note |
| --- | ---: | --- | --- |
| `academic-writing-suite` | 11 | `academic-paper`, `academic-paper-reviewer`, `academic-pdf-format`, `academic-pipeline`, `academic-report-writing-standards`, `academic-writing`, `bib-search-citation`, `deep-research`, `latex-paper-en`, `paper-audit`, `paper-writing-studio` | 6 share `academic-*`, 2 share `paper-*`, 3 are closely related (`bib-search-citation`, `deep-research`, `latex-paper-en`). |
| `slides-suite` | 8 | `presentation-slide-standards`, `slides-audit`, `slides-build`, `slides-critique`, `slides-edit`, `slides-extract`, `slides-full`, `slides-polish` | 7 share `slides-*` prefix + 1 standards doc. |
| `ponytail` (custom copies) | 6 | `ponytail`, `ponytail-audit`, `ponytail-debt`, `ponytail-gain`, `ponytail-help`, `ponytail-review` | Byte-identical duplicates of `plugin:ponytail/skills/*`. Show duplicate badge or fold under `ponytail` when deduplicated. |
| `ipb-reports` | 2 | `lkp-praktikum-ipb`, `ppki-ipb` | IPB-specific academic/report formatting skills (can optionally merge with `academic-writing-suite` for 13 total). |
| `remotion-suite` | 2 | `remotion-best-practices`, `remotion-explainer-prep` | Share `remotion-*` prefix. |
| Standalone custom | 5 | `bang-motion`, `default-web-stack`, `figcraft-social-design`, `lemo-opuscar`, `ui-ux-pro-max` | Distinct single skills (newly added `ui-ux-pro-max`: 18,973 B, 245 lines, 96 files incl. 3 `__pycache__`). |
| **Total** | **34** | | |

### 9.3 Built-in Skills Grouping (21 Total in `builtin/skills`)

All 21 built-in skills can be presented cleanly as **1 pack** (`Antigravity Built-in`, **21** `SKILL.md` files / **19** unique frontmatter names because `native_swarm`, `native_swarm_coordination`, and `native_swarm_sizing` all share `name: swarm`). Internal sub-families inside `Antigravity Built-in`:
- `swarm` family (6): `native_swarm`, `native_swarm_coordination`, `native_swarm_sizing`, `swarm_monitor`, `swarm_narrator`, `swarm_pane`
- `migrate-*` family (2): `migrate-agent-settings`, `migrate-workflows`
- Other system/agent built-ins (13): `agy-customizations`, `antigravity_guide`, `automation`, `conversations`, `document_deliverables`, `generative_ui`, `mcp-app-development`, `memory`, `permissioned-github`, `plugin`, `run-workflow`, `theme`, `ui-plugin-navigation`

### 9.4 Top-Level Catalog Card Count Comparison

Depending on how aggressively the default `Tampilan Grup / Pack` view groups custom and built-in skills:

| Grouping Mode | Top-Level Cards | Composition |
| --- | ---: | --- |
| Plugins grouped + Built-in as 1 pack + Custom flat | **62** | 18 multi-skill packs + 9 single-skill plugins + 1 Built-in pack + 34 custom standalone |
| Same as above, folding duplicate custom `ponytail` (6) into plugin `ponytail` | **56** | 18 multi-skill packs + 9 single-skill plugins + 1 Built-in pack + 28 unique custom standalone |
| Plugins grouped + Built-in as 1 pack + Custom grouped into 5 families + 5 standalone | **38** | 18 multi-skill packs + 9 single-skill plugins + 1 Built-in pack + 5 custom family packs + 5 standalone custom |
| Plugins grouped + Built-in flat + Custom flat | **82** | 18 multi-skill packs + 9 single-skill plugins + 21 Built-in standalone + 34 custom standalone |
