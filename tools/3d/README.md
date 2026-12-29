# Lưới 3D dùng để làm tranh nhân vật

Người trên web là tranh phẳng, xem [ve/README.md](ve/README.md); muốn đổi mặt, da, đồ, ánh sáng thì đọc file đó. File này nói cách dựng **lưới** phía sau tranh, chỉ chạy ở máy mình: dáng người, tay chân, kiểu tóc, đường may, và 46 hướng đổi dáng để vòng nào cũng đúng số đo. Ít khi phải đụng tới.

Kết quả là hai gói `nguoi-nam.bin.gz`, `nguoi-nu.bin.gz` cùng ảnh da, vân, tóc trong `tools/3d/ve/goc/`; `ve/trai.py` rút gọn chúng thành hai gói `tools/3d/nguoi-*.bin.gz` (~0,5 MB) cho `body-shape.js` đọc. Chỉ chạy lại khi muốn đổi lưới, và chạy xong phải vẽ lại theo `ve/README.md`. Đổi công thức số đo thì sửa `src/scripts/body-figure.js`, không cần đụng tới đây.

## Nguồn
- Nhân vật (mặt, tóc, tay chân, ảnh da): **Universal Base Characters [Standard]** của Quaternius, CC0, tải ở https://quaternius.itch.io/universal-base-characters (bản miễn phí).
- Các hướng đổi dáng (cao, béo, vai rộng, tay to…): **MHR** của Meta, giấy phép Apache 2.0, https://github.com/facebookresearch/MHR.
- Bề dày ngực, bụng, mông theo vòng đo; cỡ bàn tay, bàn chân: ANSUR II, https://www.openlab.psu.edu/ansur2/.

Ghi công nằm ở `public/assets/nguoi/GIAY-PHEP.txt` và trang `/ban-quyen/`. Đổi nguồn thì sửa cả hai.

## Chuẩn bị `tools/3d/.cache/` (không lên git)
- `quaternius/ubc/`: giải nén gói Quaternius, giữ nguyên tên thư mục bên trong (`Base Characters/`, `Hairstyles/`).
- `mhr/assets/`: giải nén hai file `mhr-assets-v1-common.zip`, `mhr-assets-v1-lod1.zip` ở trang Releases của MHR.
- `mhr/venv/`: Python 3.12, `pip install mhr numpy scipy torch trimesh embreex opencv-python-headless`.
- 29/12/2026 dọn ổ: máy này chỉ còn `mhr/venv/` (không có torch) và lưới người đã dựng, đủ cho mọi bước trong `ve/README.md`. Muốn chạy lại các bước 1 tới 5 bên dưới thì tải lại `mhr/assets/`, cài lại torch.

## Chạy theo thứ tự

`cd tools/3d/.cache/mhr`, rồi `venv/bin/python ../../dung/<lệnh>`:

| Bước | Lệnh | Làm gì | Khi nào chạy lại |
|---|---|---|---|
| 1 | `mohinh.py` | đưa người MHR về tư thế đứng, ra `mh15.npz` | đổi tư thế |
| 2 | `khop.py nam`, `khop.py nu` | khớp người MHR trùng lên nhân vật, ra `khop_<giới>.npz` (~20 giây) | đổi nhân vật |
| 3 | `noi.py` | lọc bản đồ nổi của nhân vật: bỏ gân, thớ, giữ khối (chủ yếu cho thân nữ); ra độ cao từng đỉnh `tex/cao-<giới>.npz` | đổi độ mịn khối thân nữ |
| 4 | `anh.py <thư mục ra>` | ảnh da, vân, mắt, tóc, nếp nhăn | đổi màu da, môi, rốn, nếp nhăn, sau bước 3 |
| 5 | `xuat.py <thư mục ra>` | gắn nhân vật lên các hướng đổi dáng, may đồ, đóng hai gói (~6 giây) | sau mọi thay đổi |

Chép kết quả bước 4 và 5 vào `tools/3d/ve/goc/`, rồi làm tiếp theo `ve/README.md`. Trong bảng dưới, `khung-3d.js` là `tools/3d/ve/khung-3d.js`: bản dựng hình cũ, giờ chỉ dùng để dựng khung cho AI vẽ.

