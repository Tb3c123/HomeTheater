# Changelog — Home Theater

## [0.1.0] — 23/12/2026
- Khởi tạo repo `HomeTheater`, thiết lập `AGENTS.md`, `DESIGN.md` (TV 10-foot UI), `docs/SPEC.md`, `docs/API-NOTES.md` (kết quả khảo sát thực tế API `phim.nguonc.com` và ràng buộc `embed`/`SAMEORIGIN`).
- Lưu bản kế hoạch trực quan tại `.ai/PLAN-home-theater.html`.
- Giai đoạn 1: khung Vite + TypeScript, token Theater Dark, client NguonC có cache LRU, parser catalog NAS, storage, hash router.
- Giai đoạn 2: UI TV — điều hướng D-pad, sidebar, hàng/thẻ phim, bàn phím ảo, Trang chủ, Duyệt & Lọc, Tìm kiếm.
- Giai đoạn 4: PWA (manifest, service worker chỉ cache vỏ app), Dockerfile + nginx; player ưu tiên HLS có sẵn của trình duyệt, nhận thêm tham số `url`.
