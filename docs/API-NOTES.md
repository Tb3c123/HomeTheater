# Ghi chú API `phim.nguonc.com` (khảo sát 23/12/2026)

Địa chỉ gốc: `https://phim.nguonc.com/api` · `GET` · `JSON` · **Không cần API key**.

## 1. Danh sách 8 endpoint
| Nhóm | Endpoint | Ghi chú |
|---|---|---|
| Danh sách | `/films/phim-moi-cap-nhat?page={page}` | ~33.929 phim, 10 mục/trang |
| Danh sách | `/films/danh-sach/{slug}?page={page}` | `tv-shows`, `phim-bo`, `phim-le`, ... |
| Chi tiết | `/film/{slug}` | Trả `movie` kèm `category`, `tmdb`, `imdb`, `episodes[]` |
| Bộ lọc | `/films/the-loai/{slug}?page={page}` | Theo slug thể loại |
| Bộ lọc | `/films/quoc-gia/{slug}?page={page}` | Theo slug quốc gia |
| Bộ lọc | `/films/nam-phat-hanh/{year}?page={page}` | Năm 4 chữ số |
| Bộ lọc | `/films/ngon-ngu/{slug}?page={page}` | `vietsub`, `thuyet-minh`, `long-tieng` |
| Tìm kiếm | `/films/search?keyword={keyword}&page={page}` | Tìm theo tên hiển thị/tên gốc |

## 2. Cấu trúc phát phim thực tế (Quan trọng)
- Trong `/film/{slug}`, mỗi phần tử `episodes[].items[]` có dạng:
  `{"name": "1", "slug": "tap-1", "embed": "https://embed15.streamc.xyz/embed.php?hash=..."}`
- **Không có link `.m3u8` / `.mp4` trực tiếp** từ API NguonC.
- Kiểm tra `HEAD` ngày 23/12/2026 tới URL `embed` trả:
  - `HTTP/2 403`
  - `server: cloudflare`
  - `x-frame-options: SAMEORIGIN`
  - `referrer-policy: same-origin`
- **Kết luận kỹ thuật:**
  - App **không** vượt Cloudflare hay anti-bot gate.
  - Vì *Same-Origin Policy*, app không thể chèn JS vào iframe chéo miền để đọc thời gian phát, điều khiển player gốc hay ẩn quảng cáo bên trong player.
  - Mọi nút hỗ trợ xem phim/chuyển tập trên TV với nguồn `embed` phải đặt ở **thanh điều khiển ngoại vi** (bên ngoài iframe), kèm nút mở player ngoài khi embed từ chối nhúng.
  - Để đạt trải nghiệm TV mượt 100% (D-pad Play/Pause/Seek, nhớ vị trí, Skip Intro/Next), sử dụng `DirectHlsAdapter` với nguồn HLS/MP4 hợp lệ.

## 3. Hình ảnh & Metadata
- Có sẵn `thumb_url_webp` và `poster_url_webp` (ưu tiên dùng WebP để tải nhanh trên TV, fallback sang `thumb_url`/`poster_url`).
- Có sẵn đối tượng `tmdb` (`id`, `type`, `season`, `url`) và `imdb` (`id`, `url`).

## 4. Cấu trúc phản hồi (gọi thật 23/12/2026)
- Danh sách: `{status, paginate{current_page,total_page,total_items,items_per_page}, cat?, items[]}`; tìm kiếm không có `cat`.
- Chi tiết: `{status, movie}`; tập nằm ở `movie.episodes[]` = `{server_name, items[]}`.
- `movie.category` là object đánh số: `{"1": {group{name}, list[{name}]}}` (không phải mảng, không có slug).
- API trả `access-control-allow-origin: *`, gọi trực tiếp từ trình duyệt được.
