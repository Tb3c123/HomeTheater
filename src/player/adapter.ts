export interface PlayerAdapter {
  mount(container: HTMLElement): void;
  destroy(): void;
  play?(): void;
  pause?(): void;
  seekBy?(sec: number): void;
}
