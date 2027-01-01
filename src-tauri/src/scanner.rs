use crate::types::{
    now_ms, AutoCategoryId, BundleFileNode, BundleNodeKind, BundleTextFileResult,
    DuplicateStatus, LineEnding, MirrorKind, PackKind, PluginPack, SkillDetailResult, SkillEntry,
    SkillFrontmatterFields, SkillRootId, VaultStats,
};
use base64::engine::general_purpose::STANDARD as BASE64_STANDARD;
use base64::Engine;
use serde_json::{Map, Number, Value};
use sha2::{Digest, Sha256};
use std::collections::{BTreeMap, HashMap, HashSet};
use std::fs::{self, File};
use std::io::Read;
use std::path::{Component, Path, PathBuf};
use std::time::UNIX_EPOCH;
use walkdir::WalkDir;

const MAX_LOGO_BYTES: u64 = 256 * 1024;
const MAX_BUNDLE_PREVIEW_BYTES: usize = 128 * 1024;
const SUMMARY_MAX_CHARS: usize = 180;

const IGNORED_DIRS: &[&str] = &["node_modules", ".git", "__pycache__"];

const BINARY_EXTENSIONS: &[&str] = &[
    ".png", ".jpg", ".jpeg", ".gif", ".webp", ".ico", ".bmp", ".pdf", ".zip", ".gz", ".tar", ".7z",
    ".rar", ".woff", ".woff2", ".ttf", ".otf", ".eot", ".exe", ".dll", ".so", ".dylib", ".pyc",
    ".pyo", ".class", ".mp3", ".mp4", ".mov", ".avi", ".mkv", ".wav", ".flac", ".wasm", ".db",
    ".sqlite", ".sqlite3",
];

const ACADEMIC_NAMES: &[&str] = &[
    "academic-paper",
    "academic-paper-reviewer",
    "academic-pdf-format",
    "academic-pipeline",
    "academic-report-writing-standards",
    "academic-writing",
    "bib-search-citation",
    "deep-research",
    "latex-paper-en",
    "lkp-praktikum-ipb",
    "paper-audit",
    "paper-writing-studio",
    "ppki-ipb",
    "antislop-copywriting",
    "antislop-human",
    "plain-writing",
];

const SLIDES_NAMES: &[&str] = &["presentation-slide-standards", "figma-use-slides"];

const VIDEO_MOTION_NAMES: &[&str] = &[
    "bang-motion",
    "lemo-opuscar",
    "remotion-best-practices",
    "remotion-explainer-prep",
    "figma-use-motion",
    "figma-implement-motion",
    "video-interaction-mapper",
];

const SCIENCE_PLUGINS: &[&str] = &[
    "chemistry",
    "genomics",
    "structural-biology",
    "scientific-literature",
    "science-overview",
];

const CLOUD_PLUGINS: &[&str] = &["vercel-plugin", "firebase", "supabase"];

const UI_DESIGN_PLUGINS: &[&str] = &["figma", "canva", "figcraft", "mobbin"];

const UI_DESIGN_NAMES: &[&str] = &[
    "ui-ux-pro-max",
    "figcraft-social-design",
    "antislop",
    "antislop-ui",
    "antislop-layoutmobile",
    "antislop-pixel",
    "theme",
    "generative_ui",
];

const PRODUCTIVITY_PLUGINS: &[&str] = &["gcalendar", "gdocs", "gdrive", "gmail", "gsheets"];

const PRODUCTIVITY_NAMES: &[&str] = &["document_deliverables", "automation", "conversations", "memory"];

const AI_AGENTS_PLUGINS: &[&str] = &["gemini-api", "google-antigravity-sdk"];

const SUPERPOWERS_AI_NAMES: &[&str] = &[
    "dispatching-parallel-agents",
    "subagent-driven-development",
    "using-superpowers",
    "diagnosing-superpowers",
    "writing-skills",
];

const CODING_PLUGINS: &[&str] = &[
    "ponytail",
    "chrome-devtools-plugin",
    "android-cli-plugin",
    "modern-web-guidance-plugin",
];

const CODING_EXPLICIT_NAMES: &[&str] = &["antislop-code", "default-web-stack"];

#[derive(Debug, Clone)]
pub struct SkillRootsConfig {
    pub custom: PathBuf,
    pub plugin: PathBuf,
    pub builtin: PathBuf,
    pub config_json_path: Option<PathBuf>,
}

impl SkillRootsConfig {
    pub fn allowed_root_paths(&self) -> Vec<PathBuf> {
        vec![self.custom.clone(), self.plugin.clone(), self.builtin.clone()]
    }
}

#[derive(Debug, Clone)]
pub struct PluginMeta {
    pub id: String,
    pub name: String,
    pub display_name: String,
    pub version: Option<String>,
    pub description: Option<String>,
    pub logo_data_url: Option<String>,
    pub dir_path: PathBuf,
    pub enabled: bool,
}

#[derive(Debug, Clone)]
pub struct ScanResult {
    pub skills: Vec<SkillEntry>,
    pub packs: Vec<PluginPack>,
    pub plugins_meta: BTreeMap<String, PluginMeta>,
    pub stats: VaultStats,
    pub watched_roots: Vec<String>,
    pub missing_roots: Vec<String>,
    pub scanned_at: u64,
}

pub fn default_skill_roots() -> SkillRootsConfig {
    let home = dirs::home_dir().unwrap_or_else(|| PathBuf::from("."));
    SkillRootsConfig {
        custom: home.join(".gemini").join("config").join("skills"),
        plugin: home.join(".gemini").join("config").join("plugins"),
        builtin: home
            .join(".gemini")
            .join("antigravity")
            .join("builtin")
            .join("skills"),
        config_json_path: Some(home.join(".gemini").join("config").join("config.json")),
    }
}

pub fn strip_bom(input: &str) -> &str {
    input.strip_prefix('\u{feff}').unwrap_or(input)
}

pub fn is_ignored_dir_name(name: &str) -> bool {
    IGNORED_DIRS.contains(&name)
}

pub fn strip_verbatim_prefix(path: &Path) -> PathBuf {
    let raw = path.to_string_lossy();
    if let Some(stripped) = raw.strip_prefix(r"\\?\UNC\") {
        PathBuf::from(format!(r"\\{stripped}"))
    } else if let Some(stripped) = raw.strip_prefix(r"\\?\") {
        PathBuf::from(stripped)
    } else {
        path.to_path_buf()
    }
}

pub fn path_to_display_string(path: &Path) -> String {
    strip_verbatim_prefix(path).to_string_lossy().into_owned()
}

fn path_to_posix(path: &Path) -> String {
    path.to_string_lossy().replace('\\', "/")
}

fn normalize_for_comparison(path: &Path) -> String {
    let clean = strip_verbatim_prefix(path);
    let mut s = clean.to_string_lossy().replace('\\', "/");
    while s.len() > 1 && s.ends_with('/') {
        s.pop();
    }
    if cfg!(windows) {
        s.to_lowercase()
    } else {
        s
    }
}

fn lexically_normalize(path: &Path) -> PathBuf {
    let mut out = PathBuf::new();
    for comp in path.components() {
        match comp {
            Component::CurDir => {}
            Component::ParentDir => {
                out.pop();
            }
            other => out.push(other.as_os_str()),
        }
    }
    out
}

fn is_within_root(candidate: &Path, root: &Path) -> bool {
    let norm_candidate = normalize_for_comparison(candidate);
    let norm_root = normalize_for_comparison(root);
    if norm_candidate == norm_root {
        return true;
    }
    let prefix = if norm_root.ends_with('/') {
        norm_root
    } else {
        format!("{norm_root}/")
    };
    norm_candidate.starts_with(&prefix)
}

