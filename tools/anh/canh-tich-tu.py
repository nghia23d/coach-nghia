# Cảnh "10 năm tích tụ": nền trong ảnh gốc ám xanh lá, lệch với nền xanh đêm của web.
# Đọc brand/tich-tu/f0..f6.png → public/assets/anh/tich-tu-0..6.webp: tóc về nâu, vùng tối ngả xanh đêm, da và đồ ăn giữ nguyên.
# Chạy: python3 tools/anh/canh-tich-tu.py   (cần pillow, numpy)
from pathlib import Path
import sys
import numpy as np
from PIL import Image, ImageFilter
G = Path(__file__).resolve().parents[2]; RA = Path(sys.argv[1]) if sys.argv[1:] else G / 'public/assets/anh'
buoc = lambda x, lo, hi: np.clip((x - lo) / (hi - lo), 0, 1)
for i in range(7):
    im = Image.open(G / f'brand/tich-tu/f{i}.png').convert('RGB'); im = im.resize((900, 900), Image.LANCZOS)
    a = np.asarray(im).astype(np.float32) / 255; r, g, b = a[..., 0], a[..., 1], a[..., 2]
    mx, mn = a.max(2), a.min(2); c = mx - mn; s = c / np.maximum(mx, 1e-3)
    y, x = np.mgrid[0:900, 0:900] / 900
    # tóc: mặt nạ toc<i>.png khoanh vùng mái tóc (28/12 thay tóc xoăn đỏ bằng tóc thẳng cho khớp ảnh đầu trang); trong vùng đó tóc hơi ấm, nền hơi xanh lá
    mn_ = np.asarray(Image.open(G / f'brand/tich-tu/toc{i}.png').convert('L').resize((900, 900), Image.LANCZOS)).astype(np.float32) / 255
    toc = mn_ * buoc(r - g, -.012, .008)
    toc = np.maximum(toc, np.asarray(Image.fromarray((toc * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.2))) / 255)
    # tóc mai, sau tai: chỗ lõm của mặt nạ, tóc tối và trung tính nên không lọt điều kiện trên; lấp lõm rồi chỉ lấy điểm tối (chừa da) có tóc cả ở trên lẫn bên trái (chừa nền sau gáy)
    lom = Image.fromarray((mn_ * 255).astype(np.uint8)).resize((225, 225)).filter(ImageFilter.MaxFilter(27)).filter(ImageFilter.MinFilter(27)).filter(ImageFilter.GaussianBlur(1)).resize((900, 900), Image.BICUBIC)
    toc = np.maximum(toc, np.asarray(lom) / 255 * np.maximum.accumulate(mn_, 0) * np.maximum.accumulate(mn_, 1) * (1 - mn_) * (1 - buoc(mx, .24, .4)))
    L = .3 * r + .59 * g + .11 * b; nau = np.stack([L * 1.3 + .012, L * .96 + .006, L * .93 + .012], 2)
    o = a * (1 - toc[..., None]) + nau * toc[..., None]
    toi = (1 - buoc(mx, .13, .3)) * (1 - buoc(s, .3, .5)) * (1 - toc)
    dem = np.stack([L * .66, L * .8, L * 1.42 + .008], 2)
    o = o * (1 - toi[..., None]) + dem * toi[..., None]
    hat = np.random.default_rng(7).normal(0, 1.1, (900, 900, 1)) * (1 - buoc(mx, .2, .4))[..., None] # hạt mịn ở vùng tối: nền chuyển màu không bị nén thành từng mảng
    Image.fromarray((o * 255 + hat).round().clip(0, 255).astype(np.uint8)).save(RA / f'tich-tu-{i}.webp', quality=90, method=6)
