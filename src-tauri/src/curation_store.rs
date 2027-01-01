use crate::scanner::strip_bom;
use crate::types::{
    now_ms, BackupOperationResult, CurationStoreData, CustomCategoryDef, OrphanEntry,
    SkillCuration, SkillCurationPatch, SkillUsage, UserPreferences, UserPreferencesPatch,
};
use serde::Serialize;
use serde_json::Value;
use std::collections::{BTreeMap, HashMap, HashSet};
use std::fs::{self, File};
use std::io::Write;
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicU64, Ordering};

const BACKUP_VERSION: u32 = 1;
static TMP_COUNTER: AtomicU64 = AtomicU64::new(0);

#[derive(Debug, Clone)]
pub struct ActiveSkillRef {
    pub id: String,
    pub name: String,
    pub abs_path: String,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
struct BackupPayload<'a> {
    version: u32,
    exported_at: u64,
    skills: &'a BTreeMap<String, SkillCuration>,
    usage: &'a BTreeMap<String, SkillUsage>,
    custom_categories: &'a [CustomCategoryDef],
    orphans: &'a BTreeMap<String, OrphanEntry>,
    preferences: &'a UserPreferences,
}

fn has_meaningful_curation(curation: &SkillCuration) -> bool {
    curation.pinned
        || curation.custom_category.is_some()
        || !curation.tags.is_empty()
        || !curation.note.trim().is_empty()
}

fn has_meaningful_usage(usage: &SkillUsage) -> bool {
    usage.open_count > 0
        || usage.copy_count > 0
        || usage.explorer_open_count > 0
        || usage.last_used_at.is_some()
        || usage.dormant_hidden.unwrap_or(false)
}

fn normalize_tags(tags: Vec<String>) -> Vec<String> {
    let mut seen = HashSet::new();
    let mut out = Vec::new();
    for raw in tags {
        let trimmed = raw.trim();
        if !trimmed.is_empty() && seen.insert(trimmed.to_string()) {
            out.push(trimmed.to_string());
        }
    }
    out
}

fn atomic_write_json<T: Serialize>(file_path: &Path, data: &T) -> Result<(), String> {
    if let Some(parent) = file_path.parent() {
        fs::create_dir_all(parent)
            .map_err(|e| format!("Gagal membuat direktori penyimpanan: {e}"))?;
    }

    let file_name = file_path
        .file_name()
        .and_then(|n| n.to_str())
        .unwrap_or("curation.json");
    let seq = TMP_COUNTER.fetch_add(1, Ordering::Relaxed);
    let tmp_path = file_path.with_file_name(format!(
        "{file_name}.{}.{}.{seq}.tmp",
        std::process::id(),
        now_ms()
    ));

    let payload = serde_json::to_string_pretty(data)
        .map_err(|e| format!("Gagal menyerialisasi metadata JSON: {e}"))?;

    let write_res = (|| -> std::io::Result<()> {
        {
            let mut file = File::create(&tmp_path)?;
            file.write_all(payload.as_bytes())?;
            file.sync_all()?;
        }

        if let Err(rename_err) = fs::rename(&tmp_path, file_path) {
            if file_path.exists() {
                fs::copy(&tmp_path, file_path)?;
                let _ = fs::remove_file(&tmp_path);
            } else {
                return Err(rename_err);
            }
        }
        Ok(())
    })();

    if let Err(err) = write_res {
        let _ = fs::remove_file(&tmp_path);
        return Err(format!("Gagal menulis file penyimpanan: {err}"));
    }

    Ok(())
}