/// Resolves a target path and ensures it resides strictly within one of `allowed_roots`.
/// Prevents directory traversal (`..`), prefix collisions (`foo` vs `foo2`), and symlink escapes.
pub fn assert_path_within_allowed_roots(
    target_path: &Path,
    allowed_roots: &[PathBuf],
) -> Result<PathBuf, String> {
    let raw = target_path.to_string_lossy();
    if raw.is_empty() {
        return Err("Path tidak valid.".to_string());
    }
    if raw.contains('\0') {
        return Err("Path mengandung karakter tidak valid.".to_string());
    }

    let resolved_target = lexically_normalize(target_path);
    let resolved_roots: Vec<PathBuf> = allowed_roots.iter().map(|r| lexically_normalize(r)).collect();

    if !resolved_roots.iter().any(|r| is_within_root(&resolved_target, r)) {
        return Err("Akses ditolak: path berada di luar direktori yang diizinkan.".to_string());
    }

    if resolved_target.exists() {
        let real_target = fs::canonicalize(&resolved_target)
            .map_err(|e| format!("Gagal memverifikasi path: {e}"))?;
        let real_matched = resolved_roots.iter().any(|r| {
            let real_root = fs::canonicalize(r).unwrap_or_else(|_| r.clone());
            is_within_root(&real_target, &real_root)
        });
        if !real_matched {
            return Err(
                "Akses ditolak: symlink mengarah ke luar direktori yang diizinkan.".to_string(),
            );
        }
        return Ok(strip_verbatim_prefix(&real_target));
    }

    Ok(strip_verbatim_prefix(&resolved_target))
}

fn root_id_str(root: SkillRootId) -> &'static str {
    match root {
        SkillRootId::Custom => "custom",
        SkillRootId::Plugin => "plugin",
        SkillRootId::Builtin => "builtin",
    }
}

pub fn compute_skill_id(root: SkillRootId, rel_path: &str) -> String {
    let normalized_rel = rel_path.replace('\\', "/").to_lowercase();
    let input = format!("{}:{}", root_id_str(root), normalized_rel);
    let digest = Sha256::digest(input.as_bytes());
    let full = hex::encode(digest);
    full[..16].to_string()
}

fn sha256_bytes(bytes: &[u8]) -> String {
    hex::encode(Sha256::digest(bytes))
}

fn detect_line_ending(text: &str) -> LineEnding {
    let mut has_crlf = false;
    let mut has_lf = false;
    let bytes = text.as_bytes();
    for i in 0..bytes.len() {
        if bytes[i] == b'\n' {
            if i > 0 && bytes[i - 1] == b'\r' {
                has_crlf = true;
            } else {
                has_lf = true;
            }
            if has_crlf && has_lf {
                return LineEnding::Mixed;
            }
        }
    }
    if has_crlf {
        LineEnding::Crlf
    } else {
        LineEnding::Lf
    }
}

fn detect_mirror(rel_path: &str) -> (bool, Option<MirrorKind>) {
    let norm = rel_path.replace('\\', "/").to_lowercase();
    if norm.contains("/.openclaw/") || norm.starts_with(".openclaw/") {
        return (true, Some(MirrorKind::Openclaw));
    }
    if norm.contains("/upstream/") || norm.starts_with("upstream/") {
        return (true, Some(MirrorKind::Upstream));
    }
    if norm.contains("/skills-figquery/") || norm.starts_with("skills-figquery/") {
        return (true, Some(MirrorKind::Figquery));
    }
    (false, None)
}

fn normalize_whitespace(text: &str) -> String {
    text.split_whitespace().collect::<Vec<_>>().join(" ")
}

fn truncate_cleanly(text: &str, max_chars: usize) -> String {
    let char_count = text.chars().count();
    if char_count <= max_chars {
        return text.to_string();
    }
    let keep = max_chars.saturating_sub(3);
    let slice: String = text.chars().take(keep).collect();
    let min_space = (max_chars * 55) / 100;
    let cut_pos = slice
        .char_indices()
        .enumerate()
        .filter(|(_, (_, ch))| *ch == ' ')
        .last()
        .and_then(|(char_idx, (byte_idx, _))| {
            if char_idx > min_space {
                Some(byte_idx)
            } else {
                None
            }
        });
    let base = match cut_pos {
        Some(idx) => &slice[..idx],
        None => slice.as_str(),
    };
    let trimmed = base.trim_end_matches(|c: char| matches!(c, ',' | ';' | ':' | '-') || c.is_whitespace());
    format!("{trimmed}...")
}

fn build_summary(frontmatter_raw: &Map<String, Value>, description: &str) -> String {
    if let Some(Value::String(raw_sum)) = frontmatter_raw.get("summary") {
        let trimmed = raw_sum.trim();
        if !trimmed.is_empty() {
            return truncate_cleanly(&normalize_whitespace(trimmed), SUMMARY_MAX_CHARS);
        }
    }

    let clean_desc = normalize_whitespace(description);
    if clean_desc.is_empty() {
        return String::new();
    }

    let mut sentences = Vec::new();
    let mut current = String::new();
    let mut chars = clean_desc.chars().peekable();
    while let Some(ch) = chars.next() {
        current.push(ch);
        if matches!(ch, '.' | '!' | '?') {
            while let Some(&next_ch) = chars.peek() {
                if matches!(next_ch, '.' | '!' | '?') {
                    current.push(next_ch);
                    chars.next();
                } else {
                    break;
                }
            }
            if matches!(chars.peek(), None) || chars.peek().is_some_and(|c| c.is_whitespace()) {
                let piece = current.trim().to_string();
                if !piece.is_empty() {
                    sentences.push(piece);
                }
                current.clear();
            }
        }
    }
    let tail = current.trim().to_string();
    if !tail.is_empty() {
        sentences.push(tail);
    }

    let mut combined = String::new();
    for piece in sentences.iter().take(2) {
        if combined.is_empty() {
            combined = piece.clone();
        } else if combined.chars().count() + 1 + piece.chars().count() <= SUMMARY_MAX_CHARS {
            combined.push(' ');
            combined.push_str(piece);
        } else {
            break;
        }
    }
    truncate_cleanly(&combined, SUMMARY_MAX_CHARS)
}

fn strip_markdown_inline(input: &str) -> String {
    let mut s = input.to_string();
    // Strip leading bullet marker
    for prefix in ["- ", "* ", "+ "] {
        if let Some(rest) = s.strip_prefix(prefix) {
            s = rest.to_string();
            break;
        }
    }
    // Strip markdown links [label](url) -> label
    let mut out = String::with_capacity(s.len());
    let chars: Vec<char> = s.chars().collect();
    let mut i = 0;
    while i < chars.len() {
        if chars[i] == '[' {
            if let Some(close_bracket) = chars[i + 1..].iter().position(|&c| c == ']') {
                let close_idx = i + 1 + close_bracket;
                if close_idx + 1 < chars.len() && chars[close_idx + 1] == '(' {
                    if let Some(close_paren) = chars[close_idx + 2..].iter().position(|&c| c == ')') {
                        for &c in &chars[i + 1..close_idx] {
                            out.push(c);
                        }
                        i = close_idx + 2 + close_paren + 1;
                        continue;
                    }
                }
            }
        }
        let ch = chars[i];
        if !matches!(ch, '*' | '_' | '`') {
            out.push(ch);
        }
        i += 1;
    }
    out.trim().to_string()
}

fn extract_fallback_description(body: &str) -> String {
    let mut collected = Vec::new();
    let mut in_code_fence = false;
    let mut joined_len = 0usize;

    for raw_line in body.lines() {
        let line = raw_line.trim();
        if line.starts_with("```") {
            in_code_fence = !in_code_fence;
            continue;
        }
        if in_code_fence || line.is_empty() {
            if !collected.is_empty() && line.is_empty() {
                break;
            }
            continue;
        }
        if line.starts_with('#') || line.starts_with("---") || line.starts_with('<') {
            continue;
        }
        let cleaned = strip_markdown_inline(line);
        if !cleaned.is_empty() {
            joined_len += cleaned.chars().count() + usize::from(!collected.is_empty());
            collected.push(cleaned);
            if joined_len >= 240 {
                break;
            }
        }
    }
    collected.join(" ")
}

