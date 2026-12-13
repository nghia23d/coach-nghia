# Nối web với Google Sheet (miễn phí)

1. Tạo Google Sheet mới, đặt tên "Nghĩa PT - Khách hàng".
2. Menu **Tiện ích mở rộng → Apps Script**, xóa code mẫu, dán toàn bộ `Code.gs`. Muốn nhận email khi có khách: điền `NOTIFY_EMAIL`.
3. **Triển khai → Tùy chọn triển khai mới → Ứng dụng web**: Thực thi với "Tôi", Ai có quyền truy cập "Bất kỳ ai". Cấp quyền.
4. **Mã quản trị**: Cài đặt dự án (bánh răng) → Thuộc tính tập lệnh → Thêm `ADMIN_KEY` = một chuỗi bí mật từ 12 ký tự (vd tạo bằng trình quản lý mật khẩu). Không ghi mã này vào code.
5. Copy URL kết thúc bằng `/exec`, dán vào `sheetEndpoint` trong `src/config.mjs`, rồi `npm run deploy`.

Sau đó:
- Trang quản trị: vào `/admin/` trên web (không có trong menu), nhập `ADMIN_KEY`. Xem số liệu, danh sách khách, đổi trạng thái, ghi chú chăm sóc, hẹn ngày gọi lại. Mã chỉ lưu trên máy đang dùng; bấm Thoát để xóa.
- Form ở /lien-he/ và cuối trang chủ ghi vào tab đầu, có cột Trạng thái, Ghi chú chăm sóc, Hẹn liên hệ lại (sửa từ /admin/).
- Sheet cũ đã có dữ liệu: dán lại Code.gs mới, rồi Triển khai → Quản lý triển khai → sửa → Phiên bản mới.
- Mỗi lần ai đó tạo giáo án, tab "Giáo án" ghi 1 dòng (không có tên, SĐT).
- `<URL>?report=1` trả số liệu tổng hợp, dùng cho trang quản trị sau này.

## Gửi giáo án qua email
Khi `sheetEndpoint` có giá trị, công cụ giáo án thêm bước cuối "Nhận giáo án qua email" (bắt buộc email). Apps Script gửi mail bằng Gmail của bạn (MailApp, khoảng 100 mail/ngày với Gmail thường) và ghi email vào tab "Giáo án".
- Lần đầu triển khai, Google hỏi quyền "Gửi email thay bạn": bấm Cho phép. Sửa `Code.gs` xong phải **Triển khai → Quản lý triển khai → Sửa → Phiên bản mới**, không thì web vẫn gọi bản cũ.
- Link trong mail: `SITE_URL_DEFAULT` trong `Code.gs`. Đổi tên miền thì đặt thuộc tính tập lệnh `SITE_URL` (vd `https://nghiapt.vn`), không cần sửa code.
- Chống lạm dụng: mỗi email tối đa 3 lần trong 6 giờ; còn dưới 5 lượt gửi trong ngày thì ngừng; chữ từ trình duyệt bị bỏ link, tên miền, thẻ HTML; link trong mail do script tự ghép từ mã giáo án.
- Mã giáo án (`#g=...`) là các câu trả lời nối bằng `_`. Mở link là web dựng lại đúng giáo án, không lưu gì trên server. Mã để sau dấu `#` nên trình duyệt không gửi lên máy chủ (link cũ `?g=` vẫn mở được).
- Xem thử mẫu mail mà không cần Google: chạy `Code.gs` trong Node với các hàm giả (MailApp, SpreadsheetApp...) rồi mở `htmlBody`.
