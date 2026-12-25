import { App } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';

export function bindAndroidBack(): void {
  if (!Capacitor.isNativePlatform()) return;
  void App.addListener('backButton', () => {
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  });
}

export function exitApp(): void {
  if (Capacitor.isNativePlatform()) void App.exitApp();
}

export interface ExitGuardOptions {
  onWarn: (show: boolean) => void;
  onExit: () => void;
  windowMs?: number;
  now?: () => number;
}

/** Bấm Back lần 1 ở Trang chủ hiện nhắc nhở; bấm lần 2 trong `windowMs` sẽ thoát app. */
export function createExitGuard(opts: ExitGuardOptions) {
  const windowMs = opts.windowMs ?? 2500;
  const now = opts.now ?? Date.now;
  let lastPress: number | null = null;
  let timer = 0;

  const reset = () => {
    lastPress = null;
    if (timer) {
      globalThis.clearTimeout(timer);
      timer = 0;
    }
    opts.onWarn(false);
  };

  return {
    press(): void {
      const t = now();
      if (lastPress !== null && t - lastPress <= windowMs) {
        reset();
        opts.onExit();
        return;
      }
      lastPress = t;
      opts.onWarn(true);
      if (timer) globalThis.clearTimeout(timer);
      timer = globalThis.setTimeout(reset, windowMs) as unknown as number;
    },
    reset,
  };
}