fn yaml_to_json(val: serde_yaml::Value) -> Value {
    match val {
        serde_yaml::Value::Null => Value::Null,
        serde_yaml::Value::Bool(b) => Value::Bool(b),
        serde_yaml::Value::Number(n) => {
            if let Some(i) = n.as_i64() {
                Value::Number(Number::from(i))
            } else if let Some(u) = n.as_u64() {
                Value::Number(Number::from(u))
            } else if let Some(f) = n.as_f64() {
                Number::from_f64(f).map(Value::Number).unwrap_or(Value::Null)
            } else {
                Value::Null
            }
        }
        serde_yaml::Value::String(s) => Value::String(s),
        serde_yaml::Value::Sequence(seq) => {
            Value::Array(seq.into_iter().map(yaml_to_json).collect())
        }
        serde_yaml::Value::Mapping(map) => {
            let mut obj = Map::new();
            for (k, v) in map {
                let key = match k {
                    serde_yaml::Value::String(s) => s,
                    serde_yaml::Value::Number(n) => n.to_string(),
                    serde_yaml::Value::Bool(b) => b.to_string(),
                    serde_yaml::Value::Null => "null".to_string(),
                    other => serde_yaml::to_string(&other)
                        .map(|s| s.trim().to_string())
                        .unwrap_or_default(),
                };
                obj.insert(key, yaml_to_json(v));
            }
            Value::Object(obj)
        }
        serde_yaml::Value::Tagged(tagged) => yaml_to_json(tagged.value),
    }
}

struct ParsedSkillMarkdown {
    frontmatter_raw: Map<String, Value>,
    body: String,
    name: Option<String>,
    description: Option<String>,
    parse_warning: Option<String>,
    line_ending: LineEnding,
}

/// Splits optional leading YAML frontmatter (`---\n...\n---\n`) supporting both LF and CRLF.
fn split_frontmatter(text: &str) -> Option<(String, String)> {
    let mut lines = text.split_inclusive('\n');
    let first_line = lines.next()?;
    let first_trimmed = first_line
        .trim_end_matches('\n')
        .trim_end_matches('\r')
        .trim_end_matches([' ', '\t']);
    if first_trimmed != "---" {
        return None;
    }

    let mut offset = first_line.len();
    let yaml_start = offset;
    let mut prev_end = yaml_start;

    for line in lines {
        let stripped = line
            .trim_end_matches('\n')
            .trim_end_matches('\r')
            .trim_end_matches([' ', '\t']);
        if stripped == "---" {
            let yaml_block = text[yaml_start..prev_end].to_string();
            let body_start = offset + line.len();
            let body = text[body_start..].to_string();
            return Some((yaml_block, body));
        }
        offset += line.len();
        prev_end = offset;
    }

    None
}

fn parse_skill_markdown(raw_text: &str) -> ParsedSkillMarkdown {
    let line_ending = detect_line_ending(raw_text);
    let text = strip_bom(raw_text);

    let Some((yaml_block, body)) = split_frontmatter(text) else {
        return ParsedSkillMarkdown {
            frontmatter_raw: Map::new(),
            body: text.to_string(),
            name: None,
            description: None,
            parse_warning: Some(
                "Frontmatter YAML tidak ditemukan. Menggunakan fallback nama folder dan cuplikan isi."
                    .to_string(),
            ),
            line_ending,
        };
    };

    if yaml_block.trim().is_empty() {
        return ParsedSkillMarkdown {
            frontmatter_raw: Map::new(),
            body,
            name: None,
            description: None,
            parse_warning: Some("Frontmatter YAML kosong.".to_string()),
            line_ending,
        };
    }

    match serde_yaml::from_str::<serde_yaml::Value>(&yaml_block) {
        Ok(yaml_val) => {
            let json_val = yaml_to_json(yaml_val);
            let Value::Object(map) = json_val else {
                return ParsedSkillMarkdown {
                    frontmatter_raw: Map::new(),
                    body,
                    name: None,
                    description: None,
                    parse_warning: Some(
                        "Frontmatter YAML bukan objek key-value yang valid.".to_string(),
                    ),
                    line_ending,
                };
            };

            let name = map
                .get("name")
                .and_then(Value::as_str)
                .map(|s| s.trim().to_string())
                .filter(|s| !s.is_empty());
            let description = map
                .get("description")
                .and_then(Value::as_str)
                .map(|s| s.trim().to_string())
                .filter(|s| !s.is_empty());

            let mut warnings = Vec::new();
            if name.is_none() {
                warnings.push("Field \"name\" kosong di frontmatter");
            }
            if description.is_none() {
                warnings.push("Field \"description\" kosong di frontmatter");
            }
            let parse_warning = if warnings.is_empty() {
                None
            } else {
                Some(format!("{}.", warnings.join("; ")))
            };

            ParsedSkillMarkdown {
                frontmatter_raw: map,
                body,
                name,
                description,
                parse_warning,
                line_ending,
            }
        }
        Err(err) => {
            let first_line = err.to_string();
            let short = first_line.lines().next().unwrap_or("kesalahan sintaks YAML");
            ParsedSkillMarkdown {
                frontmatter_raw: Map::new(),
                body,
                name: None,
                description: None,
                parse_warning: Some(format!(
                    "Frontmatter YAML gagal di-parse ({short}). Menggunakan fallback."
                )),
                line_ending,
            }
        }
    }
}

fn extract_frontmatter_fields(raw: &Map<String, Value>) -> SkillFrontmatterFields {
    let mut fields = SkillFrontmatterFields::default();
    if let Some(s) = raw.get("allowed-tools").and_then(Value::as_str) {
        fields.allowed_tools = Some(s.to_string());
    }
    if let Some(s) = raw.get("license").and_then(Value::as_str) {
        fields.license = Some(s.to_string());
    }
    if let Some(s) = raw.get("compatibility").and_then(Value::as_str) {
        fields.compatibility = Some(s.to_string());
    }
    if let Some(s) = raw.get("when_to_use").and_then(Value::as_str) {
        fields.when_to_use = Some(s.trim().to_string());
    }
    if let Some(s) = raw.get("argument-hint").and_then(Value::as_str) {
        fields.argument_hint = Some(s.to_string());
    }
    if let Some(b) = raw.get("disable-model-invocation").and_then(Value::as_bool) {
        fields.disable_model_invocation = Some(b);
    }
    if let Some(b) = raw.get("disable-slash-command").and_then(Value::as_bool) {
        fields.disable_slash_command = Some(b);
    }
    if let Some(s) = raw.get("homepage").and_then(Value::as_str) {
        fields.homepage = Some(s.to_string());
    }
    if let Some(v) = raw.get("version") {
        if let Some(s) = v.as_str() {
            fields.version = Some(s.to_string());
        } else if let Some(n) = v.as_f64() {
            fields.version = Some(if n.fract() == 0.0 {
                format!("{}", n as i64)
            } else {
                v.to_string()
            });
        }
    } else if let Some(Value::Object(meta)) = raw.get("metadata") {
        if let Some(v) = meta.get("version") {
            if let Some(s) = v.as_str() {
                fields.version = Some(s.to_string());
            } else if v.is_number() {
                fields.version = Some(v.to_string());
            }
        }
    }
    fields
}

fn is_word_char(ch: char) -> bool {
    ch.is_ascii_alphanumeric() || ch == '_'
}

fn contains_word_term(haystack: &str, terms: &[&str]) -> bool {
    for term in terms {
        let mut search_from = 0;
        while let Some(rel_idx) = haystack[search_from..].find(term) {
            let start = search_from + rel_idx;
            let end = start + term.len();
            let before_ok = haystack[..start]
                .chars()
                .next_back()
                .map_or(true, |c| !is_word_char(c));
            let after_ok = haystack[end..]
                .chars()
                .next()
                .map_or(true, |c| !is_word_char(c));
            if before_ok && after_ok {
                return true;
            }
            search_from = start + 1;
            if search_from >= haystack.len() {
                break;
            }
        }
    }
    false
}

