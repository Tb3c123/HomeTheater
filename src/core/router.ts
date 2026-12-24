const ROUTES = ['home', 'browse', 'search', 'detail', 'watch', 'settings'] as const;
export type RouteName = (typeof ROUTES)[number];

export interface Route {
  name: RouteName;
  params: string[];
  query: URLSearchParams;
}

const decode = (s: string): string => {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
};

/** `#/watch/ten-phim/tap-1?server=0` → { name: 'watch', params, query } */
function parseHash(hash: string): Route {
  const [path = '', search = ''] = hash.replace(/^#\/?/, '').split('?');
  const [head, ...params] = path.split('/').filter(Boolean);
  const name = ROUTES.find((r) => r === head) ?? 'home';
  return { name, params: params.map(decode), query: new URLSearchParams(search) };
}

export function href(name: RouteName, params: string[] = [], query?: Record<string, string>): string {
  const path = [name, ...params.map(encodeURIComponent)].join('/');
  const search = query ? new URLSearchParams(query).toString() : '';
  return `#/${path}${search ? `?${search}` : ''}`;
}

/**
 * `render` nên trả Promise chỉ xong khi nội dung đã dựng, để khôi phục cuộn đúng chỗ.
 * Mỗi mục lịch sử mang một số thứ tự: chưa có số = trang mới, có số = Back/Forward.
 */
export function createRouter(render: (route: Route) => void | Promise<void>) {
  const scrolls = new Map<number, number>();
  let index = 0;
  let turn = 0;
  let here = '';

  async function apply(): Promise<void> {
    const saved: unknown = history.state?.idx;
    const isNew = typeof saved !== 'number';
    index = typeof saved === 'number' ? saved : index + 1;
    // `from` cho trang biết mục lịch sử ngay phía dưới là gì.
    if (isNew) history.replaceState({ idx: index, from: here }, '');
    here = location.hash;
    const current = ++turn;
    await render(parseHash(location.hash));
    if (current === turn) window.scrollTo(0, isNew ? 0 : (scrolls.get(index) ?? 0));
  }

  const onChange = () => {
    scrolls.set(index, window.scrollY);
    void apply();
  };

  return {
    start(): void {
      history.scrollRestoration = 'manual';
      if (typeof history.state?.idx !== 'number') history.replaceState({ idx: 0 }, '');
      window.addEventListener('hashchange', onChange);
      void apply();
    },
    stop: () => window.removeEventListener('hashchange', onChange),
    navigate(to: string): void {
      location.hash = to;
    },
    replace(to: string): void {
      history.replaceState(history.state, '', to);
      scrolls.delete(index);
      void apply();
    },
    /** Phím Back trên remote: lùi trong app; ở Trang chủ trả về `false` để xử lý thoát app. */
    back(): boolean {
      if (parseHash(location.hash).name === 'home') return false;
      if (index > 0) history.back();
      else {
        history.replaceState({ idx: 0 }, '', href('home'));
        void apply();
      }
      return true;
    },
  };
}
