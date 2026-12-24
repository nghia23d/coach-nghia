#!/usr/bin/env python3
"""Khử màu nền cũ còn sót ở mép tóc nhân vật: nam dính vàng, nữ dính lục → về màu tóc, giữ sợi.
Chạy: python3 tools/anh/toc-nau.py [thư mục ra]   (không ghi thư mục ra thì ghi đè public/assets/nhan-vat). Chạy lại nhiều lần không hại."""
import glob, os, sys
import numpy as np
from PIL import Image, ImageFilter

D = os.path.join(os.path.dirname(__file__), '../../public/assets/nhan-vat')
RA = sys.argv[1] if len(sys.argv) > 1 else D
TAY_TREN_DAU = {'gian-co', 'gian-co-co'}  # tay vòng qua đầu: mép trên là da, không phải tóc
XA = {'keo-xa': 62, 'avatar': 0}  # đầu nằm thấp hơn mép trên của hình (có thanh xà)
os.makedirs(RA, exist_ok=True)
for f in sorted(glob.glob(D + '/*.webp')):
    ten = os.path.basename(f)[:-5]; im = Image.open(f)
    if im.mode != 'RGBA' or ten in TAY_TREN_DAU: continue
    a = np.asarray(im).astype(float); rgb = a[..., :3]; al = a[..., 3]
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]; mx = rgb.max(-1)
    trong = np.asarray(Image.fromarray(((al > 128) * 255).astype('uint8')).filter(ImageFilter.MinFilter(37))) > 0  # sâu hơn 18px vào trong hình
    ys = np.arange(im.height)[:, None]; y0 = np.where(al.max(1) > 40)[0][0] + XA.get(ten, 0)
    toi = np.asarray(Image.fromarray(((al > 200) & (mx < 75)).astype('uint8') * 255).resize((im.width // 10, im.height // 10), Image.BOX).resize(im.size, Image.BILINEAR)) / 255
    if ten.startswith('nu-'):
        m = (al > 8) & (g > r + 8) & (g > b + 8) & (ys < y0 + 300) & ~trong; mau = np.array([1.1, .97, .9]) * .6
    else:
        cao = 130 if ten == 'avatar' else 72  # tới trên vành tai
        m = (al > 8) & (r > b + 8) & (mx > 62) & (ys >= y0 - 4) & (ys < y0 + cao) & (toi > .02) & ~(trong & (ys > y0 + 34)); mau = np.array([1.25, .92, .92])
    if m.sum() < 40: continue
    L = (.3 * r + .59 * g + .11 * b)[..., None]
    moi = (26 + (L - 26).clip(0) * .26) * mau if not ten.startswith('nu-') else L * mau
    k = np.asarray(Image.fromarray((m * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(.7)))[..., None] / 255.
    a[..., :3] = rgb * (1 - k) + moi * k
    Image.fromarray(a.clip(0, 255).astype('uint8')).save(os.path.join(RA, ten + '.webp'), quality=90, method=6)
    print(ten, int(m.sum()))