| Muốn đổi | Sửa ở |
|---|---|
| Cạp quần, gấu quần, cổ áo, độ dày vải | `CAP`, `DOC` trong `nhanvat.py`; `KT`, `VAI`, `fa` trong `may.py`. Vải căng phẳng ở háng, giữa ngực: biến `ph` trong `may()` |
| Màu vải, màu tóc, sọc bên quần | `uVai`, `uCap`, `vS`, `DEN`, `BAC` trong `khung-3d.js` |
| Sáng tối trên da, vải: mềm hay gắt; lưng ngả nâu loang lổ | `QUANH()` (đèn chính ôm quá đường sáng tối; `vLung` cho mặt lưng ôm rộng hơn), bóng mờ sát mép vải: `dv` trong `xuat.py`, `key.shadow` trong `khung-3d.js`. `normalScale` của da phải là `(1, -1)`: để `(1, 1)` thì bóng của khối cơ nằm sai bên, ngực phẳng, bụng loang như vết bầm |
| Kiểu tóc | các lệnh `toc(...)` cuối `may()` trong `may.py`, tên lấy trong `Hairstyles/`; nữ búi cao: `motbui()`. Nam gói sẵn hai kiểu (vùng 7 tóc trẻ, 8 cũng mái đó ép thấp xuống bằng `ep()`), từ 60 tuổi hiện kiểu ép thấp: `put()` trong `khung-3d.js`. Đã thử và bỏ: râu có sẵn trong gói gốc (như dán lên), `Hair_Buzzed` (như mũ bơi) |
| Hình khối cơ | `nhanvat.py`: `tac()` (ngực, sáu múi, lưng nam), `tacchi()` (vai, tay, đùi, bắp chân cả hai giới, nữ bằng nửa). Viết bằng công thức theo cm nên luôn sạch và cân hai bên; `them()` trong `anh.py` tính lại đúng khối đó trên từng điểm ảnh, sửa xong chạy cả bước 4 và 5 |
| Độ rõ của cơ tay, chân trên ảnh vân | `anh.py`, chỗ gọi `mo.tacchi(…, nhe=.7)`: tay nam nhân 1,4, còn lại nhân 1. Nhân 2 thì dưới vai, ở gối, ống chân hiện gờ như vẽ lên da; `nhe` làm thoải mép cơ vai, không có nó sau vai hiện vệt nâu |
| Thân nam thon từ nách xuống eo | biến `xo` (cơ xô) trong `tac()`; thiếu nó dáng V bị thắt gấp dưới nách |
| Cơ nổi nhiều hay ít theo % mỡ, tuổi | `net()` trong `tools/3d/body-shape.js` |
| Vệt ghép ở chỗ nối ảnh da (cổ, vai, cổ tay); vết nhăn ở nách, mép ngực, bắp tay | `catnoi()` rồi `damvan()` trong `nhanvat.py`: vân và ảnh da tắt dần ở đường nối, vân nhạt đi ở chỗ ảnh bị kéo giãn, cân hai bên |
| Thân trơn, không nếp | `trondoc()` trong `nhanvat.py` làm trơn cả thân theo bán kính quanh trục người, khối cơ đặt lên sau |
| Đùi nam; gối, bắp chân, cổ chân, chân thẳng hay cong | `dui()`; `cangchan()`, `tacchi(…, 1)` (xương bánh chè, bắp chân ai cũng có) trong `nhanvat.py` |
| Rãnh giữa lưng, gáy ở người nhiều cơ | vòng làm mượt `s.net` thứ hai trong `__init__` của `nhanvat.py`: khối cơ gốc khoét sâu 4–5 cm, người thật 2–3 cm |
| Mông (đầy, tròn) | `comong()` trong `nhanvat.py`, người nhiều cơ đầy thêm phần trên: dòng `if nam: s.net+=` trong `__init__`; rãnh giữa trên vải ở `may()` trong `may.py`. Đừng là phẳng vải ở chân mông: mông bị khoét, vòng đo hỏng |
| Quầng mắt, mũi đỏ, râu | `suada()` trong `anh.py` |
| Da gợn, mép sáng tối lượn sóng | `khugon()` trong `nhanvat.py` bỏ gợn của lưới MHR; `normals()` trong `tools/3d/body-shape.js` tính pháp tuyến theo trọng số Max, đổi về trọng số diện tích là gợn lại |
| Độ co ngón tay | `CONG` trong `nhanvat.py` |
| Đứng thẳng, hai bên cân nhau; vai ngang, chân dài thêm 4%; cổ chân bớt thắt | `canDoi()`; `tiLe()`; `coChan()` trong `tools/3d/body-shape.js`. Hai hàm đầu chỉ chạy lúc dựng hình (`dung`), lúc kiểm số đo thì không |
| Viền vai, viền mông gãy góc | `tronvai()` trong `nhanvat.py` (làm mượt không co) |
| Xương đòn, hõm cổ | `xuong()` trong `nhanvat.py`, nét mảnh trong `anh.py` (biến `don`); lộ rõ tới đâu theo lượng mỡ: `xuong` trong `net()` ở `tools/3d/body-shape.js` |
| Hai chân rộng hay khép, gối người béo không bè thành chân chữ O, tay xa thân | `khepChan()` (gối: `chanGiua`), `khep()` trong `tools/3d/body-shape.js`: lưới tự khép theo từng dáng, dời từng lát ngang nên không đổi số đo. Tư thế gốc: `dung()` trong `mohinh.py`, chạy lại từ bước 1 |
| Chân mày | `nghieng()` trong `may.py`; màu chân mày, viền mi: `vM` trong vật liệu `HAIR` ở `khung-3d.js`. Lưới chân mày của Quaternius kèm cả viền mi mắt: viền mi phải nằm yên trên mí, dời theo mày là mặt dại đi |
| Tròng mắt | dòng `T_Eye_Brown` trong `anh.py` |
| Nếp cong úp dưới môi dưới (nhìn xa thành miệng mếu) | dòng `S*=1-…` ngay trước `them(n)` trong `van()` của `anh.py` |
| Miệng cười, hàm nữ thon, tai nhỏ và nép vào đầu; cỡ đầu nam | `cuoi()`; `phongdau()` trong `nhanvat.py` |
| Cằm, mí trên, mũi nữ; khép miệng nữ (biến `khe`, mẫu gốc hé 5 mm), hạ khóe miệng (`kho`, cong quá thì thành chu môi) | `nanmat()` trong `nhanvat.py`. Viền mi (`may.py`) đi qua cùng hàm này để luôn nằm trên mí |
| Sợi tóc | `toc()` trong `anh.py` |
| Da ửng hồng ở gối, khuỷu, vai; cẳng tay, cẳng chân rám hơn thân | biến `do`, `nang` cuối `may()` trong `may.py`; bàn tay, bàn chân, rốn: `suada()` trong `anh.py` |
| Da lốm đốm nhẹ, chỗ bóng chỗ lì; da người lớn tuổi hơi nhăn (`uGia`); bóng trên da ấm hay xám | `loang` và dòng `end` của `SKIN` trong `khung-3d.js`. Đậm hơn chút là giống bệnh ngoài da |
| Bụng dưới người béo thụt gắt vào bẹn trong quần | `pb` trong `may.py` (chỉ nữ: áp cho nam thì vòng mông lệch quá 0,5 cm) |
| Bụng nhô, mỡ tràn trên cạp quần (`tran`), ngấn dưới ngực nam béo (`ngan`), lưng còng, nét mặt theo tuổi, mặt béo | `theotuoi()`, `matbeo()` trong `nhanvat.py`; mạnh hay nhẹ: `net()` trong `tools/3d/body-shape.js` |
| Cỡ bàn tay, bàn chân; bề ngang bàn chân | `THU` và dòng "bàn chân thon lại" trong `nhanvat.py` |
| Chỗ lưới bị gập (nách, đũng, vai) | `lam()` trong `nhanvat.py` |
| Dáng gốc, tỉ lệ bề dày | `goc.json` |

Các file còn lại: `tuthe.py` (tư thế đứng của MHR), `docq.py` (đọc nhân vật Quaternius), `luoi.py` (hàm lưới, bóng khe kẽ).

Mọi thứ trên người (da, vải, tóc, mắt) đều là đỉnh của cùng một mô hình tuyến tính, nên dáng nào quần áo cũng ôm khít. Đừng kéo giãn từng vòng riêng lẻ: cách đó đúng số nhưng hình bị móp. Vòng mông, đùi (nữ thêm ngực) lấy trên chính lớp vải; trong `may.py` chỉ là phẳng dáng gốc, là phẳng cả các hướng đổi dáng thì người béo có mông nhỏ hơn số ghi.

## Sau khi dựng lại
1. `npm run kiem-tra`: 182 dáng, vòng nào lệch số quá 0,5 cm, hay quấn thước ngoài quần áo lệch quá 2 cm, là báo lỗi.
2. `$PY tools/3d/ve/trai.py`, rồi làm theo các bước trong `ve/README.md`.
3. `node tools/3d/doi-hinh.mjs` ghép lại ảnh đội hình của trang `/cong-cu/`.
4. `CHROME=<đường dẫn Chrome> node tools/anh/og.mjs` tạo lại ảnh chia sẻ.
