import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeSanitize from 'rehype-sanitize';
import {
  ArrowCounterClockwise,
  ArrowsIn,
  ArrowsOut,
  ArrowSquareOut,
  CaretDown,
  CaretRight,
  CopySimple,
  FileCode,
  FileText,
  Folder,
  FolderOpen,
  LockSimple,
  Plus,
  PushPin,
  Warning,
  X,
} from '@phosphor-icons/react';
import {
  AUTO_CATEGORIES,
  type BundleFileNode,
  type BundleTextFileResult,
  type CurationStoreData,
  type CustomCategoryDef,
  type SkillCuration,
  type SkillDetailResult,
  type SkillEntry,
} from '@shared/types';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  buildTriggerPrompt,
  cn,
  formatBytes,
  formatRelativeDays,
  formatShortDateTime,
} from '@/lib/utils';
import { getCategoryLabel, getEffectiveCategoryId } from '@/lib/recommendations';
import { isTauriRuntime, vaultApi } from '@/lib/vaultBridge';

export interface SkillReaderDrawerProps {
  skill: SkillEntry | null;
  allSkills: SkillEntry[];
  curation: CurationStoreData;
  onClose: () => void;
  onSelectSkill: (skillId: string) => void;
  onOpenPack?: (packId: string) => void;
  onTogglePin: (skillId: string) => void;
  onUpdateCuration: (
    skillId: string,
    patch: Partial<Omit<SkillCuration, 'updatedAt'>>
  ) => Promise<void> | void;
  onUpsertCustomCategory: (
    cat: Pick<CustomCategoryDef, 'id' | 'label' | 'description'>
  ) => Promise<void> | void;
  onCopyText: (text: string, label: string, skillId?: string) => void;
  onOpenInExplorer: (skillId: string) => void;
  onOpenInEditor: (skillId: string) => void;
}

function extractNodeText(node: React.ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(extractNodeText).join('');
  if (React.isValidElement<{ children?: React.ReactNode }>(node)) {
    return extractNodeText(node.props.children);
  }
  return '';
}

function slugifyCategory(label: string): string {
  return label
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 48);
}

function sourceLabel(root: SkillEntry['root']): string {
  if (root === 'custom') return 'Custom';
  if (root === 'builtin') return 'Built-in';
  return 'Plugin';
}

