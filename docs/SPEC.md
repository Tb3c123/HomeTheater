# SPEC — Home Theater (`0.1.0`)

## 1. Mục tiêu
Xây dựng ứng dụng xem phim đa nền tảng **nhẹ, mở nhanh, đẹp và cực kỳ dễ dùng trên TV** (khoảng cách xem 2.5–3m, điều khiển remote D-pad), đồng thời dùng tốt trên Desktop và Mobile.

## 2. Quyết định kiến trúc đã chốt (23/12/2026)
- **Nền tảng ưu tiên:** PWA chuẩn TV trước (1 codebase nhẹ chạy trên trình duyệt TV, Desktop, Mobile; về sau có thể bọc WebView cho Android TV / Tizen / webOS).
- **Nguồn dữ liệu:** `https://phim.nguonc.com/api` (8 endpoint GET JSON, không cần API key, hỗ trợ WebP, TMDB/IMDb).
- **Kiến trúc phát phim (`PlayerAdapter` kép):**
  - `EmbedFrameAdapter`: dùng cho URL `embed` từ NguonC. Thanh công cụ nằm **bên ngoài** iframe (Tập trước/sau, Đổi server, Toàn màn hình, Quay lại danh sách tập; không mở trình duyệt ngoài).
  - `DirectHlsAdapter`: dùng cho nguồn `.m3u8`/`.mp4` hợp lệ (ví dụ media trên NAS/server riêng của chủ sở hữu). Hỗ trợ đầy đủ D-pad Play/Pause/Seek, lưu vị trí xem, tự chuyển tập tiếp theo (đếm ngược 5s), tự đổi server dự phòng khi lỗi và nút Skip Intro/Next Episode.

## 3. Tính năng cốt lõi MVP (dự kiến)
1. **Trang chủ TV:** Banner nổi bật + các hàng phim ngang (*Mới cập nhật, Phim bộ, Phim lẻ, TV Shows, Hoạt hình*).
2. **Duyệt & Lọc nhanh:** Theo danh mục, thể loại, quốc gia, năm phát hành, ngôn ngữ (`Vietsub`, `Thuyết minh`, `Lồng tiếng`).
3. **Tìm kiếm nhẹ:** Gợi ý nhanh, debounce, phù hợp gõ bằng bàn phím ảo trên TV.
4. **Chi tiết phim:** Poster/backdrop WebP, tóm tắt, metadata TMDB/IMDb, chọn server & tập phim.
5. **Lịch sử & Xem sau:** Lưu cục bộ (`localStorage`/IndexedDB) — không cần đăng nhập ở MVP.
6. **Chế độ điều khiển TV:** Focus ring rõ ràng, spatial navigation (Up/Down/Left/Right), phím `Back`/`Esc` đóng overlay đúng thứ tự, giữ vị trí cuộn khi quay lại.

## 4. Tiêu chí chất lượng (Non-functional)
- **Nhẹ & nhanh:** Bundle JS nhỏ, ảnh `loading="lazy"`, cache API in-memory LRU ngắn hạn để chuyển trang mượt.
- **Không lỗi vặt:** Xử lý rõ trạng thái loading, rỗng, mất mạng, lỗi ảnh fallback, lỗi server embed không tải được.
- **Khả năng mở rộng:** Dễ thay hoặc thêm adapter nguồn phim/player mới mà không sửa UI.
