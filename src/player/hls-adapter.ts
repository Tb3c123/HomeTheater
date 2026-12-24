import type Hls from 'hls.js';
import { getProgress, saveProgress } from '../core/storage';
import { h } from '../ui/dom';
import type { PlayerAdapter } from './adapter';

const SAVE_MS = 5000;
/** Còn ít hơn số giây này coi như đã xem xong: lần sau phát lại từ đầu. */
const TAIL_SEC = 15;

export interface HlsOptions {
  url: string;
  slug: string;
  episodeSlug: string;
  onState: (playing: boolean) => void;
  onEnded: () => void;
  onError: (message: string) => void;
}

export class DirectHlsAdapter implements PlayerAdapter {
  private video = h('video', { class: 'player-video', playsinline: '' });
  private hls: Hls | null = null;
  private restored = false;
  private dead = false;
  private savedAt = 0;

  constructor(private opts: HlsOptions) {}

  mount(container: HTMLElement): void {
    const v = this.video;
    v.addEventListener('loadedmetadata', () => this.restore());
    v.addEventListener('timeupdate', () => {
      if (Date.now() - this.savedAt >= SAVE_MS) this.save();
    });
    v.addEventListener('play', () => this.opts.onState(true));
    v.addEventListener('pause', () => {
      this.save();
      this.opts.onState(false);
    });
    v.addEventListener('ended', () => {
      this.save();
      this.opts.onEnded();
    });
    v.addEventListener('error', () => this.fail());
    v.addEventListener('click', () => (v.paused ? this.play() : this.pause()));
    window.addEventListener('pagehide', this.save);
    container.append(v);
    void this.load();
  }

  /** Ưu tiên HLS/MP4 có sẵn của trình duyệt; chỉ tải hls.js khi trình duyệt không đọc được m3u8. */
  private async load(): Promise<void> {
    const { url } = this.opts;
    const isHls = new URL(url).pathname.toLowerCase().endsWith('.m3u8');
    if (isHls && !this.video.canPlayType('application/vnd.apple.mpegurl')) {
      try {
        const { default: HlsLib } = await import('hls.js');
        if (this.dead) return;
        if (!HlsLib.isSupported()) return this.fail();
        this.hls = new HlsLib();
        this.hls.on(HlsLib.Events.ERROR, (_, data) => {
          if (data.fatal) this.fail();
        });
        this.hls.loadSource(url);
        this.hls.attachMedia(this.video);
      } catch {
        return this.fail();
      }
    } else this.video.src = url;
    this.play();
  }

  private fail(): void {
    if (this.dead) return;
    this.opts.onError('Không phát được nguồn này. Kiểm tra địa chỉ, mạng, CORS hoặc đổi server.');
  }

  private restore(): void {
    const saved = getProgress(this.opts.slug, this.opts.episodeSlug);
    const end = this.video.duration - TAIL_SEC;
    if (saved && saved.time > 5 && !(saved.time >= end)) this.video.currentTime = saved.time;
    this.restored = true;
  }

  /** Chỉ lưu sau khi đã khôi phục, để không ghi đè vị trí cũ bằng 0. */
  private save = (): void => {
    const { currentTime: time, duration } = this.video;
    if (!this.restored || !(time > 0)) return;
    this.savedAt = Date.now();
    const { slug, episodeSlug } = this.opts;
    saveProgress({ slug, episodeSlug, time, duration: Number.isFinite(duration) ? duration : 0 });
  };

  play(): void {
    // Trình duyệt có thể chặn tự phát: người xem nhấn nút Phát.
    this.video.play()?.catch(() => this.opts.onState(false));
  }

  pause(): void {
    this.video.pause();
  }

  seekBy(sec: number): void {
    const { currentTime, duration } = this.video;
    const max = Number.isFinite(duration) ? duration : Infinity;
    this.video.currentTime = Math.min(max, Math.max(0, currentTime + sec));
  }

  get paused(): boolean {
    return this.video.paused;
  }

  destroy(): void {
    if (this.dead) return;
    this.save();
    this.dead = true;
    window.removeEventListener('pagehide', this.save);
    this.hls?.destroy();
    this.video.pause();
    this.video.removeAttribute('src');
    this.video.load();
    this.video.remove();
  }
}