fn validate_and_parse_store_data(raw_text: &str) -> Result<CurationStoreData, String> {
    let parsed: Value = serde_json::from_str(strip_bom(raw_text))
        .map_err(|e| format!("JSON tidak valid: {e}"))?;
    let Value::Object(obj) = &parsed else {
        return Err("Format JSON cadangan harus berupa objek.".to_string());
    };
    let version = obj.get("version").and_then(Value::as_u64);
    if version != Some(BACKUP_VERSION as u64) {
        return Err(format!(
            "Versi schema tidak didukung (diharapkan: {BACKUP_VERSION})."
        ));
    }

    let mut data: CurationStoreData = serde_json::from_value(parsed)
        .map_err(|e| format!("Struktur data cadangan tidak sesuai schema: {e}"))?;

    // Sanitize tags, custom categories, and preferences bounds
    for curation in data.skills.values_mut() {
        curation.tags = normalize_tags(std::mem::take(&mut curation.tags));
        curation.custom_category = curation
            .custom_category
            .take()
            .map(|s| s.trim().to_string())
            .filter(|s| !s.is_empty());
    }

    let mut seen_cats = HashSet::new();
    let now = now_ms();
    data.custom_categories.retain_mut(|cat| {
        cat.id = cat.id.trim().to_string();
        cat.label = cat.label.trim().to_string();
        cat.description = cat
            .description
            .take()
            .map(|s| s.trim().to_string())
            .filter(|s| !s.is_empty());
        if cat.created_at == 0 {
            cat.created_at = now;
        }
        if cat.updated_at == 0 {
            cat.updated_at = now;
        }
        !cat.id.is_empty() && !cat.label.is_empty() && seen_cats.insert(cat.id.clone())
    });

    if data.preferences.dormant_days < 1 {
        data.preferences.dormant_days = UserPreferences::default().dormant_days;
    }

    Ok(data)
}

pub fn default_curation_file_path() -> PathBuf {
    let base = dirs::data_dir()
        .or_else(dirs::config_dir)
        .unwrap_or_else(|| PathBuf::from("."));
    base.join("agy-skill-vault").join("curation.json")
}

pub struct CurationStore {
    file_path: PathBuf,
    data: CurationStoreData,
    last_error: Option<String>,
}

impl CurationStore {
    pub fn new(file_path: PathBuf) -> Self {
        Self {
            file_path,
            data: CurationStoreData::default(),
            last_error: None,
        }
    }

    pub fn get_data(&self) -> CurationStoreData {
        self.data.clone()
    }

    pub fn get_last_error(&self) -> Option<&str> {
        self.last_error.as_deref()
    }

    pub fn load(&mut self) -> CurationStoreData {
        self.last_error = None;
        if !self.file_path.exists() {
            self.data = CurationStoreData::default();
            return self.get_data();
        }

        match fs::read(&self.file_path) {
            Ok(bytes) => {
                let raw_text = String::from_utf8_lossy(&bytes);
                match validate_and_parse_store_data(&raw_text) {
                    Ok(parsed) => self.data = parsed,
                    Err(msg) => {
                        self.last_error = Some(format!(
                            "Gagal memuat metadata lokal: {msg}. File asli dipertahankan tanpa diubah."
                        ));
                        self.data = CurationStoreData::default();
                    }
                }
            }
            Err(err) => {
                self.last_error = Some(format!(
                    "Gagal membaca metadata lokal: {err}. File asli dipertahankan tanpa diubah."
                ));
                self.data = CurationStoreData::default();
            }
        }

        self.get_data()
    }

    fn save(&mut self) -> Result<(), String> {
        atomic_write_json(&self.file_path, &self.data)?;
        self.last_error = None;
        Ok(())
    }

