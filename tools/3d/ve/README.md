# Tranh nhân vật của công cụ Phân tích cơ thể

Người trên web là **tranh phẳng, không phải 3D**: 20 dáng mẫu (10 nam, 10 nữ, bảng `MAU` trong `src/scripts/body-figure.js`), mỗi dáng sáu góc. Web lấy dáng gần người xem nhất rồi kéo giãn nhẹ theo bảng số, nên vòng nào cũng đúng tỉ lệ số đo. Lưới 3D chỉ chạy ở máy mình lúc làm tranh: dựng khung để AI vẽ đúng dáng, tính sáng tối, tính bảng kéo giãn.

AI vẽ bốn góc: trước, sau (`-sau`), ngang (`-ben`), chếch (`-cheo`). Hai góc quay sang phải (`-phai`, `-cheophai`) là ảnh lật của `-ben`, `-cheo`; làm được vậy vì người đứng thẳng, hai bên cân nhau.

| File | Là gì | Ra từ |
|---|---|---|
| `public/assets/nguoi/<mã>.webp`, `-sau`, `-ben`, `-phai`, `-cheo`, `-cheophai` | tranh đã tô sáng, web tải (680 × 1696, ~45 KB) | `ghep.py` |
| `public/assets/nguoi/<mã>.json` | bảng kéo giãn theo từng số đo, chỗ quấn thước dây, đủ sáu góc | `xuat.mjs` |
| `public/assets/nguoi/buc.webp` | bục tròn | `ghep.py` |
| `tools/3d/ve/tranh/` | tranh gốc đã canh, chưa tô sáng: nửa trái là màu, nửa phải là độ trong. Mất là phải vẽ lại | `khop.py` |
| `src/scripts/body-2d.js` | phần hiện tranh, kéo giãn, xoay, thước dây | |

## Muốn đổi gì thì làm từ bước nào

| Muốn đổi | Làm |
|---|---|
| Sáng tối, viền xanh, bóng chân, bục | sửa `toSang()` trong `xuat.mjs` hoặc `ghep()`, `buc()` trong `ghep.py`, chạy 5, 6 |
| Màu da cả bộ | `DA` trong `khop.py`, chạy `khop.py --xuat` rồi 6 |
| Mặt, tóc, đồ, độ nổi cơ của một dáng | sửa câu tả trong `lenh.py`, chạy 3, 4, 6 |
| Một tấm vẽ hỏng (tay, mặt) | `bash ve.sh <mã> "câu dặn thêm"`, rồi 4, 6 |
| Thêm dáng mẫu | thêm vào `MAU`, tả dáng trong `lenh.py`, chạy từ 1 tới 6 |
| Tư thế, vai, tỉ lệ chân, máy quay | `canDoi()`, `tiLe()`, `coChan()` trong `tools/3d/body-shape.js`, `KHUNG` trong `tools/3d/body-view.js`; đổi rồi làm lại từ 1 cho cả 20 dáng |

## Các bước
Chạy ở thư mục gốc của repo. `PY` là `tools/3d/.cache/mhr/venv/bin/python` (cần `numpy scipy opencv-python`). File tạm ở `tools/3d/ve/.cache/`, không lên git.

1. **Dựng khung**: `npx astro dev --port 4330` ở cửa sổ khác, rồi `CHROME=<đường dẫn Chrome> node tools/3d/ve/khung.mjs [mã,mã…]`. Vừa sửa code xong thì lần chạy đầu hay báo "Execution context was destroyed", chạy lại là được.
2. **Xuất lưới**: `node tools/3d/ve/luoi.mjs` (3 giây). Phải chạy trước bước 4.
3. **Vẽ**: `bash tools/3d/ve/ve.sh nam-gay,nu-gay` (Codex CLI, tối đa 3 hình một lệnh, 1–2 phút, chạy song song được). Người mẫu gốc (`GOC` trong `lenh.py`: `nam-vshape`, `nu-candoi`) vẽ trước, hình trước rồi ba góc kia; các dáng khác lấy đó làm mẫu. **Mở từng ảnh ra xem** trước khi đi tiếp: đúng người, đúng dáng, đủ năm ngón, đồ kín đáo.
4. **Canh vào khung**: `$PY tools/3d/ve/khop.py [mã…]`. Lệch trung bình dưới 1,5 điểm ảnh là tốt. Bước này cũng đưa da mọi tranh về một màu.
5. **Bảng kéo giãn, sáng tối**: `node tools/3d/ve/xuat.mjs [mã,mã…]`, 7 giây cho cả 20 dáng nếu chia năm phần chạy song song.
6. **Tô sáng, ra ảnh web**: `cd tools/3d/ve && $PY ghep.py [mã…]`, 6 giây một dáng.

Xong: `npm run kiem-tra`, mở `/cong-cu/co-the/` xoay đủ sáu góc ở 390px và 1440px, bấm từng chỉ số xem thước dây, rồi `node tools/3d/doi-hinh.mjs` và `tools/anh/og.mjs` để làm lại ảnh đội hình, ảnh chia sẻ.

## Vài điều đã mất công mới biết
- **Đừng quay lại 3D lúc chạy.** Đã thử ba kiểu: đầu ghép (3/10), kéo giãn từng vòng (5/10: "móp"), chiếu tranh lên lưới 3D (xoay thì mặt nhòe, cổ răng cưa). Tranh phẳng sáu góc đẹp hơn hẳn, nhẹ hơn, và không có gì để móp.
- **Đứng thẳng, hai bên cân nhau.** Thế đứng dồn chân, nghiêng vai nhìn thẳng thấy vẹo, chủ web chê "méo". `canDoi()` lấy trung bình hai nửa lưới.
- **Vai phải ngang.** Lưới gốc vai xuôi 27 độ, nhìn như khoác áo choàng; `tiLe()` nâng mỏm vai lên.
- **Mặt không được kéo riêng một chiều.** Lúc canh (`daunguyen()` trong `khop.py`) và trong bảng kéo giãn (`dauDeu()` trong `xuat.mjs`), đầu chỉ phóng đều, xoay và dời đi. Để tự do thì mũi nhọn ra, sọ dẹt, mặt bè 30%.
- **Khung có lỗi gì thì tranh có lỗi đó.** Tóc sau của lưới khuyết một mẩu là AI vẽ tóc khuyết y vậy; `khung.mjs` soi nửa đầu bên trái sang phải cho tròn.
- **Mỗi lần vẽ AI ra một tông da.** Không đưa về một màu (`tongda()` trong `khop.py`) thì xoay người là da đổi màu.
- **Lưới kéo giãn phải cứng** (`EM` trong `xuat.mjs`): mềm quá thì khớp từng chỗ nhưng ảnh gợn, ngón tay cắt vào đùi. Số đo gõ nhầm thì bị chặn ở `doi()` trong `body-2d.js`.
- **Không cho người thở, không bóp hình lúc xoay**: nhìn thành méo. Đổi góc chỉ chuyển mờ 0,24 giây.
- **Đẹp hay phẳng là ở đèn.** Tranh AI phải sáng đều, ít bóng; khối sáng tối, viền xanh tính theo mặt lưới rồi mới tô lên. Đầu chiếu sáng như quả cầu, theo đúng mặt lưới thì mũi, má lổn nhổn.
- **Bàn tay bên kia ló ra** ở góc ngang làm bàn tay gần bị kéo to, nhìn như sáu ngón: `khop.py` bỏ nó khỏi khung và xoá ngón thừa.
- Tóc búi AI vẽ hay cao hơn khung: `khop.py` chừa thêm 40 hàng (`DU`) trên đầu ảnh, đừng cắt đi.
