# Ảnh vẽ của nhân vật trong công cụ Phân tích cơ thể

Người trên web là ảnh AI vẽ, chiếu ngược lên lưới 3D tính từ số đo. Lưới lo dáng và số đo (`src/scripts/body-shape.js`), ảnh lo phần nhìn. Đổi số đo thì lưới co giãn, ảnh co giãn theo.

Có 20 dáng mẫu: 10 nam, 10 nữ, danh sách là `MAU` trong `src/scripts/body-figure.js`. Mỗi dáng có 5 file trong `public/assets/3d/ve/`:

| File | Là gì |
|---|---|
| `<mã>.webp`, `-sau`, `-ben`, `-phai` | ảnh vẽ ở bốn góc: trước, sau lưng, ngang quay mặt sang trái, sang phải. Nửa trái là màu, nửa phải là độ trong |
| `<mã>-da.webp` | tấm da liền quanh người, ghép từ bốn ảnh trên, chỉ hiện lúc đang xoay |

Người đứng yên luôn ở một trong bốn góc đã vẽ nên thấy đúng y ảnh. Số đo nằm giữa các dáng mẫu thì web pha vài dáng gần nhất theo khối mỡ, khối nạc, tuổi (`can()` trong `src/scripts/body-3d.js`).

## Muốn đổi gì thì làm từ bước nào

| Muốn đổi | Bắt đầu từ bước |
|---|---|
| Mặt, da, tóc, kiểu đồ, độ nổi cơ của một dáng | 2 (sửa câu tả dáng trong `lenh.py`), rồi 3, 7 |
| Thêm dáng mẫu | thêm vào `MAU`, tả dáng trong `lenh.py`, rồi 1, 2, 3, 5, 7 |
| Tư thế, máy quay, bốn góc nghỉ | sửa `KHUNG` trong `src/scripts/body-view.js`, chạy lại từ bước 1 cho cả 20 dáng |
| Lưới (tay chân, kiểu tóc, cạp quần) | dựng gói theo `tools/3d/README.md`, rồi 1, 2, 3, 4, 5, 6, 7 |
| Vệt màu, chỗ nối lúc xoay | 7 (sửa `nuong.py`) |

## Các bước

Chạy ở thư mục gốc của repo. `PY` là Python có `numpy scipy opencv-python xatlas`, đang dùng `tools/3d/.cache/mhr/venv/bin/python`. File tạm nằm ở `tools/3d/ve/.cache/`, không lên git.

1. **Dựng khung**: chạy `npx astro dev --port 4330` ở cửa sổ khác, rồi `CHROME=<đường dẫn Chrome> node tools/3d/ve/khung.mjs [mã,mã…]`.
2. **Vẽ**: `bash tools/3d/ve/ve.sh nam-gay,nam-gay-sau,nam-gay-ben` (cần Codex CLI, tối đa 3 hình một lệnh, ~2 phút, chạy song song được). Vẽ hình trước rồi mới tới `-sau`, `-ben`, `-phai` vì các hình sau lấy hình trước làm mẫu cho cùng một người. **Mở từng ảnh ra xem** trước khi làm tiếp: đúng người, đúng dáng, đủ ngón, đồ kín đáo.
3. **Canh ảnh vào khung**: `$PY tools/3d/ve/khop.py [mã…]`. Lệch dưới 1,5 điểm ảnh là tốt.
4. **Trải da**: `$PY tools/3d/ve/trai.py` ra hai gói `nguoi-*.bin.gz` cho web. Chỉ chạy khi lưới đổi.
5. **Xuất lưới**: `node tools/3d/ve/luoi.mjs`.
6. **Bỏ tóc mái thừa** (chỉ khi lưới đổi): xóa `goc/toc-bo-*.json`, chạy lại 4 và 5, rồi `$PY tools/3d/ve/toc.py`, xong 4 và 5 lần nữa.
7. **Nướng da**: `$PY tools/3d/ve/nuong.py [mã…]`, ~3 giây một dáng. Bước 4 chạy lại thì phải nướng cả 20 dáng.

Xong: `npm run kiem-tra`, mở `/cong-cu/co-the/` xoay đủ bốn góc ở 390px và 1440px, rồi chụp lại ảnh đội hình và ảnh chia sẻ (`tools/3d/README.md`, mục cuối).

## Vài điều đã mất công mới biết
- Chỉ có ảnh trước và sau thì xoay ngang bị nhòe; lật ảnh bên trái làm bên phải thì sai vì thế đứng không cân. Phải vẽ đủ bốn góc.
- Bốn ảnh có hướng sáng hơi khác nhau: ghép thẳng là thấy đường nối. `nuong.py` tách màu nền (hòa rộng) và nét (lấy ở ảnh nhìn thẳng nhất).
- Ảnh trước chỉ phủ phần mặt nhìn thẳng; thái dương, má lấy ở ảnh ngang, không thì viền sáng ở mép mặt lọt vào.
- Áo và da là hai lưới, giữa có khe nhỏ: `body-3d.js` vẽ thêm một lượt mặt trong để lấp.
- Bộ ảnh gốc của lưới (`goc/`) và `khung-3d.js` là bản dựng hình 3D cũ, chỉ còn dùng để dựng khung cho AI vẽ.
