use serde::{Deserialize, Deserializer, Serialize};
use serde_json::{Map, Value};
use std::collections::BTreeMap;
use std::time::{SystemTime, UNIX_EPOCH};

pub fn now_ms() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis() as u64)
        .unwrap_or(0)
}

/// Formats today's UTC date as `YYYY-MM-DD` without pulling in `chrono`.
pub fn today_iso_date() -> String {
    let secs = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_secs() as i64)
        .unwrap_or(0);
    let days = secs.div_euclid(86_400);
    let (year, month, day) = civil_from_days(days);
    format!("{year:04}-{month:02}-{day:02}")
}

/// Howard Hinnant's civil_from_days algorithm (days since 1970-01-01).
fn civil_from_days(z: i64) -> (i64, u32, u32) {
    let z = z + 719_468;
    let era = if z >= 0 { z } else { z - 146_096 } / 146_097;
    let doe = (z - era * 146_097) as u64;
    let yoe = (doe - doe / 1_460 + doe / 36_524 - doe / 146_096) / 365;
    let y = yoe as i64 + era * 400;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy + 2) / 153;
    let d = doy - (153 * mp + 2) / 5 + 1;
    let m = if mp < 10 { mp + 3 } else { mp - 9 };
    let year = if m <= 2 { y + 1 } else { y };
    (year, m as u32, d as u32)
}

/// Deserializes an optional nullable field so omitted -> `None`, `null` -> `Some(None)`,
/// and a value `v` -> `Some(Some(v))`.
pub fn deserialize_double_option<'de, T, D>(deserializer: D) -> Result<Option<Option<T>>, D::Error>
where
    T: Deserialize<'de>,
    D: Deserializer<'de>,
{
    Option::<T>::deserialize(deserializer).map(Some)
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "kebab-case")]
pub enum SkillRootId {
    Custom,
    Plugin,
    Builtin,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "kebab-case")]
pub enum AutoCategoryId {
    ScienceResearch,
    CloudBackendDevops,
    UiDesign,
    CodingWeb,
    AiAgentsSystem,
    VideoMotion,
    AcademicWriting,
    SlidesPresentations,
    ProductivityWorkspace,
}

impl AutoCategoryId {
    pub const ALL: [AutoCategoryId; 9] = [
        AutoCategoryId::ScienceResearch,
        AutoCategoryId::CloudBackendDevops,
        AutoCategoryId::UiDesign,
        AutoCategoryId::CodingWeb,
        AutoCategoryId::AiAgentsSystem,
        AutoCategoryId::VideoMotion,
        AutoCategoryId::AcademicWriting,
        AutoCategoryId::SlidesPresentations,
        AutoCategoryId::ProductivityWorkspace,
    ];

    pub fn as_str(self) -> &'static str {
        match self {
            AutoCategoryId::ScienceResearch => "science-research",
            AutoCategoryId::CloudBackendDevops => "cloud-backend-devops",
            AutoCategoryId::UiDesign => "ui-design",
            AutoCategoryId::CodingWeb => "coding-web",
            AutoCategoryId::AiAgentsSystem => "ai-agents-system",
            AutoCategoryId::VideoMotion => "video-motion",
            AutoCategoryId::AcademicWriting => "academic-writing",
            AutoCategoryId::SlidesPresentations => "slides-presentations",
            AutoCategoryId::ProductivityWorkspace => "productivity-workspace",
        }
    }
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CustomCategoryDef {
    pub id: String,
    pub label: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub description: Option<String>,
    #[serde(default)]
    pub created_at: u64,
    #[serde(default)]
    pub updated_at: u64,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "kebab-case")]
pub enum DuplicateStatus {
    Unique,
    Identical,
    Diverged,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "kebab-case")]
pub enum MirrorKind {
    Openclaw,
    Upstream,
    Figquery,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "kebab-case")]
pub enum BundleNodeKind {
    File,
    Dir,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BundleFileNode {
    pub relative_path: String,
    pub name: String,
    pub kind: BundleNodeKind,
    pub size_bytes: u64,
    pub ext: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub children: Option<Vec<BundleFileNode>>,
}

#[derive(Debug, Clone, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SkillFrontmatterFields {
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub allowed_tools: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub license: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub compatibility: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub when_to_use: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub argument_hint: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub disable_model_invocation: Option<bool>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub disable_slash_command: Option<bool>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub homepage: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub version: Option<String>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "kebab-case")]
pub enum LineEnding {
    Lf,
    Crlf,
    Mixed,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SkillEntry {
    pub id: String,
    pub name: String,
    pub folder_name: String,
    pub name_mismatch: bool,
    pub root: SkillRootId,
    pub plugin_id: Option<String>,
    pub plugin_name: Option<String>,
    pub plugin_version: Option<String>,
    pub plugin_logo_data_url: Option<String>,
    pub rel_path: String,
    pub abs_path: String,
    pub dir_path: String,
    pub description: String,
    pub summary: String,
    pub auto_category: AutoCategoryId,
    pub is_mirror: bool,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub mirror_kind: Option<MirrorKind>,
    pub duplicate_group_key: Option<String>,
    pub duplicate_status: DuplicateStatus,
    pub duplicate_peer_ids: Vec<String>,
    pub frontmatter_raw: Map<String, Value>,
    pub frontmatter_fields: SkillFrontmatterFields,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub parse_warning: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub line_ending: Option<LineEnding>,
    pub size_bytes: u64,
    pub line_count: usize,
    pub mtime_ms: u64,
    pub has_subdirs: bool,
    pub bundle_count: usize,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub content_loaded: Option<bool>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub content: Option<String>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "kebab-case")]
