# Cài đặt Home Theater trên iPhone / iPad bằng AltStore

App native iOS (`com.hometheater.app`) gọi trực tiếp nguồn phim `phimapi.com`, **tắt NAS vẫn xem bình thường**.

## 1. Cài AltStore lần đầu (làm 1 lần trên Mac)
1. Tải và mở **AltServer** trên macOS (`https://altstore.io`).
2. Cắm cáp iPhone/iPad vào Mac (nên bật *Show this iPhone when on Wi-Fi* trong Finder).
3. Bấm icon AltServer trên thanh menu Mac → **Install AltStore → chọn iPhone/iPad** → nhập Apple ID (có thể dùng Apple ID phụ miễn phí).
4. Trên iPhone/iPad:
   - Bật **Developer Mode**: *Cài đặt → Quyền riêng tư & Bảo mật → Chế độ nhà phát triển*.
   - **Tin cậy chứng chỉ**: *Cài đặt → Cài đặt chung → Quản lý VPN & Thiết bị*.

## 2. Cài Home Theater & tự động báo cập nhật (1 chạm)
- **Cách khuyên dùng (tự báo `UPDATE`):** Mở AltStore → tab **Sources** → bấm **`+`** và dán:
  `https://github.com/Tb3c123/HomeTheater/releases/download/ios-latest/altstore-source.json`
  Sau đó bấm cài **Home Theater** ngay trong AltStore.
- **Cách thủ công:** Tải `HomeTheater.ipa` từ GitHub Release `ios-latest` → mở AltStore → **My Apps → `+`** → chọn file `.ipa`.

## 3. Gia hạn hàng tuần
- Giữ AltServer chạy ngầm trên Mac cùng mạng Wi-Fi — AltStore sẽ tự gia hạn chứng chỉ 7 ngày (hoặc bấm **Refresh All**).
- Muốn cài & gia hạn không cần bật Mac, có thể dùng **SideStore** với cùng file `HomeTheater.ipa`.
