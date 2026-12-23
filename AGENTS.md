# Home Theater — Hướng dẫn cho agent

Home Theater là ứng dụng xem phim đa nền tảng lấy **TV (10-foot UI, D-pad/remote)** làm trọng tâm, khởi tạo theo hướng **PWA chuẩn TV** siêu nhẹ, tải nhanh. Nguồn catalog chính từ `https://phim.nguonc.com/api`, kiến trúc phát phim dùng `PlayerAdapter` kép (`EmbedFrameAdapter` + `DirectHlsAdapter`).

## Quy ước
- Giao diện và thông báo viết bằng tiếng Việt.
- Mỗi tệp mã/tài liệu giữ gọn (ưu tiên `<= 150` dòng).
- **TV-first:** mọi màn hình phải điều hướng trọn vẹn bằng phím mũi tên (D-pad), `Enter`/`OK` và `Back`/`Escape`; không để focus bị kẹt hoặc mất dấu.
- **Tải nhanh & nhẹ:** ảnh WebP lazy-load, không thêm thư viện UI nặng, hạn chế hiệu ứng blur/shadow dày để mượt trên TV RAM 1–2GB.
- **Không vượt rào bảo mật:** không bypass Cloudflare, anti-bot hay DRM.
- Đọc `DESIGN.md`, `docs/SPEC.md` và `docs/API-NOTES.md` trước khi triển khai UI hoặc player.
- Không commit bí mật, token, IP hay dữ liệu cá nhân.

## Trạng thái hiện tại
- `0.1.0`: Khởi tạo repo, SPEC, DESIGN, API-NOTES và bản kế hoạch `.ai/PLAN-home-theater.html`. Chờ chốt ý tưởng chi tiết cùng PO trước khi dựng MVP code.