pub enum PackKind {
    PluginMulti,
    PluginSingle,
    BuiltinPack,
    CustomSuite,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PluginPack {
    pub id: String,
    pub name: String,
    pub display_name: String,
    pub root: SkillRootId,
    pub kind: PackKind,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub version: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub description: Option<String>,
    pub logo_data_url: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub dir_path: Option<String>,
    pub skill_ids: Vec<String>,
    pub primary_count: usize,
    pub mirror_count: usize,
    pub total_count: usize,
    pub categories: Vec<String>,
    pub latest_mtime_ms: u64,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub enabled: Option<bool>,
}

#[derive(Debug, Clone, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SkillCuration {
    pub pinned: bool,
    pub custom_category: Option<String>,
    pub tags: Vec<String>,
    pub note: String,
    pub updated_at: u64,
}

#[derive(Debug, Clone, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SkillUsage {
    pub open_count: u64,
    pub copy_count: u64,
    pub explorer_open_count: u64,
    pub last_used_at: Option<u64>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub dormant_hidden: Option<bool>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct OrphanEntry {
    pub last_known_name: String,
    pub last_known_path: String,
    pub deleted_at: u64,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub curation: Option<SkillCuration>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub usage: Option<SkillUsage>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "kebab-case")]
pub enum ViewMode {
    Pack,
    Flat,
}

impl Default for ViewMode {
    fn default() -> Self {
        ViewMode::Pack
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UserPreferences {
    pub show_mirrors: bool,
    pub dormant_days: u32,
    pub group_custom_suites: bool,
    pub default_view_mode: ViewMode,
}

impl Default for UserPreferences {
    fn default() -> Self {
        Self {
            show_mirrors: false,
            dormant_days: 30,
            group_custom_suites: false,
            default_view_mode: ViewMode::Pack,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CurationStoreData {
    pub version: u32,
    pub skills: BTreeMap<String, SkillCuration>,
    pub usage: BTreeMap<String, SkillUsage>,
    pub custom_categories: Vec<CustomCategoryDef>,
    pub orphans: BTreeMap<String, OrphanEntry>,
    pub preferences: UserPreferences,
}

impl Default for CurationStoreData {
    fn default() -> Self {
        Self {
            version: 1,
            skills: BTreeMap::new(),
            usage: BTreeMap::new(),
            custom_categories: Vec::new(),
            orphans: BTreeMap::new(),
            preferences: UserPreferences::default(),
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "kebab-case")]
pub enum WatcherStatus {
    Scanning,
    Watching,
    Reconnecting,
    Error,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct WatcherState {
    pub status: WatcherStatus,
    pub watched_roots: Vec<String>,
    pub missing_roots: Vec<String>,
    pub last_scan_at: Option<u64>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub error_message: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub last_change_summary: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct VaultStats {
    pub total_raw: usize,
    pub total_primary: usize,
    pub mirror_count: usize,
    pub custom_count: usize,
    pub plugin_count: usize,
    pub plugin_skill_count: usize,
    pub builtin_count: usize,
    pub unique_name_count: usize,
    pub category_counts_primary: BTreeMap<String, usize>,
    pub category_counts_raw: BTreeMap<String, usize>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct VaultSnapshot {
    pub skills: Vec<SkillEntry>,
    pub packs: Vec<PluginPack>,
    pub curation: CurationStoreData,
    pub watcher: WatcherState,
    pub stats: VaultStats,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SkillDetailResult {
    pub content: String,
    pub raw_markdown: String,
    pub bundle_tree: Vec<BundleFileNode>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BundleTextFileResult {
    pub content: String,
    pub truncated: bool,
    pub binary: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BackupOperationResult {
    pub ok: bool,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub canceled: Option<bool>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub file_path: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub error: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub imported_count: Option<usize>,
}

#[derive(Debug, Clone, Default, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SkillCurationPatch {
    #[serde(default)]
    pub pinned: Option<bool>,
    #[serde(default, deserialize_with = "deserialize_double_option")]
    pub custom_category: Option<Option<String>>,
    #[serde(default)]
    pub tags: Option<Vec<String>>,
    #[serde(default)]
    pub note: Option<String>,
}

#[derive(Debug, Clone, Default, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UserPreferencesPatch {
    #[serde(default)]
    pub show_mirrors: Option<bool>,
    #[serde(default)]
    pub dormant_days: Option<u32>,
    #[serde(default)]
    pub group_custom_suites: Option<bool>,
    #[serde(default)]
    pub default_view_mode: Option<ViewMode>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct OkResult {
    pub ok: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub error: Option<String>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CopyResult {
    pub ok: bool,
}
