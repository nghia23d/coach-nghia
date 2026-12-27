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
| Sáng tối, viền xanh, bóng chân, bục | sửa `toSang()` trong `xuat.mjs` hoặc `ghep()`, `buc()` trong `ghep.py`, chạy 4, 6 |
| Màu da cả bộ | `MOC`, `DA_A`, `DA_B`, `DA_L` trong `khop.py` (màu vải: `VAI`, `CAP`), chạy `khop.py --xuat` rồi 6 |
| Mặt, tóc, đồ, độ nổi cơ của một dáng | sửa câu tả trong `lenh.py`, chạy 3, 5, 6 |
| Một tấm vẽ hỏng (tay, mặt) | `bash ve.sh <mã> "câu dặn thêm"`, rồi 5, 6 |
| Khối cơ, bóng, chất da của cả bộ hay một dáng | sửa câu tả trong `to-lai.py`, chạy 3b, 5, 6. Khỏi vẽ lại bằng Codex |
| Cổ chân mảnh, bắp chân phồng; gấu quần xoè | `cang()`, `gau()` trong `khop.py`, chạy 5, 6. `cang()` lấy bề ngang cẳng chân theo khung nên khớp số đo |
| Tai, má đỏ gắt, mép tay chân ám cam | dòng `GIM=` trong `mau()` của `khop.py`, chạy `khop.py --xuat` rồi 6 |
| Vệt đen xanh ở nách | dòng `vien=vien*(` trong `ghep.py`, chạy 6 |
| Xoay người mà chân nhảy cao thấp, đầu to nhỏ, búi tóc cụt ở mép trên | `phong()` và `DINH` trong `khop.py`, chạy 5, 6 |
| Viền xanh sáng hơn hay dịu hơn, chân tối dần xuống sàn | dòng `c=(c+np.float32(` trong `ghep.py`, chạy 6 |
| Thêm dáng mẫu | thêm vào `MAU`, tả dáng trong `lenh.py`, chạy từ 1 tới 6 |
| Thế đứng, vai, chân | `theDung()`, `canDoi()`, `tiLe()`, `khepChan()`, `coChan()` trong `tools/3d/body-shape.js` |
| Tay, ngón, khoảng hở giữa tay với quần | `buongTay()`, `congNgon()`, `khep()` (cùng file) |
| Ngực, lưng, nách, cạp quần, người già, mỡ mềm | `tronNguc()`, `lungNguc()`, `minNach()`, `canCap()`, `giaNu()`, `lamXo()` (cùng file) |
| Quần nam rộng hay ôm | `quanRong()` và `QUAN` (cùng file), câu tả đồ trong `lenh.py` |
| Máy quay | `KHUNG` trong `tools/3d/body-view.js` |

Đụng vào `body-shape.js` hay máy quay thì làm lại từ bước 1 cho cả 20 dáng, nên thử một dáng cho ưng đã.

## Các bước
Chạy ở thư mục gốc của repo. `PY` là `tools/3d/.cache/mhr/venv/bin/python` (cần `numpy scipy opencv-python`). File tạm ở `tools/3d/ve/.cache/`, không lên git.

1. **Dựng khung**: `npx astro dev --port 4330` ở cửa sổ khác, rồi `CHROME=<đường dẫn Chrome> node tools/3d/ve/khung.mjs [mã,mã…]`. Vừa sửa code xong thì lần chạy đầu hay báo "Execution context was destroyed", chạy lại là được.
2. **Xuất lưới**: `node tools/3d/ve/luoi.mjs` (3 giây). Phải chạy trước bước 4.
3. **Vẽ**: `bash tools/3d/ve/ve.sh nam-gay,nu-gay` (Codex CLI, tối đa 3 hình một lệnh, 1–2 phút, chạy song song được). Người mẫu gốc (`GOC` trong `lenh.py`: `nam-vshape`, `nu-candoi`) vẽ trước, hình trước rồi ba góc kia; các dáng khác lấy đó làm mẫu. **Mở từng ảnh ra xem** trước khi đi tiếp: đúng người, đúng dáng, đủ năm ngón, đồ kín đáo.
3b. **Tô lại thành nhân vật 3D kiểu game** (máy vẽ chạy ở nhà, không tốn tiền, ~65 giây một ảnh): `$PY to-lai.py <mã,mã…>` làm ảnh mẫu nền xanh lá trong `.cache/r/` và in ra từng dòng việc; ghi các dòng đó vào một file `.jsonl` rồi chạy `ve-may.py` hoặc `hang-ve.sh` ở `~/bong-toon/tools/ve-anh/`, ảnh ra để ở `.cache/m/`. Xong `$PY tach.py <mã…>` tách nền, ra `.cache/s/<mã>.png`. Dáng nào có `.cache/s/` thì bước 5 lấy bản đó thay `.cache/v/`. Soát tóc nữ ở góc sau: phải búi, máy hay vẽ thành đuôi ngựa.
4. **Bảng kéo giãn, chỗ quấn thước dây, sáng tối**: `node tools/3d/ve/xuat.mjs [mã,mã…]`, 7 giây cho cả 20 dáng nếu chia năm phần chạy song song. Phải chạy trước bước 5, vì bước 5 đọc chỗ quấn thước dây.
5. **Canh vào khung**: `$PY tools/3d/ve/khop.py [mã…]`. Chỉ khớp chặt ở các vòng đo, bàn chân và đầu (`chat()`), chỗ khác giữ nét vẽ, nên lệch trung bình 2–5 điểm ảnh là bình thường. Bước này kéo dọc ảnh vài phần trăm cho chân chạm đúng sàn (`phong()`), thu đầu khi tóc sát mép trên (`DINH`) và đưa da mọi tranh về một màu (`mau()`).
6. **Tô sáng, ra ảnh web**: `cd tools/3d/ve && $PY ghep.py [mã…]`, 6 giây một dáng.

