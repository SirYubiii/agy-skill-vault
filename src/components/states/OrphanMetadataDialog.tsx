import { Trash } from '@phosphor-icons/react';
import type { OrphanEntry } from '@shared/types';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { formatShortDateTime } from '@/lib/utils';

export interface OrphanMetadataDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  orphans: Record<string, OrphanEntry>;
  onPurgeOrphan: (skillId: string) => void;
}

export function OrphanMetadataDialog({
  open,
  onOpenChange,
  orphans,
  onPurgeOrphan,
}: OrphanMetadataDialogProps) {
  const entries = Object.entries(orphans).sort(
    (a, b) => b[1].deletedAt - a[1].deletedAt
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[80vh] overflow-hidden p-0">
        <DialogHeader>
          <DialogTitle>Metadata Yatim ({entries.length})</DialogTitle>
          <DialogDescription>
            Catatan, tag, atau pin lokal milik skill yang filenya sudah dihapus atau dipindahkan
            dari disk. Menghapus entri di sini hanya membersihkan DB lokal aplikasi.
          </DialogDescription>
        </DialogHeader>

        <div className="max-h-[58vh] overflow-y-auto p-4">
          {entries.length === 0 ? (
            <div className="rounded-[var(--radius-md)] border border-dashed border-[var(--border-default)] bg-[var(--bg-inset)] p-6 text-center text-[0.8125rem] text-[var(--text-muted)]">
              Tidak ada metadata yatim tersimpan saat ini.
            </div>
          ) : (
            <ul className="space-y-2.5">
              {entries.map(([skillId, orphan]) => {
                const tags = orphan.curation?.tags ?? [];
                const notePreview = orphan.curation?.note?.trim();
                const isPinned = Boolean(orphan.curation?.pinned);

                return (
                  <li
                    key={skillId}
                    className="flex flex-col gap-2.5 rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 sm:flex-row sm:items-start sm:justify-between"
                  >
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-[0.875rem] text-[var(--text-primary)]">
                          {orphan.lastKnownName}
                        </span>
                        {isPinned && <Badge variant="accent">Dipin</Badge>}
                        {tags.length > 0 && (
                          <Badge variant="default">{tags.length} tag</Badge>
                        )}
                      </div>
                      <div className="break-all font-[var(--font-mono)] text-[0.75rem] text-[var(--text-muted)]">
                        {orphan.lastKnownPath}
                      </div>
                      <div className="text-[0.75rem] text-[var(--text-secondary)]">
                        Terdeteksi hilang: {formatShortDateTime(orphan.deletedAt)}
                      </div>
                      {notePreview && (
                        <p className="line-clamp-2 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-2.5 py-1.5 text-[0.75rem] text-[var(--text-secondary)]">
                          {notePreview}
                        </p>
                      )}
                    </div>

                    <Button
                      variant="danger"
                      size="sm"
                      className="shrink-0 self-start"
                      onClick={() => onPurgeOrphan(skillId)}
                    >
                      <Trash size={14} weight="regular" aria-hidden="true" />
                      Hapus Permanen
                    </Button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
