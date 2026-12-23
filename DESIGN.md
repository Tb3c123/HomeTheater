# DESIGN.md — Hệ thống thiết kế Home Theater (TV 10-foot UI)

## 1. Nguyên tắc cốt lõi
- **10-foot UI (xem từ 2.5–3m):** chữ to, độ tương phản cao, khoảng thở rộng, ít chữ mỗi thẻ.
- **Safe margin 5%:** chừa viền an toàn hai bên/trên/dưới trên TV tránh overscan.
- **Focus là vua:** phần tử đang chọn bằng D-pad phải nổi bật ngay lập tức (viền sáng `#e11d48` + phóng nhẹ `scale(1.04)`).
- **Nhẹ cho phần cứng TV:** ưu tiên màu nền phẳng, tránh `backdrop-filter: blur` diện rộng và tránh animation phức tạp.

## 2. Bảng màu (Theater Dark)
| Token | Mã màu | Dùng cho |
|---|---|---|
| `--bg` | `#0d0f14` | Nền chính phòng chiếu (giảm chói buổi tối) |
| `--surface` | `#141821` | Sidebar, thẻ phim, thanh điều khiển |
| `--surface-elev` | `#1e2433` | Phần tử đang hover/focus |
| `--line` | `#2a3142` | Viền mảnh |
| `--fg` | `#f1f5f9` | Chữ chính |
| `--dim` | `#94a3b8` | Metadata phụ (năm, chất lượng, số tập) |
| `--accent` | `#e11d48` | Nút hành động chính & viền focus D-pad |
| `--ok` | `#22c55e` | Nhãn trạng thái ổn định / đã xem |

## 3. Thang chữ (TV 1080p)
- Tiêu đề Hero: `36–44px` (`font-weight: 700`)
- Tiêu đề hàng: `20–24px` (`font-weight: 600`)
- Tên phim trên thẻ: `16–18px` (tối đa 2 dòng)
- Nhãn metadata/badge: tối thiểu `13–14px` (trên mobile tự co responsive)

## 4. Điều hướng & Trạng thái
- **Sidebar trái gọn** (icon + nhãn ngắn khi focus): Trang chủ · Phim bộ · Phim lẻ · TV Shows · Tìm kiếm · Xem sau · Cài đặt.
- **Trạng thái bắt buộc:** Skeleton nhẹ khi tải, màn hình rỗng thân thiện, thẻ fallback khi ảnh lỗi, thông báo rõ ràng khi nguồn phát không khả dụng.
