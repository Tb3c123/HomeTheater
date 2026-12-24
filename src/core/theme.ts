import type { AppSettings } from '../api/types';

export function applyTheme(theme: AppSettings['theme']): void {
  if (typeof document === 'undefined') return;
  if (theme === 'light') document.documentElement.dataset.theme = 'light';
  else delete document.documentElement.dataset.theme;
}
