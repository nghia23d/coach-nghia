# Đổi đèn neon xanh chanh trong ảnh AI gốc sang xanh cobalt của web, giữ nguyên màu cây, rau, đồ ăn.
# Phân biệt: đèn và quầng sáng thì mịn hoặc sáng gắt; lá cây, rau thì có vân và sáng vừa. Cần pillow, numpy.
# Dùng: python3 doi-neon.py <vào> <ra.webp> <rộng> <cao> [khong-la] [x0,y0,x1,y1 ...]
# khong-la: ảnh không có cây, chỉ giữ màu gốc trong các vùng ghi theo tỉ lệ ảnh
import sys
import numpy as np
from PIL import Image, ImageFilter, ImageOps
HUE = 225  # cobalt --accent trong tokens.css
vao, ra, w, h, *giu = sys.argv[1:]
im = ImageOps.fit(Image.open(vao).convert('RGB'), (int(w), int(h)), Image.LANCZOS)
W, H = im.size; a = np.asarray(im).astype(np.float32) / 255
mx, mn = a.max(2), a.min(2); c = mx - mn; r, g, b = a[..., 0], a[..., 1], a[..., 2]
with np.errstate(all='ignore'):
    hu = np.where(mx == r, (g - b) / c % 6, np.where(mx == g, (b - r) / c + 2, (r - g) / c + 4)) * 60
hu = np.nan_to_num(hu); s = np.where(mx > 0, c / np.maximum(mx, 1e-6), 0)
def mem(x, k): return np.asarray(Image.fromarray((x * 255).clip(0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(k))).astype(np.float32) / 255
k = W / 1600
tb = mem(mx, 5 * k); lech = np.sqrt(np.maximum(mem((mx - tb) ** 2 * 20, 7 * k) / 20, 0))  # độ gợn quanh điểm ảnh
xanh = np.clip((hu - 47) / 9, 0, 1) * np.clip((175 - hu) / 12, 0, 1) * np.clip((c - .008) / .018, 0, 1)
den = np.clip((mx - .72) / .12, 0, 1) * np.clip((s - .62) / .12, 0, 1)                      # ống đèn, chữ neon, bánh tạ
la = np.clip((lech - .045) / .03, 0, 1) * np.clip((mx - .12) / .08, 0, 1) * np.clip((hu - 62) / 6, 0, 1)
day = np.clip((mem(la * xanh, 13 * k) - .17) / .1, 0, 1)                                   # lá thành mảng dày; viền sáng quanh người chỉ là nét mảnh nên bị loại
la = np.clip(mem(la * xanh, 6 * k) * 2.2, 0, 1) * day * (1 - np.clip(mem(den, 5 * k) * 1.6, 0, 1))
gon = np.clip((mem(lech, 9 * k) - .02) / .015, 0, 1)
if 'khong-la' in giu: giu.remove('khong-la'); la = la * 0
for v in giu:
    x0, y0, x1, y1 = [float(t) for t in v.split(',')]; m = np.zeros((H, W), np.float32); m[int(y0 * H):int(y1 * H), int(x0 * W):int(x1 * W)] = 1; la = np.maximum(la, mem(m, 6 * k) * gon)
t = xanh * (1 - la)
# xoay sắc, giữ sáng tối; cobalt tối hơn xanh chanh nên hạ bão hòa một chút cho sáng tương đương
nh = (HUE + (hu - 75) * .25) / 60; s2 = s * .84
def f(n): q = (n + nh) % 6; return mx - mx * s2 * np.maximum(0, np.minimum(np.minimum(q, 4 - q), 1))
moi = np.stack([f(5), f(3), f(1)], 2)
o = a * (1 - t[..., None]) + moi * t[..., None]
Image.fromarray((o * 255).round().clip(0, 255).astype(np.uint8)).save(ra, quality=82, method=6)
