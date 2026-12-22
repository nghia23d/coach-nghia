# Nhân vật 3D của công cụ Phân tích cơ thể

Ra hai gói `public/assets/3d/nguoi-nam.bin.gz`, `nguoi-nu.bin.gz` (~1,3 MB mỗi gói) mà trang web tải. Chỉ cần chạy lại khi muốn đổi mặt, tóc, quần áo, giày. Đổi công thức số đo thì sửa `src/scripts/body-figure.js`, không cần đụng tới đây.

## Nguồn, đều CC0 (dùng tự do, không cần ghi công)
- Thân người và đầu hoạt hình: "Human Base Meshes" v1.4.1 của Blender Studio, tải tay ở https://www.blender.org/download/demo-files/ (mục Asset Bundles).
- Mục tiêu đổi dáng, trọng số xương: MakeHuman, https://github.com/makehumancommunity/makehuman (xem `LICENSE-MakeHuman.txt`).

## Chuẩn bị `tools/3d/.cache/` (không lên git)
- `bl/hbm/`: giải nén gói Blender ở trên, giữ nguyên tên thư mục bên trong.
- `data__...`: file của MakeHuman, tên file là đường dẫn trong repo đó, đổi `/` thành `__`. Thiếu file nào script báo tên file đó; tải ở `https://raw.githubusercontent.com/makehumancommunity/makehuman/master/makehuman/<đường dẫn>`.
- `mh/default.mhskel`, `mh/default_weights.mhw`: nằm ở `data/rigs/` của MakeHuman.
- Python 3.12 trở lên: `pip install numpy scipy trimesh embreex`; riêng `xuat.py` và `vai.py` cần thêm `pip install bpy` (Blender chạy bằng Python).

## Chạy theo thứ tự (trong `tools/3d/dung/`)

| Bước | Lệnh | Làm gì |
|---|---|---|
| 1 | `xuat.py` | lấy lưới thân, đầu, mắt từ file Blender → `.cache/bl/goc.npz` |
| 2 | `khop.py` | khớp MakeHuman lên nhân vật để mượn các mục tiêu đổi dáng |
| 3 | `may.py`, rồi `vai.py` | may áo, quần; mô phỏng nếp vải quần nam |
| 4 | `chi_giay.py` | giày, tất |
| 5 | `toc.py` | tóc, chân mày, lông mi |
| 6 | `dung.py nam`, `dung.py nu` | gộp tất cả, nướng bóng khe kẽ, ghi ra `public/assets/3d/` (~5 giây mỗi người) |

Còn đủ file trung gian trong `.cache/bl/` thì chỉ chạy lại bước vừa sửa, rồi bước 6. `ghep.py` (gắn đầu vào thân), `dang.py` (đo vòng, mục tiêu dáng), `da.py` (màu da), `khop_moc.py`, `khop_tay.py`, `vong.py`, `lib.py` là phần dùng chung.

## Sau khi dựng lại
1. `npm run kiem-tra`: 140 người đủ cỡ, vòng nào lệch số quá 0,5 cm là báo lỗi.
2. `npx astro dev --port 4330`, cửa sổ khác: `CHROME=<đường dẫn Chrome> node tools/3d/snap.mjs` chụp lại ảnh đội hình của trang `/cong-cu/`.
3. `CHROME=<đường dẫn Chrome> node tools/anh/og.mjs` tạo lại ảnh chia sẻ.
