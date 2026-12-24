export interface FilmItem {
  slug: string;
  name: string;
  originalName: string;
  /** Ảnh đã chọn sẵn (WebP trước, JPG dự phòng); chuỗi rỗng nếu không có. */
  thumb: string;
  poster: string;
  description: string;
  year: string;
  quality: string;
  language: string;
  currentEpisode: string;
  totalEpisodes: number;
}

export interface EpisodeItem {
  name: string;
  slug: string;
  embed: string;
  /** Luồng HLS do nguồn phim trả (KKPhim `link_m3u8`). */
  m3u8?: string;
  /** URL .m3u8/.mp4 ghi đè, ưu tiên hơn `m3u8`. */
  directUrl?: string;
}

export interface EpisodeServer {
  name: string;
  items: EpisodeItem[];
}

export interface CategoryGroup {
  name: string;
  items: string[];
}

export interface FilmDetail extends FilmItem {
  time: string;
  director: string;
  casts: string;
  categories: CategoryGroup[];
  episodes: EpisodeServer[];
  tmdbUrl: string;
  imdbUrl: string;
}

export interface PaginatedFilms {
  title: string;
  items: FilmItem[];
  page: number;
  totalPages: number;
  totalItems: number;
}

export interface NasCatalogItem {
  title: string;
  url: string;
  poster?: string;
  group?: string;
}

export interface WatchProgress {
  slug: string;
  episodeSlug: string;
  /** Giây */
  time: number;
  duration: number;
  updatedAt: number;
}

export interface AppSettings {
  baseUrl: string;
  proxyUrl: string;
  nasCatalogUrl: string;
  /** Khóa `slug/episodeSlug` → URL .m3u8/.mp4 của chủ sở hữu. */
  directUrls: Record<string, string>;
  virtualKeyboard: boolean;
  theme: 'dark' | 'light';
}
