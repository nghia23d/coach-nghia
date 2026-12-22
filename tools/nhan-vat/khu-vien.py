# Bước 2 sau cat-nen.m: khử viền màu còn dính ở mép người (ảnh gốc có nền xanh chanh), giữ lại mặt bàn cho dáng ngồi. Cần pillow, numpy.
# Dùng: python3 khu-vien.py <ảnh đã tách.png> <ảnh gốc> <ra.webp> [rộng]
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter
cat, goc, out, *w = sys.argv[1:]
# Dáng ngồi bàn: Vision bỏ mặt bàn. Vùng giữ lại [x0, y0, x1, y1] theo tỉ lệ ảnh.
BAN = {'nv-ban-lam-viec': [0, .897, 1, 1], 'nv-bua-sang': [0, .865, 1, 1], 'nv-gian-co-co': [0, .908, 1, 1], 'nv-laptop-ai': [.045, .87, .935, 1], 'nv-ngoi-thang': [0, .91, 1, 1], 'nv-ngu-ngon': [0, .925, .72, 1]}
im = Image.open(cat).convert('RGBA'); W, H = im.size
a = np.asarray(im).astype(np.float32).copy(); A = im.getchannel('A')
trong = np.asarray(A.filter(ImageFilter.MinFilter(19))) > 250  # cách mép hơn 9 điểm ảnh: không đụng tới
al = np.clip((np.asarray(A).astype(np.float32) - 28) / 207, 0, 1)  # siết mép mờ
ten = Path(goc).stem
if ten in BAN:
    x0, y0, x1, y1 = [round(v * k) for v, k in zip(BAN[ten], (W, H, W, H))]
    g0 = np.asarray(Image.open(goc).convert('RGB').resize((W, H))).astype(np.float32)
    k = al[y0:y1, x0:x1, None]
    a[y0:y1, x0:x1, :3] = a[y0:y1, x0:x1, :3] * k + g0[y0:y1, x0:x1] * (1 - k); al[y0:y1, x0:x1] = 1; trong[y0 + 6:y1, x0:x1] = True
r, g, b = a[..., 0], a[..., 1], a[..., 2]
if ten in BAN:  # nền xanh chanh còn lọt giữa tay và đồ trên bàn
    y = int(H * .55); al[y:][(g[y:] > 150) & (g[y:] > r[y:] * 1.08) & (b[y:] < g[y:] * .55)] = 0
if ten == 'nv-ngu-ngon': al[int(H * .74):int(H * .925), :int(W * .215)] = 0  # chậu cây bị cắt dở
a[..., 1] = np.where(trong, g, np.minimum(g, (r + b) / 2 * 1.06)); a[..., 3] = al * 255
im = Image.fromarray(a.round().clip(0, 255).astype(np.uint8), 'RGBA')
if w: im = im.resize((int(w[0]), round(H * int(w[0]) / W)), Image.LANCZOS)
im.save(out, quality=86, method=6, alpha_quality=92)
