# Ảnh động tác trong bài blog: hai ảnh (bắt đầu, kết thúc) cho mỗi bài tập → public/assets/dong-tac/<mã bài>-1.webp, -2.webp.
# Lấy từ free-exercise-db (Unlicense), mã bài đọc trong tools/anh/specs/*.json (type exercise). astro.config.mjs (khungAnh) ghép thành khung có chữ thật.
# Ảnh gốc chụp ở phòng tường đỏ, sàn cam, chọi với nền xanh đêm của web: tường đỏ đổi sang xanh đêm, sàn cam và tường vàng làm nhạt; giữ nguyên da, tạ.
# Chạy: python3 tools/anh/dong-tac.py [mã bài…]   (cần pillow, numpy; ảnh gốc tải một lần vào tools/anh/.cache)
import json, sys, urllib.request
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter, ImageOps
GOC = Path(__file__).resolve().parent; RA = GOC.parents[1] / 'public/assets/dong-tac'; KHO = GOC / '.cache'
DAO = {'Romanian_Deadlift', 'Band_Good_Morning'}   # kho ảnh để tư thế cúi trước, mà hai bài này bắt đầu từ tư thế đứng
CAM = {'Bicycling_Stationary', 'Pullups', 'Dumbbell_Bench_Press', 'Dumbbell_Flyes'}   # có tường, áo màu cam rực. Chỉ bật cho ảnh cần, vì dễ lẫn da tối
W = 720

def diu(anh, cam_ruc):
    a = np.asarray(anh).astype(np.float32) / 255
    mx, mn = a.max(2), a.min(2); c = mx - mn; r, g, b = a[..., 0], a[..., 1], a[..., 2]
    with np.errstate(all='ignore'):
        hu = np.nan_to_num(np.where(mx == r, (g - b) / c % 6, np.where(mx == g, (b - r) / c + 2, (r - g) / c + 4)) * 60); s = np.nan_to_num(c / mx)
    hu = np.where(hu > 180, hu - 360, hu); k = a.shape[1] / 1060
    buoc = lambda x, lo, hi: np.clip((x - lo) / (hi - lo), 0, 1)
    mem = lambda x, t: np.asarray(Image.fromarray((x * 255).clip(0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(t * k))).astype(np.float32) / 255
    # Phân biệt với da: da đỏ nhất cũng chỉ bão hòa 0,63, tường đỏ sáng từ 0,8; tường trong tối (sáng < 0,3) hay cháy sáng (> 0,75) thì 0,55 là tính
    do = buoc(hu, -30, -20) * (1 - buoc(hu, 8, 12)) * np.maximum.reduce([buoc(s, .66, .78), buoc(s, .5, .6) * (1 - buoc(mx, .3, .38)), buoc(s, .42, .52) * buoc(mx, .7, .78) * (1 - buoc(hu, 3, 7))]) * buoc(c, .05, .12)
    if cam_ruc: do = np.maximum(do, buoc(hu, 5, 9) * np.maximum((1 - buoc(hu, 26, 31)) * buoc(s, .74, .82), (1 - buoc(hu, 12, 16)) * buoc(s, .6, .7)) * buoc(c, .24, .36))
    ven = buoc(hu, -45, -35) * (1 - buoc(hu, 6, 11)) * buoc(s, .3, .45) * buoc(c, .03, .07)   # viền tường: đỏ nhạt hơn, chỉ tính khi sát mảng đỏ
    cam = np.maximum(buoc(hu, 18, 26) * buoc(s, .52, .74), buoc(hu, 9, 13) * buoc(s, .84, .92)) * (1 - buoc(hu, 54, 62))
    do = do * buoc(mem(do, 7), .3, .5)   # chỉ giữ mảng lớn, bỏ đốm lẻ
    for _ in range(2): do = np.maximum(do, ven * buoc(mem(do, 1.6), .06, .2))
    do = np.maximum(do, mem(do, 1.2)); cam = mem(cam, 1.5) * (1 - do); sang = .3 * r + .59 * g + .11 * b
    L = sang * .62 + .03; xanh = np.stack([L * .625, L * .725, L * 1.375], 2)
    o = a * (1 - (do + cam)[..., None]) + xanh * do[..., None] + (a * .3 + sang[..., None] * .55) * cam[..., None]
    return Image.fromarray((o * 255).round().clip(0, 255).astype(np.uint8))

ma = sys.argv[1:] or sorted({x['id'] for f in (GOC / 'specs').glob('*.json') for x in json.loads(f.read_text()) if x.get('type') == 'exercise'})
RA.mkdir(parents=True, exist_ok=True); KHO.mkdir(exist_ok=True)
for m in ma:
    H = 0
    for n in (0, 1):
        f = KHO / f'{m}-{n}.jpg'
        if not f.exists(): f.write_bytes(urllib.request.urlopen(f'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/{m}/{n}.jpg', timeout=30).read())
        a = Image.open(f).convert('RGB')
        if not H: H = 900 if a.height > a.width else 480; cap = Image.new('RGB', (W * 2, H))   # ảnh đứng thì giữ khung đứng, khỏi mất đầu
        cap.paste(ImageOps.fit(a, (W, H), Image.LANCZOS, centering=(.5, .4)), (W * (1 - n if m in DAO else n), 0))
    cap = diu(cap, m in CAM)
    for n in (0, 1): cap.crop((W * n, 0, W * (n + 1), H)).save(RA / f'{m}-{n + 1}.webp', quality=82, method=6)
print(len(ma), 'bài tập')
