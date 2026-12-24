# Ảnh nhân vật tách nền còn viền sáng ở tóc, tay (lộ khi đặt trên nền xanh): thay màu ở sát mép bằng màu của điểm phía trong gần nhất, cắt nhẹ mép mờ.
# Chạy một lần cho ảnh mới tách: python3 tools/anh/sach-vien.py public/assets/nhan-vat/chi-tay.webp [...]   (cần pillow, numpy)
import sys
import numpy as np
from PIL import Image, ImageFilter
for f in sys.argv[1:]:
    im = Image.open(f).convert('RGBA'); a = np.asarray(im).astype(np.float32); rgb, al = a[..., :3], a[..., 3]
    dac = Image.fromarray(((al > 250) * 255).astype(np.uint8)); trong = np.asarray(dac.filter(ImageFilter.MinFilter(7))) > 0  # phần chắc, cách mép 3 điểm ảnh
    mau, co = rgb.copy(), trong.copy()
    for _ in range(14):  # loang màu bên trong ra tới mép
        n, d = np.zeros_like(mau), np.zeros(co.shape, np.float32)
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0), (1, 1), (1, -1), (-1, 1), (-1, -1)):
            c = np.roll(co, (dy, dx), (0, 1)); n += np.roll(mau, (dy, dx), (0, 1)) * c[..., None]; d += c
        moi = ~co & (d > 0); mau[moi] = n[moi] / d[moi][:, None]; co |= moi
    # chỉ sửa điểm sáng hơn màu bên trong (viền nền cũ); nét đen vẽ quanh người thì để yên
    sang = rgb.mean(2) - mau.mean(2); vang = (rgb[..., 0] - rgb[..., 2]) - (mau[..., 0] - mau[..., 2])
    w = np.clip(np.maximum(sang - 6, vang - 10) / 18, 0, 1) * ~trong * co
    w = np.asarray(Image.fromarray((w * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(.7))).astype(np.float32) / 255
    rgb = rgb * (1 - w[..., None]) + mau * w[..., None]
    al = np.clip((al - 40) / (235 - 40), 0, 1) * 255
    Image.fromarray(np.dstack([rgb, al]).round().clip(0, 255).astype(np.uint8), 'RGBA').save(f, quality=90, method=6); print(f, im.size, f'{(w > .3).sum()} điểm viền')
