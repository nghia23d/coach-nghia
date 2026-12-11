# Nối web với Google Sheet (miễn phí)

1. Tạo Google Sheet mới, đặt tên "Coach Nghĩa - Khách hàng".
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