/// Exact 9-category auto-categorization matching `electron/scanner.ts` precedence.
pub fn categorize_skill(
    name: &str,
    folder_name: &str,
    root: SkillRootId,
    plugin_id: Option<&str>,
    description: &str,
) -> AutoCategoryId {
    let norm_name = name.trim().to_lowercase();
    let norm_folder = folder_name.trim().to_lowercase();
    let plugin = plugin_id.map(|p| p.to_lowercase());
    let plugin_ref = plugin.as_deref();

    // 1. Explicit specialized overrides BEFORE plugin catch-alls
    if ACADEMIC_NAMES.contains(&norm_name.as_str())
        || ACADEMIC_NAMES.contains(&norm_folder.as_str())
        || norm_name.starts_with("academic-")
    {
        return AutoCategoryId::AcademicWriting;
    }

    if plugin_ref == Some("gslides")
        || SLIDES_NAMES.contains(&norm_name.as_str())
        || SLIDES_NAMES.contains(&norm_folder.as_str())
        || norm_name.starts_with("slides-")
    {
        return AutoCategoryId::SlidesPresentations;
    }

    if plugin_ref == Some("invideo")
        || VIDEO_MOTION_NAMES.contains(&norm_name.as_str())
        || VIDEO_MOTION_NAMES.contains(&norm_folder.as_str())
        || norm_name.starts_with("remotion-")
    {
        return AutoCategoryId::VideoMotion;
    }

    // 2. Science & Research
    if plugin_ref.is_some_and(|p| SCIENCE_PLUGINS.contains(&p)) {
        return AutoCategoryId::ScienceResearch;
    }

    // 3. Cloud, Backend & DevOps
    if plugin_ref.is_some_and(|p| CLOUD_PLUGINS.contains(&p))
        || norm_name == "permissioned-github"
        || norm_folder == "permissioned-github"
    {
        return AutoCategoryId::CloudBackendDevops;
    }

    // 4. UI & Design
    if plugin_ref.is_some_and(|p| UI_DESIGN_PLUGINS.contains(&p))
        || UI_DESIGN_NAMES.contains(&norm_name.as_str())
        || UI_DESIGN_NAMES.contains(&norm_folder.as_str())
    {
        return AutoCategoryId::UiDesign;
    }

    // 5. Productivity & Workspace
    if plugin_ref.is_some_and(|p| PRODUCTIVITY_PLUGINS.contains(&p))
        || PRODUCTIVITY_NAMES.contains(&norm_name.as_str())
        || PRODUCTIVITY_NAMES.contains(&norm_folder.as_str())
    {
        return AutoCategoryId::ProductivityWorkspace;
    }

    // 6. AI, Agents & System
    if plugin_ref.is_some_and(|p| AI_AGENTS_PLUGINS.contains(&p))
        || SUPERPOWERS_AI_NAMES.contains(&norm_name.as_str())
        || SUPERPOWERS_AI_NAMES.contains(&norm_folder.as_str())
    {
        return AutoCategoryId::AiAgentsSystem;
    }

    // 7. Coding & Web
    if plugin_ref.is_some_and(|p| CODING_PLUGINS.contains(&p))
        || plugin_ref == Some("superpowers")
        || CODING_EXPLICIT_NAMES.contains(&norm_name.as_str())
        || CODING_EXPLICIT_NAMES.contains(&norm_folder.as_str())
    {
        return AutoCategoryId::CodingWeb;
    }

    // 8. Remaining built-in skills map to AI, Agents & System
    if root == SkillRootId::Builtin {
        return AutoCategoryId::AiAgentsSystem;
    }

    // 9. Keyword fallbacks for future uncategorized skills
    let haystack = format!("{norm_name} {norm_folder} {}", description.to_lowercase());
    if contains_word_term(
        &haystack,
        &[
            "alphafold",
            "pubmed",
            "chembl",
            "genomics",
            "uniprot",
            "pdb",
            "arxiv",
            "biorxiv",
            "rdkit",
            "molecule",
        ],
    ) {
        return AutoCategoryId::ScienceResearch;
    }
    if contains_word_term(
        &haystack,
        &[
            "deploy",
            "hosting",
            "firestore",
            "postgres",
            "serverless",
            "supabase",
            "vercel",
            "firebase",
            "ci/cd",
        ],
    ) {
        return AutoCategoryId::CloudBackendDevops;
    }
    if contains_word_term(
        &haystack,
        &[
            "slide",
            "slides",
            "presentation",
            "pitch deck",
            "keynote",
            "powerpoint",
            "pptx",
        ],
    ) {
        return AutoCategoryId::SlidesPresentations;
    }
    if contains_word_term(
        &haystack,
        &["video", "motion", "animation", "remotion", "invideo", "after effects"],
    ) {
        return AutoCategoryId::VideoMotion;
    }
    if contains_word_term(
        &haystack,
        &[
            "latex",
            "bibtex",
            "citation",
            "skripsi",
            "tesis",
            "disertasi",
            "manuscript",
            "peer review",
        ],
    ) {
        return AutoCategoryId::AcademicWriting;
    }
    if contains_word_term(
        &haystack,
        &[
            "figma",
            "canva",
            "ui/ux",
            "wireframe",
            "design system",
            "typography",
            "palette",
        ],
    ) {
        return AutoCategoryId::UiDesign;
    }
    if contains_word_term(
        &haystack,
        &["calendar", "gmail", "sheets", "gdrive", "gdocs", "automation", "reminder"],
    ) {
        return AutoCategoryId::ProductivityWorkspace;
    }
    if contains_word_term(
        &haystack,
        &["agent", "gemini", "mcp", "workflow", "llm", "prompt engineering", "subagent"],
    ) {
        return AutoCategoryId::AiAgentsSystem;
    }

    AutoCategoryId::CodingWeb
}

/// Allowlist-only reader for `~/.gemini/config/config.json`.
/// Extracts ONLY plugin enabled booleans; never reads or logs credentials/tokens.
fn read_plugin_enabled_map(config_json_path: Option<&Path>) -> HashMap<String, bool> {
    let mut result = HashMap::new();
    let Some(path) = config_json_path else {
        return result;
    };
    if !path.exists() {
        return result;
    }
    let Ok(raw_bytes) = fs::read(path) else {
        return result;
    };
    let raw_text = String::from_utf8_lossy(&raw_bytes);
    let Ok(parsed) = serde_json::from_str::<Value>(strip_bom(&raw_text)) else {
        return result;
    };
    let Some(Value::Object(plugins_obj)) = parsed.get("plugins") else {
        return result;
    };
    for (plugin_key, entry) in plugins_obj {
        if let Value::Object(map) = entry {
            let enabled = map.get("enabled").and_then(Value::as_bool).unwrap_or(true);
            result.insert(plugin_key.clone(), enabled);
        }
    }
    result
}

fn logo_mime_for_ext(ext: &str) -> Option<&'static str> {
    match ext {
        ".svg" => Some("image/svg+xml"),
        ".png" => Some("image/png"),
        ".jpg" | ".jpeg" => Some("image/jpeg"),
        ".webp" => Some("image/webp"),
        _ => None,
    }
}

fn read_local_logo_data_url(plugin_dir: &Path, logo_field: Option<&Value>) -> Option<String> {
    let trimmed = logo_field?.as_str()?.trim();
    if trimmed.is_empty() {
        return None;
    }

    let lower = trimmed.to_lowercase();
    if lower.starts_with("http://") || lower.starts_with("https://") {
        return None;
    }

    if lower.starts_with("data:image/") {
        return if trimmed.len() <= (MAX_LOGO_BYTES as usize) * 2 {
            Some(trimmed.to_string())
        } else {
            None
        };
    }

    let candidate = plugin_dir.join(trimmed);
    let safe_path = assert_path_within_allowed_roots(&candidate, &[plugin_dir.to_path_buf()]).ok()?;
    let meta = fs::metadata(&safe_path).ok()?;
    if !meta.is_file() || meta.len() == 0 || meta.len() > MAX_LOGO_BYTES {
        return None;
    }

    let ext = safe_path
        .extension()
        .and_then(|e| e.to_str())
        .map(|e| format!(".{}", e.to_lowercase()))
        .unwrap_or_default();
    let mime = logo_mime_for_ext(&ext)?;
    let bytes = fs::read(&safe_path).ok()?;
    Some(format!("data:{mime};base64,{}", BASE64_STANDARD.encode(bytes)))
}