    pub fn update_skill_curation(
        &mut self,
        skill_id: &str,
        patch: SkillCurationPatch,
    ) -> Result<CurationStoreData, String> {
        let existing = self
            .data
            .skills
            .get(skill_id)
            .cloned()
            .unwrap_or_default();

        let next_tags = match patch.tags {
            Some(tags) => normalize_tags(tags),
            None => existing.tags,
        };

        let next_category = match patch.custom_category {
            Some(opt) => opt.map(|s| s.trim().to_string()).filter(|s| !s.is_empty()),
            None => existing.custom_category,
        };

        let updated = SkillCuration {
            pinned: patch.pinned.unwrap_or(existing.pinned),
            custom_category: next_category,
            tags: next_tags,
            note: patch.note.unwrap_or(existing.note),
            updated_at: now_ms(),
        };

        if has_meaningful_curation(&updated) {
            self.data.skills.insert(skill_id.to_string(), updated);
        } else {
            self.data.skills.remove(skill_id);
        }

        self.save()?;
        Ok(self.get_data())
    }

    pub fn record_usage(&mut self, skill_id: &str, event: &str) -> Result<CurationStoreData, String> {
        let mut updated = self
            .data
            .usage
            .get(skill_id)
            .cloned()
            .unwrap_or_default();

        updated.last_used_at = Some(now_ms());
        match event {
            "open" => updated.open_count = updated.open_count.saturating_add(1),
            "copy" => updated.copy_count = updated.copy_count.saturating_add(1),
            "explorer" => updated.explorer_open_count = updated.explorer_open_count.saturating_add(1),
            other => return Err(format!("Jenis event penggunaan tidak dikenal: {other}")),
        }

        self.data.usage.insert(skill_id.to_string(), updated);
        self.save()?;
        Ok(self.get_data())
    }

    pub fn set_dormant_hidden(
        &mut self,
        skill_id: &str,
        hidden: bool,
    ) -> Result<CurationStoreData, String> {
        let mut updated = self
            .data
            .usage
            .get(skill_id)
            .cloned()
            .unwrap_or_default();
        updated.dormant_hidden = Some(hidden);
        self.data.usage.insert(skill_id.to_string(), updated);
        self.save()?;
        Ok(self.get_data())
    }

    pub fn upsert_custom_category(
        &mut self,
        category: CustomCategoryDef,
    ) -> Result<CurationStoreData, String> {
        let id = category.id.trim().to_string();
        let label = category.label.trim().to_string();
        if id.is_empty() || label.is_empty() {
            return Err("ID dan nama kategori kustom wajib diisi.".to_string());
        }
        let description = category
            .description
            .map(|s| s.trim().to_string())
            .filter(|s| !s.is_empty());

        let now = now_ms();
        if let Some(existing) = self.data.custom_categories.iter_mut().find(|c| c.id == id) {
            existing.label = label;
            existing.description = description;
            existing.updated_at = now;
        } else {
            self.data.custom_categories.push(CustomCategoryDef {
                id,
                label,
                description,
                created_at: now,
                updated_at: now,
            });
        }

        self.save()?;
        Ok(self.get_data())
    }

    pub fn delete_custom_category(&mut self, category_id: &str) -> Result<CurationStoreData, String> {
        let target_id = category_id.trim();
        self.data.custom_categories.retain(|c| c.id != target_id);

        let now = now_ms();
        let mut empty_skill_ids = Vec::new();
        for (skill_id, curation) in self.data.skills.iter_mut() {
            if curation.custom_category.as_deref() == Some(target_id) {
                curation.custom_category = None;
                curation.updated_at = now;
                if !has_meaningful_curation(curation) {
                    empty_skill_ids.push(skill_id.clone());
                }
            }
        }
        for skill_id in empty_skill_ids {
            self.data.skills.remove(&skill_id);
        }

        for orphan in self.data.orphans.values_mut() {
            if let Some(ref mut curation) = orphan.curation {
                if curation.custom_category.as_deref() == Some(target_id) {
                    curation.custom_category = None;
                    curation.updated_at = now;
                }
            }
        }

        self.save()?;
        Ok(self.get_data())
    }