Xong: `npm run kiem-tra`, mở `/cong-cu/co-the/` xoay đủ sáu góc ở 390px và 1440px, bấm từng chỉ số xem thước dây, rồi `node tools/3d/doi-hinh.mjs` và `tools/anh/og.mjs` để làm lại ảnh đội hình, ảnh chia sẻ.

## Vài điều đã mất công mới biết
- **Đừng quay lại 3D lúc chạy.** Đã thử ba kiểu: đầu ghép (3/10), kéo giãn từng vòng (5/10: "móp"), chiếu tranh lên lưới 3D (xoay thì mặt nhòe, cổ răng cưa). Tranh phẳng sáu góc đẹp hơn hẳn, nhẹ hơn, và không có gì để móp.
- **Đừng ép tranh theo sát viền lưới.** Bản trước ép cả viền cho lệch dưới 1,5 điểm ảnh: vai tròn thành vai dẹt, khuỷu gãy góc, tay như ống, ai nhìn cũng nói "méo". Tranh AI vẽ đẹp sẵn, chỉ cần đúng ở chỗ quấn thước dây. Đổi mỗi bước này, chấm mù từ thua bản cũ (1 trên 3 người chọn) thành thắng (3 trên 3).
- **Đứng thẳng, hai bên cân nhau.** Thế đứng dồn chân, nghiêng vai nhìn thẳng thấy vẹo, chủ web chê "méo". `canDoi()` lấy trung bình hai nửa lưới.
- **Vai phải ngang.** Lưới gốc vai xuôi 27 độ, nhìn như khoác áo choàng; `tiLe()` nâng mỏm vai lên.
- **Mặt không được kéo riêng một chiều.** Lúc canh (`daunguyen()` trong `khop.py`) và trong bảng kéo giãn (`dauDeu()` trong `xuat.mjs`), đầu chỉ phóng đều, xoay và dời đi. Để tự do thì mũi nhọn ra, sọ dẹt, mặt bè 30%.
- **Đồ phải ra đồ thể thao.** Quần bó sát thì ai nhìn cũng nói là quần lót; nam mặc quần rộng có dây rút, chân đi giày trắng tất ngắn.
- **Tay thả lỏng và hở khỏi quần.** Tay áp vào đùi thì đứng như ma-nơ-canh, kéo giãn là ngón cắt vào quần.
- **Người béo, người già phải tả rõ cả mặt lẫn thân** trong `lenh.py`, không thì AI gắn mặt gầy, thân trẻ lên người béo, người già.
- **Da ngả cam, sáng gắt là ra nhựa.** `DA_A`, `DA_B` để màu be nhạt, đèn đừng chênh nhiều.
- **Khung có lỗi gì thì tranh có lỗi đó.** Tóc sau của lưới khuyết một mẩu là AI vẽ tóc khuyết y vậy; `khung.mjs` soi nửa đầu bên trái sang phải cho tròn.
- **Mỗi lần vẽ AI ra một tông da.** Không đưa về một màu (`mau()` trong `khop.py`) thì xoay người là da đổi màu.
- **Lưới kéo giãn phải cứng** (`EM` trong `xuat.mjs`): mềm quá thì khớp từng chỗ nhưng ảnh gợn, ngón tay cắt vào đùi. Số đo gõ nhầm thì bị chặn ở `doi()` trong `body-2d.js`.
- **Không cho người thở, không bóp hình lúc xoay**: nhìn thành méo. Đổi góc chỉ chuyển mờ 0,24 giây.
- **Đẹp hay phẳng là ở đèn.** Tranh AI phải sáng đều, ít bóng; khối sáng tối, viền xanh tính theo mặt lưới rồi mới tô lên. Đầu chiếu sáng như quả cầu, theo đúng mặt lưới thì mũi, má lổn nhổn.
- **Bàn tay bên kia ló ra** ở góc ngang làm bàn tay gần bị kéo to, nhìn như sáu ngón: `khop.py` bỏ nó khỏi khung và xoá ngón thừa.
- **Canh chỉ bằng cách dời là chưa đủ.** AI vẽ người thấp hơn khung 2–5%, dời cho khớp thân thì bàn chân hụt 15–40 điểm ảnh, xoay người là nhảy. Đo lại bằng mắt không thấy, phải in hàng đầu và hàng chân của cả sáu góc ra so.
- Tóc búi AI vẽ hay cao hơn khung: `khop.py` chừa thêm 40 hàng (`DU`) trên đầu ảnh, đừng cắt đi.
