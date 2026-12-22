# Nhân vật 3D của công cụ Phân tích cơ thể

Ra hai gói `public/assets/3d/nguoi-nam.bin.gz`, `nguoi-nu.bin.gz` (~1,7 MB mỗi gói) mà trang web tải. Chỉ cần chạy lại khi muốn đổi tóc, đồ mặc, màu da. Đổi công thức số đo thì sửa `src/scripts/body-figure.js`, không cần đụng tới đây.

## Nguồn, đều CC0 (dùng tự do, không cần ghi công)
- Người (thân, đầu, mắt), giữ nguyên hình: "Human Base Meshes" v1.4.1 của Blender Studio, tải tay ở https://www.blender.org/download/demo-files/ (mục Asset Bundles).
- Mục tiêu đổi dáng, trọng số xương: MakeHuman, https://github.com/makehumancommunity/makehuman (xem `LICENSE-MakeHuman.txt`).

## Chuẩn bị `tools/3d/.cache/` (không lên git)
- `bl/hbm/`: giải nén gói Blender ở trên, giữ nguyên tên thư mục bên trong.
- `data__...`: file của MakeHuman, tên file là đường dẫn trong repo đó, đổi `/` thành `__`. Thiếu file nào script báo tên file đó; tải ở `https://raw.githubusercontent.com/makehumancommunity/makehuman/master/makehuman/<đường dẫn>`.
- `mh/default.mhskel`, `mh/default_weights.mhw`: nằm ở `data/rigs/` của MakeHuman.
- Python 3.12 trở lên: `pip install numpy scipy trimesh embreex`; riêng `xuat.py` cần thêm `pip install bpy` (Blender chạy bằng Python).

## Chạy theo thứ tự (`cd tools/3d/dung`, rồi `python <lệnh>`)

| Bước | Lệnh | Làm gì |
|---|---|---|
| 1 | `xuat.py` | lấy lưới người và mắt từ file Blender → `.cache/bl/goc.npz` |
| 2 | `khop.py nam`, `khop.py nu` | khớp MakeHuman lên nhân vật để mượn các mục tiêu đổi dáng |
| 3 | `dung.py nam`, `dung.py nu` | thả lỏng bàn tay, tô đồ mặc, tóc, mày, môi, nướng bóng khe kẽ, ghi ra `public/assets/3d/` (~5 giây mỗi người) |

Còn đủ file trung gian trong `.cache/bl/` thì chỉ chạy lại bước 3.

| Muốn đổi | Sửa ở |
|---|---|
| Mép quần, mép áo | `cap`, `gau()` trong `dung.py`; `ao_nu()` trong `may.py` |
| Màu quần áo, màu tóc | `DO` và dòng `soi` trong `src/scripts/body-3d.js` |
| Màu da | `DA` trong `dung.py` |
| Chân tóc, độ dày tóc, lọn tóc, chỗ búi | `bang`, `day`, `lon`, `BUI` trong `dung.py` |
| Lông mày, môi, má hồng | `may`, `moi`, `ung()` trong `dung.py` |
| Khoé miệng mỉm nhiều hay ít | dòng "hơi mỉm" trong `dung.py` |
| Thân người gầy, khoanh dưới ngực và trên hông | `than()` trong `dang.py`, `GIUA` trong `src/scripts/body-shape.js` |
| Độ gập ngón tay | khối "bàn tay thả lỏng" trong `dung.py` |
| Tư thế, ánh sáng | `CHAN`, `VAI`, `TAY`, `light()` trong `src/scripts/body-3d.js` |

Đồ mặc, tóc, mày không phải lưới riêng mà tô thẳng trên da theo khoảng cách tới mép (mảng `da.vai`), nên dáng nào cũng ôm khít, không bao giờ lòi da.

Phần dùng chung: `ghep.py` (xếp lại đỉnh thân, đầu), `dang.py` (đo vòng, mục tiêu dáng), `khop_moc.py`, `vong.py`, `lib.py`.

## Sau khi dựng lại
1. `npm run kiem-tra`: 140 người đủ cỡ, vòng nào lệch số quá 0,5 cm là báo lỗi.
2. `npx astro dev --port 4330`, cửa sổ khác: `CHROME=<đường dẫn Chrome> node tools/3d/snap.mjs` chụp lại ảnh đội hình của trang `/cong-cu/`.
3. `CHROME=<đường dẫn Chrome> node tools/anh/og.mjs` tạo lại ảnh chia sẻ.