export function SkillReaderDrawer({
  skill,
  allSkills,
  curation,
  onClose,
  onSelectSkill,
  onOpenPack,
  onTogglePin,
  onUpdateCuration,
  onUpsertCustomCategory,
  onCopyText,
  onOpenInExplorer,
  onOpenInEditor,
}: SkillReaderDrawerProps) {
  const [expanded, setExpanded] = useState(false);
  const [activeTab, setActiveTab] = useState<'document' | 'bundle' | 'curation'>('document');
  const [viewMode, setViewMode] = useState<'rendered' | 'raw'>('rendered');
  const [showExtraMeta, setShowExtraMeta] = useState(false);

  const [detail, setDetail] = useState<SkillDetailResult | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);

  // Bundle preview state
  const [expandedDirs, setExpandedDirs] = useState<Set<string>>(new Set());
  const [selectedBundlePath, setSelectedBundlePath] = useState<string | null>(null);
  const [bundlePreview, setBundlePreview] = useState<BundleTextFileResult | null>(null);
  const [bundleLoading, setBundleLoading] = useState(false);
  const [bundleError, setBundleError] = useState<string | null>(null);

  // Curation editor state
  const [tagDraft, setTagDraft] = useState('');
  const [noteDraft, setNoteDraft] = useState('');
  const [noteStatus, setNoteStatus] = useState<'saved' | 'saving' | 'dirty'>('saved');
  const [showNewCategoryForm, setShowNewCategoryForm] = useState(false);
  const [newCategoryLabel, setNewCategoryLabel] = useState('');

  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const lastFocusedRef = useRef<HTMLElement | null>(null);
  const noteSaveTimerRef = useRef<number | null>(null);

  const skillId = skill?.id ?? null;

  // Remember opener focus & restore on close
  useEffect(() => {
    if (skillId) {
      lastFocusedRef.current = document.activeElement as HTMLElement | null;
      const timer = window.setTimeout(() => {
        closeButtonRef.current?.focus();
      }, 20);
      return () => window.clearTimeout(timer);
    } else if (lastFocusedRef.current) {
      lastFocusedRef.current.focus();
      lastFocusedRef.current = null;
    }
  }, [skillId]);

  // Reset per-skill transient UI and fetch full SKILL.md detail
  useEffect(() => {
    if (!skill) {
      setDetail(null);
      setDetailError(null);
      setDetailLoading(false);
      return;
    }

    setActiveTab('document');
    setViewMode('rendered');
    setShowExtraMeta(false);
    setSelectedBundlePath(null);
    setBundlePreview(null);
    setBundleError(null);
    setExpandedDirs(new Set());
    setTagDraft('');
    setShowNewCategoryForm(false);
    setNewCategoryLabel('');
    setNoteDraft(curation.skills[skill.id]?.note ?? '');
    setNoteStatus('saved');

    let cancelled = false;
    if (!isTauriRuntime()) {
      setDetail({
        content: skill.content ?? skill.description ?? '',
        rawMarkdown: skill.content ?? skill.description ?? '',
        bundleTree: [],
      });
      setDetailLoading(false);
      return;
    }

    const loadDetail = async () => {
      try {
        setDetailLoading(true);
        setDetailError(null);
        const loaded = await vaultApi.readSkillDetail(skill.id);
        if (!cancelled) {
          setDetail(loaded);
          // Expand top-level directories automatically for quick orientation
          const topDirs = loaded.bundleTree
            .filter((node) => node.kind === 'dir')
            .map((node) => node.relativePath);
          setExpandedDirs(new Set(topDirs));
          setDetailLoading(false);
        }
      } catch (err) {
        if (!cancelled) {
          const message =
            err instanceof Error ? err.message : 'Gagal membaca isi file SKILL.md.';
          setDetailError(message);
          setDetailLoading(false);
        }
      }
    };

    void loadDetail();

    return () => {
      cancelled = true;
    };
  }, [skill?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Clear pending note timer on unmount
  useEffect(() => {
    return () => {
      if (noteSaveTimerRef.current !== null) {
        window.clearTimeout(noteSaveTimerRef.current);
      }
    };
  }, []);

  const retryLoadDetail = async () => {
    if (!skill || !isTauriRuntime()) return;
    try {
      setDetailLoading(true);
      setDetailError(null);
      const loaded = await vaultApi.readSkillDetail(skill.id);
      setDetail(loaded);
      setDetailLoading(false);
    } catch (err) {
      setDetailError(err instanceof Error ? err.message : 'Gagal membaca ulang file SKILL.md.');
      setDetailLoading(false);
    }
  };

  const handleOpenBundleFile = async (relPath: string) => {
    if (!skill || !isTauriRuntime()) return;
    setSelectedBundlePath(relPath);
    setBundleError(null);
    setBundlePreview(null);
    setBundleLoading(true);
    try {
      const result = await vaultApi.readBundleTextFile(skill.id, relPath);
      setBundlePreview(result);
    } catch (err) {
      setBundleError(err instanceof Error ? err.message : 'Gagal membaca file bundle.');
    } finally {
      setBundleLoading(false);
    }
  };

  const toggleDir = (dirPath: string) => {
    setExpandedDirs((prev) => {
      const next = new Set(prev);
      if (next.has(dirPath)) next.delete(dirPath);
      else next.add(dirPath);
      return next;
    });
  };

  const skillCuration = skill ? curation.skills[skill.id] : undefined;
  const skillUsage = skill ? curation.usage[skill.id] : undefined;
  const isPinned = Boolean(skillCuration?.pinned);
  const currentCategoryId = skill ? getEffectiveCategoryId(skill, curation) : '';
  const currentCategoryLabel = skill
    ? getCategoryLabel(currentCategoryId, curation)
    : '';
  const hasCustomCategoryOverride = Boolean(skillCuration?.customCategory);
  const tags = skillCuration?.tags ?? [];

  const duplicatePeers = useMemo(() => {
    if (!skill || skill.duplicatePeerIds.length === 0) return [];
    const byId = new Map(allSkills.map((s) => [s.id, s]));
    return skill.duplicatePeerIds
      .map((id) => byId.get(id))
      .filter((entry): entry is SkillEntry => Boolean(entry));
  }, [skill, allSkills]);

  const handleAddTag = async (event?: React.FormEvent) => {
    event?.preventDefault();
    if (!skill) return;
    const cleaned = tagDraft.trim();
    if (!cleaned) return;
    if (tags.some((t) => t.toLowerCase() === cleaned.toLowerCase())) {
      setTagDraft('');
      return;
    }
    await onUpdateCuration(skill.id, { tags: [...tags, cleaned] });
    setTagDraft('');
  };

  const handleRemoveTag = async (tagToRemove: string) => {
    if (!skill) return;
    await onUpdateCuration(skill.id, {
      tags: tags.filter((t) => t !== tagToRemove),
    });
  };

  const handleNoteChange = (nextValue: string) => {
    setNoteDraft(nextValue);
    setNoteStatus('dirty');
    if (noteSaveTimerRef.current !== null) {
      window.clearTimeout(noteSaveTimerRef.current);
    }
    if (!skill) return;
    const targetId = skill.id;
    noteSaveTimerRef.current = window.setTimeout(async () => {
      setNoteStatus('saving');
      await onUpdateCuration(targetId, { note: nextValue });
      setNoteStatus('saved');
      noteSaveTimerRef.current = null;
    }, 450);
  };

  const handleFlushNote = async () => {
    if (!skill) return;
    if (noteSaveTimerRef.current !== null) {
      window.clearTimeout(noteSaveTimerRef.current);
      noteSaveTimerRef.current = null;
    }
    setNoteStatus('saving');
    await onUpdateCuration(skill.id, { note: noteDraft });
    setNoteStatus('saved');
  };

  const handleCreateCustomCategory = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!skill) return;
    const label = newCategoryLabel.trim();
    if (!label) return;
    const id = slugifyCategory(label) || `cat-${Date.now()}`;
    await onUpsertCustomCategory({ id, label });
    await onUpdateCuration(skill.id, { customCategory: id });
    setNewCategoryLabel('');
    setShowNewCategoryForm(false);
  };

  const markdownComponents = useMemo(
    () => ({
      pre: ({ children }: React.ComponentPropsWithoutRef<'pre'>) => {
        const rawCode = extractNodeText(children).replace(/\n$/, '');
        return (
          <div className="group relative my-3">
            <button
              type="button"
              onClick={() => onCopyText(rawCode, 'Blok kode', skill?.id)}
              aria-label="Salin blok kode"
              className="absolute right-2 top-2 z-10 inline-flex h-7 items-center gap-1 rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--bg-elevated)] px-2 text-[0.6875rem] font-medium text-[var(--text-primary)] opacity-90 transition-opacity hover:bg-[var(--bg-active)] hover:opacity-100"
            >
              <CopySimple size={12} weight="regular" aria-hidden="true" />
              Salin
            </button>
            <pre className="!my-0 !bg-[var(--bg-code)] !pr-16">{children}</pre>
          </div>
        );
      },
      table: ({ children }: React.ComponentPropsWithoutRef<'table'>) => (
        <div className="table-wrap">
          <table>{children}</table>
        </div>
      ),
    }),
    [onCopyText, skill?.id]
  );

  const renderBundleNodes = (nodes: BundleFileNode[], depth = 0): React.ReactNode =>
    nodes.map((node) => {
      const paddingLeft = 10 + depth * 14;
      if (node.kind === 'dir') {
        const isOpen = expandedDirs.has(node.relativePath);
        return (
          <div key={node.relativePath}>
            <button
              type="button"
              onClick={() => toggleDir(node.relativePath)}
              style={{ paddingLeft }}
              className="flex h-8 w-full items-center gap-1.5 rounded-[var(--radius-sm)] pr-2 text-left text-[0.8125rem] text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-primary)]"
            >
              {isOpen ? (
                <CaretDown size={12} weight="regular" aria-hidden="true" className="shrink-0" />
              ) : (
                <CaretRight size={12} weight="regular" aria-hidden="true" className="shrink-0" />
              )}
              <Folder size={14} weight="regular" aria-hidden="true" className="shrink-0 text-[var(--text-muted)]" />
              <span className="truncate font-[var(--font-mono)] text-[0.75rem]">
                {node.name}
              </span>
            </button>
            {isOpen && node.children && renderBundleNodes(node.children, depth + 1)}
          </div>
        );
      }

      const isSelected = selectedBundlePath === node.relativePath;
      return (
        <button
          key={node.relativePath}
          type="button"
          onClick={() => handleOpenBundleFile(node.relativePath)}
          style={{ paddingLeft: paddingLeft + 14 }}
          className={cn(
            'flex h-8 w-full items-center justify-between gap-2 rounded-[var(--radius-sm)] pr-2 text-left transition-colors',
            isSelected
              ? 'bg-[var(--bg-active)] text-[var(--text-primary)]'
              : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-primary)]'
          )}
        >
          <span className="flex min-w-0 items-center gap-1.5">
            <FileCode size={14} weight="regular" aria-hidden="true" className="shrink-0 text-[var(--text-muted)]" />
            <span className="truncate font-[var(--font-mono)] text-[0.75rem]">
              {node.name}
            </span>
          </span>
          <span className="shrink-0 font-[var(--font-mono)] text-[0.6875rem] tabular-nums text-[var(--text-muted)]">
            {formatBytes(node.sizeBytes)}
          </span>
        </button>
      );
    });

  return (
    <AnimatePresence>
      {skill && (
        <div
          key="skill-reader-drawer-root"
          className="fixed inset-0 z-[var(--z-drawer)] flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label={`Detail skill ${skill.name}`}
        >
          {/* Scrim */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.14 }}
            onClick={onClose}
            aria-hidden="true"
            className="fixed inset-0 bg-[var(--bg-scrim)]"
          />

          {/* Slide-over panel (native scroll, NOT Lenis) */}
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            className={cn(
              'relative z-10 flex h-full w-full flex-col border-l border-[var(--border-default)] bg-[var(--bg-elevated)] shadow-[var(--shadow-drawer)] transition-[width] duration-[var(--duration-panel)] ease-[var(--ease-calm)]',
              expanded
                ? 'md:w-[var(--drawer-width-expanded)]'
                : 'md:w-[var(--drawer-width)]'
            )}
          >
            {/* Sticky Header */}
            <header className="shrink-0 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 pb-3 pt-3.5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1 space-y-1">
                  <h2 className="break-words font-[var(--font-heading)] text-[1.25rem] font-semibold leading-[1.2] tracking-[-0.015em] text-[var(--text-primary)]">
                    {skill.name}
                  </h2>
                  {skill.nameMismatch && (
                    <div className="font-[var(--font-mono)] text-[0.75rem] text-[var(--status-warn-text)]">
                      folder: {skill.folderName}
                    </div>
                  )}
                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                    {skill.pluginName && skill.pluginId && onOpenPack ? (
                      <button
                        type="button"
                        onClick={() => {
                          onOpenPack(skill.pluginId as string);
                          onClose();
                        }}
                        className="inline-flex items-center rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--bg-inset)] px-1.5 py-0.5 font-[var(--font-mono)] text-[0.6875rem] font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-active)]"
                      >
                        {skill.pluginName}
                      </button>
                    ) : skill.pluginName ? (
                      <Badge variant="default" className="font-[var(--font-mono)] text-[0.6875rem]">
                        {skill.pluginName}
                      </Badge>
                    ) : null}

                    <Badge variant="default" className="text-[0.6875rem]">
                      {sourceLabel(skill.root)}
                    </Badge>

                    {skill.pluginVersion && (
                      <Badge variant="muted" className="font-[var(--font-mono)] text-[0.6875rem] tabular-nums">
                        v{skill.pluginVersion}
                      </Badge>
                    )}

                    {skill.isMirror && (
                      <Badge variant="info" className="text-[0.6875rem]">
                        Mirror
                      </Badge>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  <Button
                    variant={isPinned ? 'secondary' : 'outline'}
                    size="sm"
                    aria-pressed={isPinned}
                    aria-label={isPinned ? 'Lepas pin skill' : 'Pin skill'}
                    onClick={() => onTogglePin(skill.id)}
                    className={cn(
                      'h-8 px-2.5',
                      isPinned && 'border-[var(--accent-border)] text-[var(--accent-text)]'
                    )}
                  >
                    <PushPin
                      size={14}
                      weight={isPinned ? 'fill' : 'regular'}
                      aria-hidden="true"
                      className={isPinned ? 'text-[var(--accent)]' : undefined}
                    />
                    <span className="hidden sm:inline">{isPinned ? 'Dipin' : 'Pin'}</span>
                  </Button>

                  <button
                    type="button"
                    onClick={() => setExpanded((prev) => !prev)}
                    aria-label={expanded ? 'Perkecil lebar panel' : 'Perluas lebar panel'}
                    className="hidden h-8 w-8 items-center justify-center rounded-[var(--radius-md)] text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-primary)] md:inline-flex"
                  >
                    {expanded ? (
                      <ArrowsIn size={16} weight="regular" aria-hidden="true" />
                    ) : (
                      <ArrowsOut size={16} weight="regular" aria-hidden="true" />
                    )}
                  </button>

                  <button
                    ref={closeButtonRef}
                    type="button"
                    onClick={onClose}
                    aria-label="Tutup panel detail (Esc)"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-md)] text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-primary)]"
                  >
                    <X size={18} weight="regular" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {/* Quick action row */}
              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                <Button
                  variant="default"
                  size="sm"
                  onClick={() =>
                    onCopyText(buildTriggerPrompt(skill), 'Prompt pemicu', skill.id)
                  }
                >
                  <CopySimple size={14} weight="regular" aria-hidden="true" />
                  Salin Prompt Pemicu
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => onCopyText(skill.name, 'Nama skill', skill.id)}
                >
                  Salin Nama
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => onCopyText(skill.absPath, 'Path file', skill.id)}
                >
                  Salin Path
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => onOpenInExplorer(skill.id)}
                >
                  <FolderOpen size={14} weight="regular" aria-hidden="true" />
                  Explorer
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => onOpenInEditor(skill.id)}
                >
                  <ArrowSquareOut size={14} weight="regular" aria-hidden="true" />
                  Buka di Editor
                </Button>
              </div>
            </header>

            {/* Radix Tabs */}
            <Tabs
              value={activeTab}
              onValueChange={(value) =>
                setActiveTab(value as 'document' | 'bundle' | 'curation')
              }
              className="flex min-h-0 flex-1 flex-col"
            >
              <TabsList className="shrink-0 px-4">
                <TabsTrigger value="document">
                  <FileText size={14} weight="regular" aria-hidden="true" />
                  Dokumen
                </TabsTrigger>
                <TabsTrigger value="bundle">
                  <Folder size={14} weight="regular" aria-hidden="true" />
                  <span className="tabular-nums">File Bundle ({skill.bundleCount})</span>
                </TabsTrigger>
                <TabsTrigger value="curation">
                  Kurasi &amp; Catatan
                  {tags.length > 0 && (
                    <span className="rounded-[var(--radius-sm)] bg-[var(--bg-active)] px-1.5 font-[var(--font-mono)] text-[0.6875rem] tabular-nums text-[var(--text-secondary)]">
                      {tags.length}
                    </span>
                  )}
                </TabsTrigger>
              </TabsList>

              {/* TAB 1: DOKUMEN */}
              <TabsContent
                value="document"
                className="min-h-0 flex-1 overflow-y-auto px-4 py-4"
              >
                <div className="space-y-4">
                  {/* Metadata strip */}
                  <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[0.75rem]">
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
                        <span>
                          <span className="text-[var(--text-muted)]">Kategori: </span>
                          <span className="font-medium text-[var(--text-primary)]">
                            {currentCategoryLabel}
                          </span>
                        </span>
                        <span className="tabular-nums">
                          <span className="text-[var(--text-muted)]">Ukuran: </span>
                          <span className="font-[var(--font-mono)] text-[var(--text-secondary)]">
                            {formatBytes(skill.sizeBytes)}
                          </span>
                        </span>
                        <span className="tabular-nums">
                          <span className="text-[var(--text-muted)]">Baris: </span>
                          <span className="font-[var(--font-mono)] text-[var(--text-secondary)]">
                            {skill.lineCount}
                          </span>
                        </span>
                        <span className="tabular-nums">
                          <span className="text-[var(--text-muted)]">Diubah: </span>
                          <span className="text-[var(--text-secondary)]">
                            {formatShortDateTime(skill.mtimeMs)}
                          </span>
                        </span>
                      </div>
                      <Badge variant="info" className="text-[0.6875rem]">
                        <LockSimple size={11} weight="regular" aria-hidden="true" />
                        Read-only
                      </Badge>
                    </div>

                    {/* Optional extra frontmatter details */}
                    {(skill.frontmatterFields.license ||
                      skill.frontmatterFields.compatibility ||
                      skill.frontmatterFields.allowedTools ||
                      skill.frontmatterFields.whenToUse ||
                      skill.lineEnding) && (
                      <div className="mt-2 border-t border-[var(--border-subtle)] pt-2">
                        <button
                          type="button"
                          onClick={() => setShowExtraMeta((prev) => !prev)}
                          className="inline-flex items-center gap-1 text-[0.75rem] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                        >
                          {showExtraMeta ? (
                            <CaretDown size={12} weight="regular" aria-hidden="true" />
                          ) : (
                            <CaretRight size={12} weight="regular" aria-hidden="true" />
                          )}
                          Metadata frontmatter lengkap
                        </button>
                        {showExtraMeta && (
                          <dl className="mt-2 grid grid-cols-1 gap-1.5 text-[0.75rem] sm:grid-cols-2">
                            {skill.lineEnding && (
                              <div>
                                <dt className="text-[var(--text-muted)]">Line ending</dt>
                                <dd className="font-[var(--font-mono)] uppercase text-[var(--text-secondary)]">
                                  {skill.lineEnding}
                                </dd>
                              </div>
                            )}
                            {skill.frontmatterFields.license && (
                              <div>
                                <dt className="text-[var(--text-muted)]">Lisensi</dt>
                                <dd className="text-[var(--text-secondary)]">
                                  {skill.frontmatterFields.license}
                                </dd>
                              </div>
                            )}
                            {skill.frontmatterFields.compatibility && (
                              <div>
                                <dt className="text-[var(--text-muted)]">Kompatibilitas</dt>
                                <dd className="text-[var(--text-secondary)]">
                                  {skill.frontmatterFields.compatibility}
                                </dd>
                              </div>
                            )}
                            {skill.frontmatterFields.allowedTools && (
                              <div className="sm:col-span-2">
                                <dt className="text-[var(--text-muted)]">Allowed tools</dt>
                                <dd className="break-words font-[var(--font-mono)] text-[var(--text-secondary)]">
                                  {skill.frontmatterFields.allowedTools}
                                </dd>
                              </div>
                            )}
                            {skill.frontmatterFields.whenToUse && (
                              <div className="sm:col-span-2">
                                <dt className="text-[var(--text-muted)]">Kapan dipakai</dt>
                                <dd className="text-[var(--text-secondary)]">
                                  {skill.frontmatterFields.whenToUse}
                                </dd>
                              </div>
                            )}
                          </dl>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Parse warning banner */}
                  {skill.parseWarning && (
                    <div
                      role="alert"
                      className="flex items-start gap-2.5 rounded-[var(--radius-md)] border border-[var(--status-warn-border)] bg-[var(--status-warn-bg)] px-3 py-2.5 text-[0.75rem] text-[var(--status-warn-text)]"
                    >
                      <Warning size={15} weight="regular" aria-hidden="true" className="mt-0.5 shrink-0" />
                      <div>
                        <div className="font-semibold">Frontmatter perlu dicek</div>
                        <p className="mt-0.5 text-[var(--text-primary)]">{skill.parseWarning}</p>
                      </div>
                    </div>
                  )}

                  {/* Duplicate comparison callout */}
                  {skill.duplicateStatus !== 'unique' && (
                    <div
                      className={cn(
                        'rounded-[var(--radius-md)] border px-3 py-2.5 text-[0.75rem]',
                        skill.duplicateStatus === 'identical'
                          ? 'border-[var(--accent-border)] bg-[var(--accent-subtle)]'
                          : 'border-[var(--status-warn-border)] bg-[var(--status-warn-bg)]'
                      )}
                    >
                      <div className="flex flex-wrap items-center gap-2 font-semibold">
                        <Badge
                          variant={skill.duplicateStatus === 'identical' ? 'accent' : 'warn'}
                        >
                          {skill.duplicateStatus === 'identical' ? 'Identik' : 'Berbeda isi'}
                        </Badge>
                        <span className="text-[var(--text-primary)]">
                          Ditemukan {duplicatePeers.length} salinan lain dengan nama sama
                        </span>
                      </div>
                      {duplicatePeers.length > 0 && (
                        <ul className="mt-2 space-y-1">
                          {duplicatePeers.map((peer) => (
                            <li
                              key={peer.id}
                              className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-sm)] bg-[var(--bg-inset)] px-2 py-1"
                            >
                              <span className="min-w-0 break-all font-[var(--font-mono)] text-[0.6875rem] text-[var(--text-secondary)]">
                                {peer.root}:{peer.relPath}
                              </span>
                              <button
                                type="button"
                                onClick={() => onSelectSkill(peer.id)}
                                className="shrink-0 font-medium text-[var(--accent-text)] hover:underline"
                              >
                                Buka salinan
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}

                  {/* Rendered / Raw toggle */}
                  <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2">
                    <span className="text-[0.75rem] font-medium text-[var(--text-muted)]">
                      Konten SKILL.md
                    </span>
                    <div
                      role="group"
                      aria-label="Mode tampilan markdown"
                      className="inline-flex rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-0.5"
                    >
                      <button
                        type="button"
                        onClick={() => setViewMode('rendered')}
                        aria-pressed={viewMode === 'rendered'}
                        className={cn(
                          'h-6 rounded-[4px] px-2 text-[0.75rem] font-medium transition-colors',
                          viewMode === 'rendered'
                            ? 'bg-[var(--bg-active)] text-[var(--text-primary)]'
                            : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                        )}
                      >
                        Rendered
                      </button>
                      <button
                        type="button"
                        onClick={() => setViewMode('raw')}
                        aria-pressed={viewMode === 'raw'}
                        className={cn(
                          'h-6 rounded-[4px] px-2 text-[0.75rem] font-medium transition-colors',
                          viewMode === 'raw'
                            ? 'bg-[var(--bg-active)] text-[var(--text-primary)]'
                            : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                        )}
                      >
                        Raw
                      </button>
                    </div>
                  </div>

                  {/* Body */}
                  {detailLoading ? (
                    <div className="space-y-3 py-2" aria-label="Memuat konten SKILL.md">
                      <div className="h-5 w-1/2 animate-pulse rounded bg-[var(--bg-surface)]" />
                      <div className="h-3.5 w-full animate-pulse rounded bg-[var(--bg-surface)]" />
                      <div className="h-3.5 w-11/12 animate-pulse rounded bg-[var(--bg-surface)]" />
                      <div className="h-3.5 w-4/5 animate-pulse rounded bg-[var(--bg-surface)]" />
                      <div className="h-24 w-full animate-pulse rounded-[var(--radius-md)] bg-[var(--bg-code)]" />
                    </div>
                  ) : detailError ? (
                    <div
                      role="alert"
                      className="space-y-2 rounded-[var(--radius-md)] border border-[var(--status-err-border)] bg-[var(--status-err-bg)] p-3.5 text-[0.8125rem]"
                    >
                      <p className="font-semibold text-[var(--status-err-text)]">
                        Gagal membaca isi SKILL.md
                      </p>
                      <p className="text-[var(--text-primary)]">{detailError}</p>
                      <div className="flex gap-2 pt-1">
                        <Button variant="danger" size="sm" onClick={retryLoadDetail}>
                          <ArrowCounterClockwise size={14} weight="regular" aria-hidden="true" />
                          Coba Baca Ulang
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => onOpenInExplorer(skill.id)}
                        >
                          Buka di Explorer
                        </Button>
                      </div>
                    </div>
                  ) : viewMode === 'raw' ? (
                    <div className="space-y-2">
                      <div className="flex justify-end">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            onCopyText(detail?.rawMarkdown ?? '', 'Raw SKILL.md', skill.id)
                          }
                        >
                          <CopySimple size={14} weight="regular" aria-hidden="true" />
                          Salin Raw
                        </Button>
                      </div>
                      <pre className="overflow-x-auto rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-code)] p-3.5 font-[var(--font-mono)] text-[0.75rem] leading-[1.55] text-[var(--text-primary)]">
                        {detail?.rawMarkdown ?? ''}
                      </pre>
                    </div>
                  ) : (
                    <article
                      className={cn(
                        'prose-skill',
                        expanded && 'prose-skill-expanded'
                      )}
                    >
                      <ReactMarkdown
                        remarkPlugins={[remarkGfm]}
                        rehypePlugins={[rehypeSanitize]}
                        components={markdownComponents}
                      >
                        {detail?.content || skill.description || '*Tidak ada isi markdown.*'}
                      </ReactMarkdown>
                    </article>
                  )}

                  {/* Footer path */}
                  <div className="border-t border-[var(--border-subtle)] pt-3">
                    <div className="text-[0.6875rem] font-medium text-[var(--text-muted)]">
                      Path file lokal
                    </div>
                    <div className="mt-1 break-all rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-2.5 py-1.5 font-[var(--font-mono)] text-[0.75rem] text-[var(--text-secondary)]">
                      {skill.absPath}
                    </div>
                  </div>
                </div>
              </TabsContent>

              {/* TAB 2: FILE BUNDLE */}
              <TabsContent
                value="bundle"
                className="min-h-0 flex-1 overflow-y-auto px-4 py-4"
              >
                {detailLoading ? (
                  <p className="text-[0.8125rem] text-[var(--text-muted)]">
                    Memuat daftar file bundle...
                  </p>
                ) : !detail || detail.bundleTree.length === 0 ? (
                  <div className="rounded-[var(--radius-lg)] border border-dashed border-[var(--border-default)] bg-[var(--bg-inset)] p-6 text-center text-[0.8125rem] text-[var(--text-muted)]">
                    Skill ini hanya terdiri dari file SKILL.md tanpa file pendamping lain.
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-2">
                      <div className="mb-1 flex items-center justify-between px-2 py-1 text-[0.6875rem] font-medium text-[var(--text-muted)]">
                        <span>Struktur direktori (read-only, skrip tidak dijalankan)</span>
                        <span className="tabular-nums">{skill.bundleCount} item</span>
                      </div>
                      <div className="max-h-[260px] overflow-y-auto">
                        {renderBundleNodes(detail.bundleTree)}
                      </div>
                    </div>

                    {selectedBundlePath && (
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="break-all font-[var(--font-mono)] text-[0.75rem] font-medium text-[var(--text-primary)]">
                            {selectedBundlePath}
                          </span>
                          {bundlePreview && !bundlePreview.binary && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() =>
                                onCopyText(
                                  bundlePreview.content,
                                  `Isi ${selectedBundlePath}`,
                                  skill.id
                                )
                              }
                            >
                              <CopySimple size={13} weight="regular" aria-hidden="true" />
                              Salin
                            </Button>
                          )}
                        </div>

                        {bundleLoading ? (
                          <div className="h-24 animate-pulse rounded-[var(--radius-md)] bg-[var(--bg-code)]" />
                        ) : bundleError ? (
                          <div className="rounded-[var(--radius-md)] border border-[var(--status-err-border)] bg-[var(--status-err-bg)] p-3 text-[0.75rem] text-[var(--status-err-text)]">
                            {bundleError}
                          </div>
                        ) : bundlePreview?.binary ? (
                          <div className="rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--bg-inset)] p-4 text-[0.8125rem] text-[var(--text-secondary)]">
                            File biner tidak dapat dipratinjau sebagai teks. Gunakan tombol
                            Explorer untuk membuka lokasinya.
                          </div>
                        ) : (
                          <>
                            {bundlePreview?.truncated && (
                              <p className="text-[0.75rem] text-[var(--status-warn-text)]">
                                Pratinjau dipotong agar tetap responsif. Buka di Explorer untuk
                                membaca file penuh.
                              </p>
                            )}
                            <pre className="max-h-[360px] overflow-auto rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-code)] p-3 font-[var(--font-mono)] text-[0.75rem] leading-[1.55] text-[var(--text-primary)]">
                              {bundlePreview?.content ?? ''}
                            </pre>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </TabsContent>

              {/* TAB 3: KURASI & CATATAN */}
              <TabsContent
                value="curation"
                className="min-h-0 flex-1 overflow-y-auto px-4 py-4"
              >
                <div className="space-y-5">
                  {/* Category override */}
                  <section className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor="drawer-category-select"
                        className="text-[0.8125rem] font-semibold text-[var(--text-primary)]"
                      >
                        Kategori Lokal
                      </label>
                      {hasCustomCategoryOverride && (
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateCuration(skill.id, { customCategory: null })
                          }
                          className="text-[0.75rem] font-medium text-[var(--accent-text)] hover:underline"
                        >
                          Reset ke otomatis
                        </button>
                      )}
                    </div>
                    <select
                      id="drawer-category-select"
                      value={currentCategoryId}
                      onChange={(e) => {
                        const value = e.target.value;
                        void onUpdateCuration(skill.id, {
                          customCategory: value === skill.autoCategory ? null : value,
                        });
                      }}
                      className="h-9 w-full rounded-[var(--radius-md)] border border-[var(--border-control)] bg-[var(--bg-inset)] px-3 text-[0.8125rem] text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-[var(--accent-hover)]"
                    >
                      <optgroup label="Kategori Otomatis">
                        {AUTO_CATEGORIES.map((cat) => (
                          <option key={cat.id} value={cat.id}>
                            {cat.label}
                            {cat.id === skill.autoCategory ? ' (otomatis)' : ''}
                          </option>
                        ))}
                      </optgroup>
                      {curation.customCategories.length > 0 && (
                        <optgroup label="Kategori Kustom">
                          {curation.customCategories.map((cat) => (
                            <option key={cat.id} value={cat.id}>
                              {cat.label}
                            </option>
                          ))}
                        </optgroup>
                      )}
                    </select>

                    {!showNewCategoryForm ? (
                      <button
                        type="button"
                        onClick={() => setShowNewCategoryForm(true)}
                        className="inline-flex items-center gap-1 text-[0.75rem] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                      >
                        <Plus size={13} weight="regular" aria-hidden="true" />
                        Buat kategori kustom baru
                      </button>
                    ) : (
                      <form
                        onSubmit={handleCreateCustomCategory}
                        className="flex flex-wrap items-center gap-2 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-2.5"
                      >
                        <label htmlFor="new-category-input" className="sr-only">
                          Nama kategori kustom baru
                        </label>
                        <Input
                          id="new-category-input"
                          value={newCategoryLabel}
                          onChange={(e) => setNewCategoryLabel(e.target.value)}
                          placeholder="Nama kategori baru..."
                          className="h-8 flex-1"
                        />
                        <Button type="submit" variant="default" size="sm">
                          Simpan
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setShowNewCategoryForm(false);
                            setNewCategoryLabel('');
                          }}
                        >
                          Batal
                        </Button>
                      </form>
                    )}
                  </section>

                  {/* Tags */}
                  <section className="space-y-2">
                    <label
                      htmlFor="drawer-tag-input"
                      className="block text-[0.8125rem] font-semibold text-[var(--text-primary)]"
                    >
                      Tag Kustom
                    </label>
                    <form onSubmit={handleAddTag} className="flex gap-2">
                      <Input
                        id="drawer-tag-input"
                        value={tagDraft}
                        onChange={(e) => setTagDraft(e.target.value)}
                        placeholder="Tambahkan tag lalu tekan Enter..."
                        className="flex-1"
                      />
                      <Button type="submit" variant="outline" size="md">
                        <Plus size={15} weight="regular" aria-hidden="true" />
                        Tambah
                      </Button>
                    </form>
                    {tags.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {tags.map((tag) => (
                          <span
                            key={tag}
                            className="inline-flex items-center gap-1 rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--bg-inset)] px-2 py-1 text-[0.75rem] font-medium text-[var(--text-primary)]"
                          >
                            {tag}
                            <button
                              type="button"
                              aria-label={`Hapus tag ${tag}`}
                              onClick={() => handleRemoveTag(tag)}
                              className="inline-flex h-4 w-4 items-center justify-center rounded-sm text-[var(--text-muted)] hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-primary)]"
                            >
                              <X size={11} weight="regular" aria-hidden="true" />
                            </button>
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="text-[0.75rem] text-[var(--text-muted)]">
                        Belum ada tag kustom untuk skill ini.
                      </p>
                    )}
                  </section>

                  {/* Personal Note */}
                  <section className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor="drawer-note-textarea"
                        className="text-[0.8125rem] font-semibold text-[var(--text-primary)]"
                      >
                        Catatan Pribadi
                      </label>
                      <span className="text-[0.6875rem] text-[var(--text-muted)]">
                        {noteStatus === 'saving'
                          ? 'Menyimpan...'
                          : noteStatus === 'dirty'
                            ? 'Belum tersimpan'
                            : 'Tersimpan di DB lokal'}
                      </span>
                    </div>
                    <textarea
                      id="drawer-note-textarea"
                      rows={5}
                      value={noteDraft}
                      onChange={(e) => handleNoteChange(e.target.value)}
                      onBlur={() => void handleFlushNote()}
                      placeholder="Tulis pengingat penggunaan, contoh kasus, atau catatan penting..."
                      className="w-full resize-y rounded-[var(--radius-md)] border border-[var(--border-control)] bg-[var(--bg-inset)] p-3 text-[0.8125rem] leading-[1.55] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-[var(--accent-hover)]"
                    />
                    <p className="text-[0.75rem] text-[var(--text-muted)]">
                      Tersimpan di DB lokal, file SKILL.md tetap utuh.
                    </p>
                  </section>

                  {/* Local usage stats */}
                  <section className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-3.5">
                    <h3 className="text-[0.75rem] font-semibold text-[var(--text-primary)]">
                      Ringkasan Pemakaian Lokal
                    </h3>
                    <p className="mt-1 text-[0.75rem] tabular-nums text-[var(--text-secondary)]">
                      Dibuka {skillUsage?.openCount ?? 0} kali &middot; Disalin{' '}
                      {skillUsage?.copyCount ?? 0} kali &middot; Explorer/Editor{' '}
                      {skillUsage?.explorerOpenCount ?? 0} kali &middot;{' '}
                      {formatRelativeDays(skillUsage?.lastUsedAt ?? null)}
                    </p>
                  </section>
                </div>
              </TabsContent>
            </Tabs>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
