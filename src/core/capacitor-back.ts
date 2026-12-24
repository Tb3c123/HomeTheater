import { App } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';

export function bindAndroidBack(): void {
  if (!Capacitor.isNativePlatform()) return;
  void App.addListener('backButton', () => {
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  });
}
