export type TapZone = 'left' | 'center' | 'right';

export function classifyTapZone(x: number, width: number): TapZone {
  const ratio = width > 0 ? x / width : 0.5;
  return ratio < 0.35 ? 'left' : ratio > 0.65 ? 'right' : 'center';
}

interface GestureOptions {
  stage: HTMLElement;
  root: HTMLElement;
  onToggleHud: () => void;
  onSeek: (sec: number, side: 'left' | 'right', total: number) => void;
  onBoost: (active: boolean) => void;
  isLocked: () => boolean;
  onLockedTap: () => void;
}

export function createTouchGestures(opts: GestureOptions) {
  let hold: ReturnType<typeof setTimeout> | undefined;
  let single: ReturnType<typeof setTimeout> | undefined;
  let lastTap = 0;
  let lastZone: TapZone | undefined;
  let lastSeek = 0;
  let seekSide: 'left' | 'right' | undefined;
  let total = 0;
  let start: { id: number; x: number; y: number; zone: TapZone; moved: boolean; boost: boolean } | undefined;
  const ignored = '.watch-top,.watch-bar,.watch-center,.drawer-backdrop,.autonext,.lock-pill,button,a';

  function down(event: PointerEvent): void {
    if (event.pointerType !== 'touch' && event.pointerType !== 'pen') return;
    if (!(event.target instanceof Element) || !opts.stage.contains(event.target)) return;
    if (event.target.closest(ignored)) return;
    if (opts.isLocked()) {
      opts.onLockedTap();
      return;
    }
    const rect = opts.stage.getBoundingClientRect();
    start = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      zone: classifyTapZone(event.clientX - rect.left, rect.width),
      moved: false,
      boost: false,
    };
    hold = setTimeout(() => {
      if (!start || start.moved) return;
      start.boost = true;
      opts.onBoost(true);
    }, 350);
  }

  function move(event: PointerEvent): void {
    if (!start || event.pointerId !== start.id) return;
    if (Math.hypot(event.clientX - start.x, event.clientY - start.y) >= 14) {
      start.moved = true;
      if (hold) clearTimeout(hold);
    }
  }

  function up(event: PointerEvent): void {
    if (!start || event.pointerId !== start.id) return;
    if (hold) clearTimeout(hold);
    const tap = start;
    start = undefined;
    if (tap.boost) {
      opts.onBoost(false);
      return;
    }
    if (tap.moved || event.type === 'pointercancel') return;
    const now = Date.now();
    const side = tap.zone === 'left' || tap.zone === 'right' ? tap.zone : undefined;
    const rapidChain = !!side && side === seekSide && now - lastSeek < 650;
    const doubleTap = !!side && side === lastZone && now - lastTap < 280;
    if (side && (rapidChain || doubleTap)) {
      if (single) clearTimeout(single);
      total = rapidChain ? total + 10 : 10;
      seekSide = side;
      lastSeek = now;
      lastTap = 0;
      lastZone = undefined;
      opts.onSeek(side === 'left' ? -10 : 10, side, total);
    } else {
      lastTap = now;
      lastZone = tap.zone;
      if (single) clearTimeout(single);
      single = setTimeout(() => {
        opts.onToggleHud();
        single = undefined;
      }, 240);
    }
  }

  opts.stage.addEventListener('pointerdown', down);
  opts.stage.addEventListener('pointermove', move);
  opts.stage.addEventListener('pointerup', up);
  opts.stage.addEventListener('pointercancel', up);
  return {
    destroy(): void {
      if (hold) clearTimeout(hold);
      if (single) clearTimeout(single);
      if (start?.boost) opts.onBoost(false);
      start = undefined;
      opts.stage.removeEventListener('pointerdown', down);
      opts.stage.removeEventListener('pointermove', move);
      opts.stage.removeEventListener('pointerup', up);
      opts.stage.removeEventListener('pointercancel', up);
    },
  };
}