fn read_plugins_metadata(
    plugin_root: &Path,
    enabled_map: &HashMap<String, bool>,
) -> BTreeMap<String, PluginMeta> {
    let mut meta_map = BTreeMap::new();
    let Ok(entries) = fs::read_dir(plugin_root) else {
        return meta_map;
    };

    for entry in entries.flatten() {
        let Ok(file_type) = entry.file_type() else {
            continue;
        };
        if !file_type.is_dir() {
            continue;
        }
        let dir_name = entry.file_name().to_string_lossy().into_owned();
        if is_ignored_dir_name(&dir_name) {
            continue;
        }
        let dir_path = entry.path();
        let enabled = enabled_map.get(&dir_name).copied().unwrap_or(true);
        let fallback = PluginMeta {
            id: dir_name.clone(),
            name: dir_name.clone(),
            display_name: dir_name.clone(),
            version: None,
            description: None,
            logo_data_url: None,
            dir_path: dir_path.clone(),
            enabled,
        };

        let plugin_json_path = dir_path.join("plugin.json");
        if !plugin_json_path.exists() {
            meta_map.insert(dir_name, fallback);
            continue;
        }

        let Ok(raw_bytes) = fs::read(&plugin_json_path) else {
            meta_map.insert(dir_name, fallback);
            continue;
        };
        let raw_text = String::from_utf8_lossy(&raw_bytes);
        let Ok(Value::Object(json)) = serde_json::from_str::<Value>(strip_bom(&raw_text)) else {
            meta_map.insert(dir_name, fallback);
            continue;
        };

        let name = json
            .get("name")
            .and_then(Value::as_str)
            .map(|s| s.trim().to_string())
            .filter(|s| !s.is_empty())
            .unwrap_or_else(|| dir_name.clone());
        let display_name = json
            .get("displayName")
            .and_then(Value::as_str)
            .map(|s| s.trim().to_string())
            .filter(|s| !s.is_empty())
            .unwrap_or_else(|| name.clone());
        let version = json
            .get("version")
            .and_then(Value::as_str)
            .map(|s| s.trim().to_string())
            .filter(|s| !s.is_empty());
        let description = json
            .get("description")
            .and_then(Value::as_str)
            .map(|s| s.trim().to_string())
            .filter(|s| !s.is_empty());
        let logo_data_url = read_local_logo_data_url(&dir_path, json.get("logo"));

        meta_map.insert(
            dir_name.clone(),
            PluginMeta {
                id: dir_name,
                name,
                display_name,
                version,
                description,
                logo_data_url,
                dir_path,
                enabled,
            },
        );
    }

    meta_map
}

fn collect_skill_files(root_dir: &Path) -> Vec<PathBuf> {
    let mut results = Vec::new();
    for entry in WalkDir::new(root_dir)
        .follow_links(false)
        .into_iter()
        .filter_entry(|e| {
            if e.depth() > 0 && e.file_type().is_dir() {
                if let Some(name) = e.file_name().to_str() {
                    return !is_ignored_dir_name(name);
                }
            }
            true
        })
        .flatten()
    {
        if entry.file_type().is_file() {
            if let Some(name) = entry.file_name().to_str() {
                if name.eq_ignore_ascii_case("skill.md") {
                    results.push(entry.into_path());
                }
            }
        }
    }
    results
}

fn inspect_directory_bundle_stats(skill_dir: &Path) -> (bool, usize) {
    let mut has_subdirs = false;
    let mut bundle_count = 0usize;

    for entry in WalkDir::new(skill_dir)
        .min_depth(1)
        .follow_links(false)
        .into_iter()
        .filter_entry(|e| {
            if e.file_type().is_dir() {
                if let Some(name) = e.file_name().to_str() {
                    return !is_ignored_dir_name(name);
                }
            }
            true
        })
        .flatten()
    {
        if entry.file_type().is_dir() {
            if entry.depth() == 1 {
                has_subdirs = true;
            }
        } else if entry.file_type().is_file() {
            let is_root_skill_md = entry.depth() == 1
                && entry
                    .file_name()
                    .to_str()
                    .map_or(false, |n| n.eq_ignore_ascii_case("skill.md"));
            if !is_root_skill_md {
                bundle_count += 1;
            }
        }
    }

    (has_subdirs, bundle_count)
}

fn build_bundle_tree(skill_dir: &Path, current_dir: &Path) -> Vec<BundleFileNode> {
    let Ok(entries) = fs::read_dir(current_dir) else {
        return Vec::new();
    };
    let is_root = current_dir == skill_dir;
    let mut dirs = Vec::new();
    let mut files = Vec::new();

    for entry in entries.flatten() {
        let name = entry.file_name().to_string_lossy().into_owned();
        if is_ignored_dir_name(&name) {
            continue;
        }
        let Ok(file_type) = entry.file_type() else {
            continue;
        };
        let full_path = entry.path();
        let rel_path = full_path
            .strip_prefix(skill_dir)
            .map(path_to_posix)
            .unwrap_or_else(|_| name.clone());

        if file_type.is_dir() {
            let children = build_bundle_tree(skill_dir, &full_path);
            dirs.push(BundleFileNode {
                relative_path: rel_path,
                name,
                kind: BundleNodeKind::Dir,
                size_bytes: 0,
                ext: String::new(),
                children: Some(children),
            });
        } else if file_type.is_file() {
            if is_root && name.eq_ignore_ascii_case("skill.md") {
                continue;
            }
            let size_bytes = fs::metadata(&full_path).map(|m| m.len()).unwrap_or(0);
            let ext = Path::new(&name)
                .extension()
                .and_then(|e| e.to_str())
                .map(|e| format!(".{}", e.to_lowercase()))
                .unwrap_or_default();
            files.push(BundleFileNode {
                relative_path: rel_path,
                name,
                kind: BundleNodeKind::File,
                size_bytes,
                ext,
                children: None,
            });
        }
    }

    dirs.sort_by(|a, b| a.name.to_lowercase().cmp(&b.name.to_lowercase()).then(a.name.cmp(&b.name)));
    files.sort_by(|a, b| a.name.to_lowercase().cmp(&b.name.to_lowercase()).then(a.name.cmp(&b.name)));
    dirs.extend(files);
    dirs
}

fn compute_duplicate_status(skills: &mut [SkillEntry], hash_by_id: &HashMap<String, String>) {
    let mut groups: HashMap<String, Vec<usize>> = HashMap::new();
    for (idx, skill) in skills.iter().enumerate() {
        let key = skill.name.trim().to_lowercase();
        groups.entry(key).or_default().push(idx);
    }

    for (key, indices) in groups {
        if indices.len() <= 1 {
            let s = &mut skills[indices[0]];
            s.duplicate_group_key = None;
            s.duplicate_status = DuplicateStatus::Unique;
            s.duplicate_peer_ids.clear();
            continue;
        }

        let mut distinct_hashes = HashSet::new();
        let member_ids: Vec<String> = indices.iter().map(|&i| skills[i].id.clone()).collect();
        for &idx in &indices {
            let hash = hash_by_id.get(&skills[idx].id).map(String::as_str).unwrap_or("");
            distinct_hashes.insert(hash.to_string());
        }
        let status = if distinct_hashes.len() == 1 {
            DuplicateStatus::Identical
        } else {
            DuplicateStatus::Diverged
        };

        for (pos, &idx) in indices.iter().enumerate() {
            let peer_ids: Vec<String> = member_ids
                .iter()
                .enumerate()
                .filter(|(p, _)| *p != pos)
                .map(|(_, id)| id.clone())
                .collect();
            let s = &mut skills[idx];
            s.duplicate_group_key = Some(key.clone());
            s.duplicate_status = status;
            s.duplicate_peer_ids = peer_ids;
        }
    }
}

