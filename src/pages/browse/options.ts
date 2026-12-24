import * as api from '../../api/nguonc-client';
import type { PaginatedFilms } from '../../api/types';

type Options = [slug: string, label: string][];

export const TABS: Options = [
  ['phim-bo', 'Phim bộ'],
  ['phim-le', 'Phim lẻ'],
  ['tv-shows', 'TV Shows'],
  ['hoat-hinh', 'Hoạt hình'],
  ['xem-sau', 'Xem sau'],
  ['lich-su', 'Lịch sử'],
  ['nas', 'Nguồn NAS'],
];

const YEAR = new Date().getFullYear();

// Chỉ gồm slug đã gọi thử thành công trên API thật.
export const FILTERS: { id: string; label: string; options: Options }[] = [
  {
    id: 'the-loai',
    label: 'Thể loại',
    options: [
      ['hanh-dong', 'Hành động'], ['hai-huoc', 'Hài'], ['tinh-cam', 'Tình cảm'],
      ['vo-thuat', 'Võ thuật'], ['tam-ly', 'Tâm lý'], ['chinh-kich', 'Chính kịch'],
      ['kinh-di', 'Kinh dị'], ['than-thoai', 'Thần thoại'], ['bi-an', 'Bí ẩn'],
      ['hinh-su', 'Hình sự'], ['phieu-luu', 'Phiêu lưu'], ['co-trang', 'Cổ trang'],
      ['vien-tuong', 'Viễn tưởng'], ['gia-dinh', 'Gia đình'],
      ['chien-tranh', 'Chiến tranh'],
    ],
  },
  {
    id: 'quoc-gia',
    label: 'Quốc gia',
    options: [
      ['viet-nam', 'Việt Nam'], ['han-quoc', 'Hàn Quốc'], ['trung-quoc', 'Trung Quốc'],
      ['nhat-ban', 'Nhật Bản'], ['thai-lan', 'Thái Lan'], ['hong-kong', 'Hồng Kông'],
      ['dai-loan', 'Đài Loan'], ['an-do', 'Ấn Độ'], ['au-my', 'Âu Mỹ'], ['anh', 'Anh'],
      ['phap', 'Pháp'],
    ],
  },
  {
    id: 'nam',
    label: 'Năm phát hành',
    options: Array.from({ length: 10 }, (_, i) => [String(YEAR - i), String(YEAR - i)]),
  },
  {
    id: 'ngon-ngu',
    label: 'Ngôn ngữ',
    options: [['vietsub', 'Vietsub'], ['thuyet-minh', 'Thuyết minh'], ['long-tieng', 'Lồng tiếng']],
  },
];

const LOADERS: Record<string, (value: string, page: number) => Promise<PaginatedFilms>> = {
  'the-loai': api.getByGenre,
  'quoc-gia': api.getByCountry,
  nam: api.getByYear,
  'ngon-ngu': api.getByLanguage,
};

export function resolveView(head: string, value: string) {
  const group = FILTERS.find((f) => f.id === head);
  const option = group?.options.find(([slug]) => slug === value);
  const loader = LOADERS[head];
  if (group && option && loader) {
    return {
      title: `${group.label}: ${option[1]}`,
      load: (page: number) => loader(value, page),
    };
  }
  const tab = TABS.find(([slug]) => slug === head) ?? TABS[0]!;
  return { title: tab[1], load: (page: number) => api.getList(tab[0], page) };
}
