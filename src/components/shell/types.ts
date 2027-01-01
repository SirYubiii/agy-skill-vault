export type ActiveRoute =
  | { kind: 'home' }
  | { kind: 'catalog' }
  | { kind: 'all-skills' }
  | { kind: 'pinned' }
  | { kind: 'category'; categoryId: string }
  | { kind: 'pack'; packId: string };

export type ToastTone = 'info' | 'success' | 'warn' | 'error';

export interface ToastItem {
  id: string;
  message: string;
  tone: ToastTone;
}