fn sorted_categories_by_frequency(members: &[&SkillEntry]) -> Vec<String> {
    let mut counts: HashMap<&'static str, usize> = HashMap::new();
    for skill in members {
        *counts.entry(skill.auto_category.as_str()).or_insert(0) += 1;
    }
    let mut pairs: Vec<(&'static str, usize)> = counts.into_iter().collect();
    pairs.sort_by(|a, b| b.1.cmp(&a.1).then_with(|| a.0.cmp(b.0)));
    pairs.into_iter().map(|(cat, _)| cat.to_string()).collect()
}

struct CustomSuiteDef {
    id: &'static str,
    name: &'static str,
    display_name: &'static str,
    description: &'static str,
    matches: fn(&SkillEntry) -> bool,
}

fn match_academic_suite(s: &SkillEntry) -> bool {
    s.root == SkillRootId::Custom
        && (s.folder_name.starts_with("academic-")
            || s.folder_name.starts_with("paper-")
            || s.folder_name == "bib-search-citation"
            || s.folder_name == "deep-research"
            || s.folder_name == "latex-paper-en")
}

fn match_slides_suite(s: &SkillEntry) -> bool {
    s.root == SkillRootId::Custom
        && (s.folder_name.starts_with("slides-") || s.folder_name == "presentation-slide-standards")
}

fn match_ipb_suite(s: &SkillEntry) -> bool {
    s.root == SkillRootId::Custom
        && (s.folder_name == "lkp-praktikum-ipb" || s.folder_name == "ppki-ipb")
}

fn match_remotion_suite(s: &SkillEntry) -> bool {
    s.root == SkillRootId::Custom && s.folder_name.starts_with("remotion-")
}

const CUSTOM_SUITE_DEFINITIONS: &[CustomSuiteDef] = &[
    CustomSuiteDef {
        id: "custom-suite:academic-writing-suite",
        name: "academic-writing-suite",
        display_name: "Academic Writing Suite",
        description: "Rangkaian skill riset, penulisan ilmiah, sitasi, LaTeX, dan audit naskah.",
        matches: match_academic_suite,
    },
    CustomSuiteDef {
        id: "custom-suite:slides-suite",
        name: "slides-suite",
        display_name: "Slides Suite",
        description: "Kumpulan skill pembuatan, ekstraksi, kritik, audit, dan polesan dek presentasi.",
        matches: match_slides_suite,
    },
    CustomSuiteDef {
        id: "custom-suite:ipb-reports",
        name: "ipb-reports",
        display_name: "IPB Reports",
        description: "Templat dan standar penulisan LKP serta laporan akhir sesuai pedoman IPB.",
        matches: match_ipb_suite,
    },
    CustomSuiteDef {
        id: "custom-suite:remotion-suite",
        name: "remotion-suite",
        display_name: "Remotion Suite",
        description: "Perencanaan dan praktik terbaik video motion berbasis Remotion.",
        matches: match_remotion_suite,
    },
];

pub fn build_packs(
    skills: &[SkillEntry],
    plugins_meta: &BTreeMap<String, PluginMeta>,
    group_custom_suites: bool,
) -> Vec<PluginPack> {
    let mut packs = Vec::new();

    // 1. Plugin packs (multi-skill & single-skill)
    let mut skills_by_plugin: BTreeMap<String, Vec<&SkillEntry>> = BTreeMap::new();
    for skill in skills {
        if skill.root == SkillRootId::Plugin {
            if let Some(ref pid) = skill.plugin_id {
                skills_by_plugin.entry(pid.clone()).or_default().push(skill);
            }
        }
    }

    let mut plugin_ids: HashSet<String> = plugins_meta.keys().cloned().collect();
    plugin_ids.extend(skills_by_plugin.keys().cloned());
    let mut sorted_ids: Vec<String> = plugin_ids.into_iter().collect();
    sorted_ids.sort();

    for plugin_id in sorted_ids {
        let Some(members) = skills_by_plugin.get(&plugin_id) else {
            continue;
        };
        if members.is_empty() {
            continue;
        }
        let meta = plugins_meta.get(&plugin_id);
        let primary_count = members.iter().filter(|s| !s.is_mirror).count();
        let mirror_count = members.len() - primary_count;
        let latest_mtime_ms = members.iter().map(|s| s.mtime_ms).max().unwrap_or(0);

        packs.push(PluginPack {
            id: format!("plugin:{plugin_id}"),
            name: meta.map(|m| m.name.clone()).unwrap_or_else(|| plugin_id.clone()),
            display_name: meta
                .map(|m| m.display_name.clone())
                .unwrap_or_else(|| plugin_id.clone()),
            root: SkillRootId::Plugin,
            kind: if members.len() >= 2 {
                PackKind::PluginMulti
            } else {
                PackKind::PluginSingle
            },
            version: meta.and_then(|m| m.version.clone()),
            description: meta.and_then(|m| m.description.clone()),
            logo_data_url: meta.and_then(|m| m.logo_data_url.clone()),
            dir_path: meta.map(|m| path_to_display_string(&m.dir_path)),
            skill_ids: members.iter().map(|s| s.id.clone()).collect(),
            primary_count,
            mirror_count,
            total_count: members.len(),
            categories: sorted_categories_by_frequency(members),
            latest_mtime_ms,
            enabled: Some(meta.map(|m| m.enabled).unwrap_or(true)),
        });
    }

    // 2. Built-in pack
    let builtin_members: Vec<&SkillEntry> =
        skills.iter().filter(|s| s.root == SkillRootId::Builtin).collect();
    if !builtin_members.is_empty() {
        let builtin_root_dir = Path::new(&builtin_members[0].dir_path)
            .parent()
            .map(path_to_display_string);
        let primary_count = builtin_members.iter().filter(|s| !s.is_mirror).count();
        let mirror_count = builtin_members.len() - primary_count;
        let latest_mtime_ms = builtin_members.iter().map(|s| s.mtime_ms).max().unwrap_or(0);

        packs.push(PluginPack {
            id: "builtin:antigravity".to_string(),
            name: "antigravity-builtin".to_string(),
            display_name: "Antigravity Built-in".to_string(),
            root: SkillRootId::Builtin,
            kind: PackKind::BuiltinPack,
            version: None,
            description: Some(
                "Kumpulan skill bawaan sistem Antigravity termasuk orkestrasi swarm, migrasi, dan alat inti."
                    .to_string(),
            ),
            logo_data_url: None,
            dir_path: builtin_root_dir,
            skill_ids: builtin_members.iter().map(|s| s.id.clone()).collect(),
            primary_count,
            mirror_count,
            total_count: builtin_members.len(),
            categories: sorted_categories_by_frequency(&builtin_members),
            latest_mtime_ms,
            enabled: Some(true),
        });
    }

    // 3. Optional custom suites
    if group_custom_suites {
        for suite in CUSTOM_SUITE_DEFINITIONS {
            let members: Vec<&SkillEntry> = skills.iter().filter(|s| (suite.matches)(s)).collect();
            if members.len() < 2 {
                continue;
            }
            let primary_count = members.iter().filter(|s| !s.is_mirror).count();
            let mirror_count = members.len() - primary_count;
            let latest_mtime_ms = members.iter().map(|s| s.mtime_ms).max().unwrap_or(0);

            packs.push(PluginPack {
                id: suite.id.to_string(),
                name: suite.name.to_string(),
                display_name: suite.display_name.to_string(),
                root: SkillRootId::Custom,
                kind: PackKind::CustomSuite,
                version: None,
                description: Some(suite.description.to_string()),
                logo_data_url: None,
                dir_path: None,
                skill_ids: members.iter().map(|s| s.id.clone()).collect(),
                primary_count,
                mirror_count,
                total_count: members.len(),
                categories: sorted_categories_by_frequency(&members),
                latest_mtime_ms,
                enabled: Some(true),
            });
        }
    }

    packs
}

pub fn compute_stats(
    skills: &[SkillEntry],
    plugins_meta: &BTreeMap<String, PluginMeta>,
) -> VaultStats {
    let mut category_counts_primary = BTreeMap::new();
    let mut category_counts_raw = BTreeMap::new();
    for cat in AutoCategoryId::ALL {
        category_counts_primary.insert(cat.as_str().to_string(), 0);
        category_counts_raw.insert(cat.as_str().to_string(), 0);
    }

    let mut unique_names = HashSet::new();
    let mut plugin_ids_seen: HashSet<String> = plugins_meta.keys().cloned().collect();
    let mut mirror_count = 0usize;
    let mut custom_count = 0usize;
    let mut plugin_skill_count = 0usize;
    let mut builtin_count = 0usize;

    for skill in skills {
        unique_names.insert(skill.name.trim().to_lowercase());
        let cat_key = skill.auto_category.as_str().to_string();
        *category_counts_raw.entry(cat_key.clone()).or_insert(0) += 1;
        if skill.is_mirror {
            mirror_count += 1;
        } else {
            *category_counts_primary.entry(cat_key).or_insert(0) += 1;
        }

        match skill.root {
            SkillRootId::Custom => custom_count += 1,
            SkillRootId::Plugin => {
                plugin_skill_count += 1;
                if let Some(ref pid) = skill.plugin_id {
                    plugin_ids_seen.insert(pid.clone());
                }
            }
            SkillRootId::Builtin => builtin_count += 1,
        }
    }

    VaultStats {
        total_raw: skills.len(),
        total_primary: skills.len() - mirror_count,
        mirror_count,
        custom_count,
        plugin_count: plugin_ids_seen.len(),
        plugin_skill_count,
        builtin_count,
        unique_name_count: unique_names.len(),
        category_counts_primary,
        category_counts_raw,
    }
}

pub fn scan_all_roots(
    roots: &SkillRootsConfig,
    group_custom_suites: bool,
    include_content: bool,
) -> ScanResult {
    let root_list = [
        (SkillRootId::Custom, &roots.custom),
        (SkillRootId::Plugin, &roots.plugin),
        (SkillRootId::Builtin, &roots.builtin),
    ];

    let mut watched_roots = Vec::new();
    let mut missing_roots = Vec::new();
    for (_, dir) in &root_list {
        let display = path_to_display_string(dir);
        if dir.exists() {
            watched_roots.push(display);
        } else {
            missing_roots.push(display);
        }
    }

    let enabled_map = read_plugin_enabled_map(roots.config_json_path.as_deref());
    let plugins_meta = read_plugins_metadata(&roots.plugin, &enabled_map);

    let mut skills = Vec::new();
    let mut hash_by_id = HashMap::new();

    for (root_id, root_dir) in &root_list {
        if !root_dir.exists() {
            continue;
        }
        let skill_files = collect_skill_files(root_dir);
        for abs_path in skill_files {
            let Ok(meta) = fs::metadata(&abs_path) else {
                continue;
            };
            let Ok(buf) = fs::read(&abs_path) else {
                continue;
            };
            let raw_text = String::from_utf8_lossy(&buf).into_owned();
            let dir_path = abs_path
                .parent()
                .map(Path::to_path_buf)
                .unwrap_or_else(|| root_dir.to_path_buf());
            let rel_path = abs_path
                .strip_prefix(root_dir)
                .map(path_to_posix)
                .unwrap_or_default();
            let folder_name = dir_path
                .file_name()
                .and_then(|n| n.to_str())
                .unwrap_or("")
                .to_string();
            let id = compute_skill_id(*root_id, &rel_path);

            let mut plugin_id = None;
            let mut plugin_name = None;
            let mut plugin_version = None;
            let mut plugin_logo_data_url = None;

            if *root_id == SkillRootId::Plugin {
                if let Some(first_seg) = rel_path.split('/').next().filter(|s| !s.is_empty()) {
                    plugin_id = Some(first_seg.to_string());
                    let pmeta = plugins_meta.get(first_seg);
                    plugin_name = Some(
                        pmeta
                            .map(|m| m.display_name.clone())
                            .unwrap_or_else(|| first_seg.to_string()),
                    );
                    plugin_version = pmeta.and_then(|m| m.version.clone());
                    plugin_logo_data_url = pmeta.and_then(|m| m.logo_data_url.clone());
                }
            }

            let parsed = parse_skill_markdown(&raw_text);
            let name = parsed.name.unwrap_or_else(|| folder_name.clone());
            let description = parsed
                .description
                .unwrap_or_else(|| extract_fallback_description(&parsed.body));
            let summary = build_summary(&parsed.frontmatter_raw, &description);
            let (is_mirror, mirror_kind) = detect_mirror(&rel_path);
            let auto_category = categorize_skill(
                &name,
                &folder_name,
                *root_id,
                plugin_id.as_deref(),
                &description,
            );

            let line_count = if raw_text.is_empty() {
                0
            } else {
                raw_text.split('\n').count()
            };
            let mtime_ms = meta
                .modified()
                .ok()
                .and_then(|t| t.duration_since(UNIX_EPOCH).ok())
                .map(|d| d.as_millis() as u64)
                .unwrap_or(0);
            let (has_subdirs, bundle_count) = inspect_directory_bundle_stats(&dir_path);
            let frontmatter_fields = extract_frontmatter_fields(&parsed.frontmatter_raw);

            let content = if include_content {
                Some(parsed.body)
            } else {
                None
            };

            hash_by_id.insert(id.clone(), sha256_bytes(&buf));
            skills.push(SkillEntry {
                id,
                name_mismatch: name != folder_name,
                name,
                folder_name,
                root: *root_id,
                plugin_id,
                plugin_name,
                plugin_version,
                plugin_logo_data_url,
                rel_path,
                abs_path: path_to_display_string(&abs_path),
                dir_path: path_to_display_string(&dir_path),
                description,
                summary,
                auto_category,
                is_mirror,
                mirror_kind,
                duplicate_group_key: None,
                duplicate_status: DuplicateStatus::Unique,
                duplicate_peer_ids: Vec::new(),
                frontmatter_raw: parsed.frontmatter_raw,
                frontmatter_fields,
                parse_warning: parsed.parse_warning,
                line_ending: Some(parsed.line_ending),
                size_bytes: meta.len(),
                line_count,
                mtime_ms,
                has_subdirs,
                bundle_count,
                content_loaded: Some(include_content),
                content,
            });
        }
    }

    compute_duplicate_status(&mut skills, &hash_by_id);
    skills.sort_by(|a, b| {
        a.name
            .to_lowercase()
            .cmp(&b.name.to_lowercase())
            .then_with(|| a.name.cmp(&b.name))
            .then_with(|| a.rel_path.cmp(&b.rel_path))
    });

    let packs = build_packs(&skills, &plugins_meta, group_custom_suites);
    let stats = compute_stats(&skills, &plugins_meta);

    ScanResult {
        skills,
        packs,
        plugins_meta,
        stats,
        watched_roots,
        missing_roots,
        scanned_at: now_ms(),
    }
}

pub fn read_skill_detail(skill: &SkillEntry) -> Result<SkillDetailResult, String> {
    let skill_dir = PathBuf::from(&skill.dir_path);
    let skill_abs = PathBuf::from(&skill.abs_path);
    let safe_path = assert_path_within_allowed_roots(&skill_abs, &[skill_dir.clone()])?;
    let raw_bytes =
        fs::read(&safe_path).map_err(|e| format!("Gagal membaca SKILL.md: {e}"))?;
    let raw_text = String::from_utf8_lossy(&raw_bytes);
    let raw_markdown = strip_bom(&raw_text).to_string();
    let parsed = parse_skill_markdown(&raw_markdown);
    let bundle_tree = build_bundle_tree(&skill_dir, &skill_dir);
    Ok(SkillDetailResult {
        content: parsed.body,
        raw_markdown,
        bundle_tree,
    })
}

pub fn read_bundle_text_file(
    skill: &SkillEntry,
    rel_path: &str,
) -> Result<BundleTextFileResult, String> {
    if rel_path.is_empty() || rel_path.contains('\0') {
        return Err("Path file bundle tidak valid.".to_string());
    }
    let rel = Path::new(rel_path);
    if rel.is_absolute()
        || rel.components().any(|c| {
            matches!(c, Component::Prefix(_) | Component::RootDir)
        })
    {
        return Err("Akses ditolak: path file bundle harus relatif.".to_string());
    }

    let skill_dir = PathBuf::from(&skill.dir_path);
    let candidate = skill_dir.join(rel);
    let safe_path = assert_path_within_allowed_roots(&candidate, &[skill_dir])?;

    let meta = fs::metadata(&safe_path).map_err(|e| format!("File tidak ditemukan: {e}"))?;
    if !meta.is_file() {
        return Err("Target bukan file.".to_string());
    }

    let ext = safe_path
        .extension()
        .and_then(|e| e.to_str())
        .map(|e| format!(".{}", e.to_lowercase()))
        .unwrap_or_default();
    if BINARY_EXTENSIONS.contains(&ext.as_str()) {
        return Ok(BundleTextFileResult {
            content: String::new(),
            truncated: false,
            binary: true,
        });
    }

    let truncated = meta.len() as usize > MAX_BUNDLE_PREVIEW_BYTES;
    let mut file = File::open(&safe_path).map_err(|e| format!("Gagal membuka file bundle: {e}"))?;
    let mut buffer = Vec::new();
    let mut limited = (&mut file).take(MAX_BUNDLE_PREVIEW_BYTES as u64);
    limited
        .read_to_end(&mut buffer)
        .map_err(|e| format!("Gagal membaca file bundle: {e}"))?;

    let probe_len = buffer.len().min(8192);
    if buffer[..probe_len].contains(&0) {
        return Ok(BundleTextFileResult {
            content: String::new(),
            truncated: false,
            binary: true,
        });
    }

    Ok(BundleTextFileResult {
        content: String::from_utf8_lossy(&buffer).into_owned(),
        truncated,
        binary: false,
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    fn make_temp_dir(label: &str) -> PathBuf {
        let dir = std::env::temp_dir().join(format!(
            "agy_vault_scanner_test_{label}_{}_{}",
            std::process::id(),
            now_ms()
        ));
        let _ = fs::remove_dir_all(&dir);
        fs::create_dir_all(&dir).unwrap();
        dir
    }

    #[test]
    fn parses_multiline_yaml_and_strips_bom() {
        let raw = "\u{feff}---\r\nname: sample-skill\r\ndescription: >\r\n  First line here.\r\n  Second line here.\r\nversion: 1.2\r\n---\r\n# Heading\r\nBody text.\r\n";
        let parsed = parse_skill_markdown(raw);
        assert!(parsed.parse_warning.is_none());
        assert_eq!(parsed.name.as_deref(), Some("sample-skill"));
        assert_eq!(parsed.line_ending, LineEnding::Crlf);
        assert!(parsed
            .description
            .as_deref()
            .unwrap_or("")
            .contains("First line here."));
        assert!(parsed.body.starts_with("# Heading"));
        let fields = extract_frontmatter_fields(&parsed.frontmatter_raw);
        assert_eq!(fields.version.as_deref(), Some("1.2"));
    }

    #[test]
    fn handles_malformed_yaml_with_warning_fallback() {
        let raw = "---\nname: broken\ndescription: [unterminated\n---\nFallback paragraph content.\n";
        let parsed = parse_skill_markdown(raw);
        assert!(parsed.parse_warning.is_some());
        assert!(parsed.name.is_none());
        assert_eq!(
            extract_fallback_description(&parsed.body),
            "Fallback paragraph content."
        );
    }

    #[test]
    fn enforces_nine_category_precedence() {
        assert_eq!(
            categorize_skill(
                "figma-use-slides",
                "figma-use-slides",
                SkillRootId::Plugin,
                Some("figma"),
                "Create slide decks"
            ),
            AutoCategoryId::SlidesPresentations
        );
        assert_eq!(
            categorize_skill(
                "antislop-copywriting",
                "antislop-copywriting",
                SkillRootId::Custom,
                None,
                "Clean writing"
            ),
            AutoCategoryId::AcademicWriting
        );
        assert_eq!(
            categorize_skill(
                "ui-ux-pro-max",
                "ui-ux-pro-max",
                SkillRootId::Custom,
                None,
                "UI design intelligence"
            ),
            AutoCategoryId::UiDesign
        );
        assert_eq!(
            categorize_skill(
                "unknown-chem",
                "unknown-chem",
                SkillRootId::Custom,
                None,
                "Analyze pubmed and rdkit molecule data"
            ),
            AutoCategoryId::ScienceResearch
        );
    }

    #[test]
    fn detects_mirrors_duplicates_and_bom_plugin_json() {
        let root = make_temp_dir("dup_mirror");
        let custom = root.join("custom");
        let plugin = root.join("plugin");
        let builtin = root.join("builtin");
        fs::create_dir_all(custom.join("alpha")).unwrap();
        fs::create_dir_all(plugin.join("demo").join("upstream").join("alpha")).unwrap();
        fs::create_dir_all(&builtin).unwrap();

        let content = "---\nname: alpha\ndescription: Identical skill.\n---\nBody\n";
        fs::write(custom.join("alpha").join("SKILL.md"), content).unwrap();
        fs::write(
            plugin.join("demo").join("upstream").join("alpha").join("SKILL.md"),
            content,
        )
        .unwrap();
        fs::write(
            plugin.join("demo").join("plugin.json"),
            "\u{feff}{\"name\":\"demo\",\"displayName\":\"Demo Plugin\",\"version\":\"2.0.0\"}",
        )
        .unwrap();

        let cfg = SkillRootsConfig {
            custom,
            plugin,
            builtin,
            config_json_path: None,
        };
        let res = scan_all_roots(&cfg, false, true);
        assert_eq!(res.skills.len(), 2);
        assert_eq!(res.stats.total_primary, 1);
        assert_eq!(res.stats.mirror_count, 1);
        assert!(res
            .skills
            .iter()
            .all(|s| s.duplicate_status == DuplicateStatus::Identical));
        let mirror = res.skills.iter().find(|s| s.is_mirror).unwrap();
        assert_eq!(mirror.mirror_kind, Some(MirrorKind::Upstream));
        assert_eq!(mirror.plugin_name.as_deref(), Some("Demo Plugin"));
        assert_eq!(mirror.plugin_version.as_deref(), Some("2.0.0"));

        let _ = fs::remove_dir_all(&root);
    }

    #[test]
    fn rejects_bundle_path_traversal() {
        let root = make_temp_dir("traversal");
        let skill_dir = root.join("my-skill");
        fs::create_dir_all(&skill_dir).unwrap();
        fs::write(skill_dir.join("SKILL.md"), "---\nname: my-skill\n---\n").unwrap();
        fs::write(root.join("secret.txt"), "top-secret").unwrap();

        let cfg = SkillRootsConfig {
            custom: root.clone(),
            plugin: root.join("plugins"),
            builtin: root.join("builtin"),
            config_json_path: None,
        };
        let res = scan_all_roots(&cfg, false, false);
        let skill = res.skills.first().unwrap();
        let err = read_bundle_text_file(skill, "../secret.txt").unwrap_err();
        assert!(err.contains("Akses ditolak"));

        let _ = fs::remove_dir_all(&root);
    }
}
