import type { Route } from '../core/router';
import type { SpatialNav } from '../core/spatial-nav';

export interface PageContext {
  /** Khung riêng của lần dựng này; trang cũ ghi vào khung đã gỡ nên vô hại. */
  view: HTMLElement;
  route: Route;
  nav: SpatialNav;
  /** Báo nội dung đầu tiên đã có để đặt focus sớm. */
  ready: () => void;
  reload: () => void;
  /** Đổi trang mà không thêm mục lịch sử. */
  replace: (to: string) => void;
  back: () => void;
  /** Dọn tài nguyên khi rời trang. */
  onLeave: (cleanup: () => void) => void;
}
