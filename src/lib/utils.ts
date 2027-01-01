import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { SkillEntry } from '@shared/types';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) {
    const kb = bytes / 1024;
    return `${kb < 10 ? kb.toFixed(1) : Math.round(kb)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatRelativeDays(timestampMs: number | null, nowMs: number = Date.now()): string {
  if (timestampMs === null || !Number.isFinite(timestampMs) || timestampMs <= 0) {
    return 'Belum pernah dibuka di aplikasi';
  }
  const diffMs = Math.max(0, nowMs - timestampMs);
  const minutes = Math.floor(diffMs / 60_000);
  if (minutes < 1) return 'Baru saja dipakai';
  if (minutes < 60) return `Terakhir dipakai ${minutes} menit lalu`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `Terakhir dipakai ${hours} jam lalu`;
  const days = Math.floor(hours / 24);
  if (days === 1) return 'Terakhir dipakai 1 hari lalu';
  return `Terakhir dipakai ${days} hari lalu`;
}

export function formatShortDateTime(timestampMs: number | null): string {
  if (timestampMs === null || !Number.isFinite(timestampMs) || timestampMs <= 0) {
    return 'Belum dipindai';
  }
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(timestampMs));
}

export function buildTriggerPrompt(
  skill: Pick<SkillEntry, 'name' | 'summary' | 'description' | 'frontmatterFields'>
): string {
  const hint = skill.frontmatterFields?.argumentHint?.trim();
  if (hint) {
    return `Gunakan skill ${skill.name} (${hint}) untuk membantu tugas ini.`;
  }
  const whenToUse = skill.frontmatterFields?.whenToUse?.trim();
  if (whenToUse) {
    const compact = whenToUse.replace(/\s+/g, ' ').slice(0, 140);
    return `Gunakan skill ${skill.name}: ${compact}`;
  }
  return `Gunakan skill ${skill.name} untuk membantu tugas ini.`;
}

export function getMonogram(label: string): string {
  const cleaned = label
    .trim()
    .replace(/[_./\\:]+/g, ' ')
    .replace(/[^a-zA-Z0-9\s-]/g, '')
    .trim();
  if (!cleaned) return 'SK';
  const parts = cleaned.split(/[\s-]+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase();
  }
  return cleaned.slice(0, 2).toUpperCase();
}