    pub fn update_preferences(
        &mut self,
        patch: UserPreferencesPatch,
    ) -> Result<CurationStoreData, String> {
        if let Some(show_mirrors) = patch.show_mirrors {
            self.data.preferences.show_mirrors = show_mirrors;
        }
        if let Some(dormant_days) = patch.dormant_days {
            if dormant_days >= 1 {
                self.data.preferences.dormant_days = dormant_days;
            }
        }
        if let Some(group_custom_suites) = patch.group_custom_suites {
            self.data.preferences.group_custom_suites = group_custom_suites;
        }
        if let Some(default_view_mode) = patch.default_view_mode {
            self.data.preferences.default_view_mode = default_view_mode;
        }

        self.save()?;
        Ok(self.get_data())
    }

    pub fn reconcile_orphans(
        &mut self,
        active_skills: &[ActiveSkillRef],
        previous_skills: &HashMap<String, (String, String)>,
    ) -> CurationStoreData {
        let active_ids: HashSet<&str> = active_skills.iter().map(|s| s.id.as_str()).collect();
        let mut dirty = false;

        // 1. Restore any orphan whose skill reappeared on disk
        for skill in active_skills {
            if let Some(orphan) = self.data.orphans.remove(&skill.id) {
                if let Some(curation) = orphan.curation {
                    if has_meaningful_curation(&curation)
                        && !self.data.skills.contains_key(&skill.id)
                    {
                        self.data.skills.insert(skill.id.clone(), curation);
                    }
                }
                if let Some(usage) = orphan.usage {
                    if has_meaningful_usage(&usage) && !self.data.usage.contains_key(&skill.id) {
                        self.data.usage.insert(skill.id.clone(), usage);
                    }
                }
                dirty = true;
            }
        }

        // 2. Move deleted skills with saved curation or usage into orphans
        let mut known_ids: HashSet<String> = self.data.skills.keys().cloned().collect();
        known_ids.extend(self.data.usage.keys().cloned());
        let now = now_ms();

        for id in known_ids {
            if active_ids.contains(id.as_str()) {
                continue;
            }
            let curation = self.data.skills.get(&id).cloned();
            let usage = self.data.usage.get(&id).cloned();
            let keep_curation = curation.as_ref().is_some_and(has_meaningful_curation);
            let keep_usage = usage.as_ref().is_some_and(has_meaningful_usage);

            if !keep_curation && !keep_usage {
                continue;
            }

            let prev_ref = previous_skills.get(&id);
            let existing_orphan = self.data.orphans.get(&id);

            let last_known_name = prev_ref
                .map(|(n, _)| n.clone())
                .or_else(|| existing_orphan.map(|o| o.last_known_name.clone()))
                .unwrap_or_else(|| id.clone());
            let last_known_path = prev_ref
                .map(|(_, p)| p.clone())
                .or_else(|| existing_orphan.map(|o| o.last_known_path.clone()))
                .unwrap_or_default();

            self.data.orphans.insert(
                id.clone(),
                OrphanEntry {
                    last_known_name,
                    last_known_path,
                    deleted_at: now,
                    curation: if keep_curation { curation } else { None },
                    usage: if keep_usage { usage } else { None },
                },
            );
            self.data.skills.remove(&id);
            self.data.usage.remove(&id);
            dirty = true;
        }

        if dirty {
            if let Err(err) = self.save() {
                self.last_error = Some(err);
            }
        }

        self.get_data()
    }

    pub fn purge_orphan(&mut self, skill_id: &str) -> Result<CurationStoreData, String> {
        if self.data.orphans.remove(skill_id).is_some() {
            self.save()?;
        }
        Ok(self.get_data())
    }

    pub fn export_backup_to_path(&self, file_path: &Path) -> BackupOperationResult {
        let payload = BackupPayload {
            version: BACKUP_VERSION,
            exported_at: now_ms(),
            skills: &self.data.skills,
            usage: &self.data.usage,
            custom_categories: &self.data.custom_categories,
            orphans: &self.data.orphans,
            preferences: &self.data.preferences,
        };

        match atomic_write_json(file_path, &payload) {
            Ok(()) => BackupOperationResult {
                ok: true,
                canceled: None,
                file_path: Some(file_path.to_string_lossy().into_owned()),
                error: None,
                imported_count: None,
            },
            Err(err) => BackupOperationResult {
                ok: false,
                canceled: None,
                file_path: None,
                error: Some(err),
                imported_count: None,
            },
        }
    }

