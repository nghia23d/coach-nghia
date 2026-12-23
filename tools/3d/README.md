# Nhân vật 3D của công cụ Phân tích cơ thể

Ra các file trong `public/assets/3d/` mà trang web tải: `nguoi-nam.bin.gz`, `nguoi-nu.bin.gz` (~0,5 MB mỗi gói) và ảnh da, vân, tóc, mắt, nếp nhăn (`*.webp`). Chỉ chạy lại khi muốn đổi nhân vật, tóc, đồ mặc, màu da. Đổi công thức số đo thì sửa `src/scripts/body-figure.js`; đổi ánh sáng, chất vải thì sửa `src/scripts/body-3d.js`; cả hai không cần đụng tới đây.

## Nguồn
- Nhân vật (mặt, tóc, tay chân, ảnh da): **Universal Base Characters [Standard]** của Quaternius, CC0, tải ở https://quaternius.itch.io/universal-base-characters (bản miễn phí).
- Các hướng đổi dáng (cao, béo, vai rộng, tay to…): **MHR** của Meta, giấy phép Apache 2.0, https://github.com/facebookresearch/MHR.
- Bề dày ngực, bụng, mông theo vòng đo; cỡ bàn tay, bàn chân: ANSUR II, https://www.openlab.psu.edu/ansur2/.

Ghi công nằm ở `public/assets/3d/GIAY-PHEP.txt` và trang `/ban-quyen/`. Đổi nguồn thì sửa cả hai.

## Chuẩn bị `tools/3d/.cache/` (không lên git)
- `quaternius/ubc/`: giải nén gói Quaternius, giữ nguyên tên thư mục bên trong (`Base Characters/`, `Hairstyles/`).
- `mhr/assets/`: giải nén hai file `mhr-assets-v1-common.zip`, `mhr-assets-v1-lod1.zip` ở trang Releases của MHR.
- `mhr/venv/`: Python 3.12, `pip install mhr numpy scipy torch trimesh embreex opencv-python-headless`.

## Chạy theo thứ tự

`cd tools/3d/.cache/mhr`, rồi `venv/bin/python ../../dung/<lệnh>`:

| Bước | Lệnh | Làm gì | Khi nào chạy lại |
|---|---|---|---|
| 1 | `mohinh.py` | đưa người MHR về tư thế đứng, ra `mh15.npz` | đổi tư thế |
| 2 | `khop.py nam`, `khop.py nu` | khớp người MHR trùng lên nhân vật, ra `khop_<giới>.npz` (~20 giây) | đổi nhân vật |
| 3 | `noi.py` | lọc bản đồ nổi của nhân vật: bỏ gân, thớ, giữ khối cơ; ra độ cao từng đỉnh `tex/cao-<giới>.npz` | đổi độ mịn của cơ |
| 4 | `anh.py <thư mục ra>` | ảnh da, vân, mắt, tóc, nếp nhăn | đổi màu da, môi, rốn, nếp nhăn, sau bước 3 |
| 5 | `xuat.py <thư mục ra>` | gắn nhân vật lên các hướng đổi dáng, may đồ, đóng hai gói (~6 giây) | sau mọi thay đổi |

Chép kết quả bước 4 và 5 vào `public/assets/3d/`.

| Muốn đổi | Sửa ở |
|---|---|
| Cạp quần, gấu quần, cổ áo, độ dày vải | `KT`, `DOC`, `VAI`, `fa` trong `may.py` |
| Màu vải, màu tóc, sọc bên quần, chữ N trên ống quần | `uVai`, `uCap`, `logo()`, `DEN`, `BAC` trong `src/scripts/body-3d.js` |
| Kiểu tóc | hai lệnh `toc(...)` cuối `may()` trong `may.py`, tên lấy trong `Hairstyles/`; nữ búi cao: `motbui()` |
| Cơ nổi nhiều hay ít | `NOI` trong `nhanvat.py` (khối thật), `net()` trong `src/scripts/body-shape.js` (theo % mỡ, tuổi); mịn hay gắt từng vùng: `mem`, `nguc`, `lung`, `chan` của `doc()` trong `noi.py` |
| Vệt ghép ở chỗ nối ảnh da (cổ, vai, cổ tay) | `catnoi()` trong `nhanvat.py`: vân và ảnh da tắt dần ở đường nối |
| Ngực, đùi nam | trong `nhanvat.py`: `trondoc()` làm trơn cả thân (theo bán kính quanh trục người, trước lẫn sau), `conguc()` đắp khối ngực lên, `dui()`; bóng của khối ngực và xương đòn trên ảnh vân: `them()` trong `anh.py` |
| Gối, bắp chân, cổ chân, chân thẳng hay cong | `cangchan()` trong `nhanvat.py`; nét cơ ở chân tay đậm hay nhạt: biến `em` |
| Mông | `comong()` trong `nhanvat.py`, rãnh giữa trên vải ở `may()` trong `may.py` |
| Quầng mắt, mũi đỏ, râu | `suada()` trong `anh.py` |
| Da gợn, mép sáng tối lượn sóng | `khugon()` trong `nhanvat.py` bỏ gợn của lưới MHR; `normals()` trong `src/scripts/body-shape.js` tính pháp tuyến theo trọng số Max, đổi về trọng số diện tích là gợn lại |
| Độ co ngón tay | `CONG` trong `nhanvat.py` |
| Hai chân rộng hay khép, tay xa thân | `dung()` trong `mohinh.py`, chạy lại từ bước 1 |
| Chân mày, miệng cười | `nghieng()` trong `may.py`, `cuoi()` trong `nhanvat.py` |
| Sợi tóc | `toc()` trong `anh.py` |
| Da ửng hồng ở gối, khuỷu, vai | biến `do` cuối `may()` trong `may.py` |
| Bụng nhô, lưng còng, nét mặt theo tuổi, mặt béo | `theotuoi()`, `matbeo()` trong `nhanvat.py`; mạnh hay nhẹ: `net()` trong `src/scripts/body-shape.js` |
| Cỡ bàn tay, bàn chân; bề ngang bàn chân | `THU` và dòng "bàn chân thon lại" trong `nhanvat.py` |
| Chỗ lưới bị gập (nách, đũng, vai) | `lam()` trong `nhanvat.py` |
| Dáng gốc, tỉ lệ bề dày | `goc.json` |

Các file còn lại: `tuthe.py` (tư thế đứng của MHR), `docq.py` (đọc nhân vật Quaternius), `luoi.py` (hàm lưới, bóng khe kẽ).

Mọi thứ trên người (da, vải, tóc, mắt) đều là đỉnh của cùng một mô hình tuyến tính, nên dáng nào quần áo cũng ôm khít. Đừng kéo giãn từng vòng riêng lẻ: cách đó đúng số nhưng hình bị móp. Vòng mông, đùi (nữ thêm ngực) lấy trên chính lớp vải; trong `may.py` chỉ là phẳng dáng gốc, là phẳng cả các hướng đổi dáng thì người béo có mông nhỏ hơn số ghi.

## Sau khi dựng lại
1. `npm run kiem-tra`: 182 dáng, vòng nào lệch số quá 0,5 cm, hay quấn thước ngoài quần áo lệch quá 2 cm, là báo lỗi.
2. `npx astro dev --port 4330`, cửa sổ khác: `CHROME=<đường dẫn Chrome> node tools/3d/snap.mjs` chụp lại ảnh đội hình của trang `/cong-cu/`.
3. `CHROME=<đường dẫn Chrome> node tools/anh/og.mjs` tạo lại ảnh chia sẻ.