    pub fn import_backup_from_path(&mut self, file_path: &Path) -> BackupOperationResult {
        let raw_bytes = match fs::read(file_path) {
            Ok(b) => b,
            Err(err) => {
                return BackupOperationResult {
                    ok: false,
                    canceled: None,
                    file_path: None,
                    error: Some(format!("Gagal membaca file cadangan: {err}")),
                    imported_count: None,
                };
            }
        };

        let raw_text = String::from_utf8_lossy(&raw_bytes);
        let incoming = match validate_and_parse_store_data(&raw_text) {
            Ok(d) => d,
            Err(err) => {
                return BackupOperationResult {
                    ok: false,
                    canceled: None,
                    file_path: None,
                    error: Some(err),
                    imported_count: None,
                };
            }
        };

        let mut imported_count = 0usize;

        for (id, inc) in incoming.skills {
            let should_replace = self
                .data
                .skills
                .get(&id)
                .map_or(true, |cur| inc.updated_at >= cur.updated_at);
            if should_replace {
                self.data.skills.insert(id, inc);
            }
            imported_count += 1;
        }

        for (id, inc) in incoming.usage {
            match self.data.usage.get_mut(&id) {
                None => {
                    self.data.usage.insert(id, inc);
                }
                Some(cur) => {
                    cur.open_count = cur.open_count.max(inc.open_count);
                    cur.copy_count = cur.copy_count.max(inc.copy_count);
                    cur.explorer_open_count =
                        cur.explorer_open_count.max(inc.explorer_open_count);
                    cur.last_used_at = match (cur.last_used_at, inc.last_used_at) {
                        (None, b) => b,
                        (a, None) => a,
                        (Some(a), Some(b)) => Some(a.max(b)),
                    };
                    if inc.dormant_hidden.is_some() {
                        cur.dormant_hidden = inc.dormant_hidden;
                    }
                }
            }
            imported_count += 1;
        }

        let mut cats_by_id: BTreeMap<String, CustomCategoryDef> = self
            .data
            .custom_categories
            .drain(..)
            .map(|c| (c.id.clone(), c))
            .collect();
        for inc_cat in incoming.custom_categories {
            let should_replace = cats_by_id
                .get(&inc_cat.id)
                .map_or(true, |prev| inc_cat.updated_at >= prev.updated_at);
            if should_replace {
                cats_by_id.insert(inc_cat.id.clone(), inc_cat);
            }
            imported_count += 1;
        }
        self.data.custom_categories = cats_by_id.into_values().collect();

        for (id, orphan) in incoming.orphans {
            if !self.data.skills.contains_key(&id) {
                self.data.orphans.insert(id, orphan);
                imported_count += 1;
            }
        }

        self.data.preferences = incoming.preferences;

        if let Err(err) = self.save() {
            return BackupOperationResult {
                ok: false,
                canceled: None,
                file_path: None,
                error: Some(err),
                imported_count: None,
            };
        }

        BackupOperationResult {
            ok: true,
            canceled: None,
            file_path: Some(file_path.to_string_lossy().into_owned()),
            error: None,
            imported_count: Some(imported_count),
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn temp_store_path(label: &str) -> PathBuf {
        let dir = std::env::temp_dir().join(format!(
            "agy_vault_store_test_{label}_{}_{}",
            std::process::id(),
            now_ms()
        ));
        let _ = fs::remove_dir_all(&dir);
        fs::create_dir_all(&dir).unwrap();
        dir.join("curation.json")
    }

    #[test]
    fn atomic_roundtrip_and_double_option_reset() {
        let path = temp_store_path("roundtrip");
        let mut store = CurationStore::new(path.clone());
        store.load();

        store
            .update_skill_curation(
                "skill-1",
                SkillCurationPatch {
                    pinned: Some(true),
                    custom_category: Some(Some("riset-ku".to_string())),
                    tags: Some(vec!["fav".to_string(), "fav".to_string(), "  ".to_string()]),
                    note: Some("Catatan penting".to_string()),
                },
            )
            .unwrap();

        // JSON null explicitly clears customCategory via deserialize_double_option
        let patch: SkillCurationPatch =
            serde_json::from_str(r#"{"customCategory": null}"#).unwrap();
        store.update_skill_curation("skill-1", patch).unwrap();

        let mut reloaded = CurationStore::new(path.clone());
        let data = reloaded.load();
        let entry = data.skills.get("skill-1").unwrap();
        assert!(entry.pinned);
        assert!(entry.custom_category.is_none());
        assert_eq!(entry.tags, vec!["fav".to_string()]);
        assert_eq!(entry.note, "Catatan penting");

        let _ = fs::remove_dir_all(path.parent().unwrap());
    }

    #[test]
    fn orphan_archive_and_restore_on_reappear() {
        let path = temp_store_path("orphans");
        let mut store = CurationStore::new(path.clone());
        store
            .update_skill_curation(
                "id-a",
                SkillCurationPatch {
                    pinned: Some(true),
                    ..Default::default()
                },
            )
            .unwrap();

        let mut prev = HashMap::new();
        prev.insert("id-a".to_string(), ("Skill A".to_string(), "C:\\skills\\a\\SKILL.md".to_string()));

        // Skill disappears -> archived into orphans
        let after_delete = store.reconcile_orphans(&[], &prev);
        assert!(!after_delete.skills.contains_key("id-a"));
        assert!(after_delete.orphans.contains_key("id-a"));
        assert_eq!(
            after_delete.orphans.get("id-a").unwrap().last_known_name,
            "Skill A"
        );

        // Skill reappears -> restored from orphans
        let restored = store.reconcile_orphans(
            &[ActiveSkillRef {
                id: "id-a".to_string(),
                name: "Skill A".to_string(),
                abs_path: "C:\\skills\\a\\SKILL.md".to_string(),
            }],
            &HashMap::new(),
        );
        assert!(restored.skills.contains_key("id-a"));
        assert!(!restored.orphans.contains_key("id-a"));

        let _ = fs::remove_dir_all(path.parent().unwrap());
    }

    #[test]
    fn export_and_import_backup_merges_usage() {
        let path = temp_store_path("backup");
        let backup_path = path.parent().unwrap().join("export.json");

        let mut store = CurationStore::new(path.clone());
        store.record_usage("id-b", "open").unwrap();
        store.record_usage("id-b", "open").unwrap();
        store
            .upsert_custom_category(CustomCategoryDef {
                id: "my-cat".to_string(),
                label: "Kategori Ku".to_string(),
                description: None,
                created_at: 0,
                updated_at: 0,
            })
            .unwrap();

        let exp = store.export_backup_to_path(&backup_path);
        assert!(exp.ok);

        let dest_path = path.parent().unwrap().join("dest.json");
        let mut dest = CurationStore::new(dest_path);
        dest.record_usage("id-b", "copy").unwrap();
        let imp = dest.import_backup_from_path(&backup_path);
        assert!(imp.ok);
        assert!(imp.imported_count.unwrap_or(0) >= 2);

        let merged = dest.get_data();
        assert_eq!(merged.usage.get("id-b").unwrap().open_count, 2);
        assert_eq!(merged.usage.get("id-b").unwrap().copy_count, 1);
        assert_eq!(merged.custom_categories.len(), 1);

        let _ = fs::remove_dir_all(path.parent().unwrap());
    }
}
