# Ảnh bìa đồ vật theo chủ đề bài (nen.webp): không người, tông xanh đêm, nửa trái trống để đặt tiêu đề. Danh sách ở bia-do-vat.txt: <mã bài>|<cảnh, tiếng Anh>.
#   python3 tools/anh/bia-do-vat.py viec <thư mục PNG>   in mỗi bài một dòng JSON cho máy vẽ (FLUX.2 klein, ve-may.py của kho bong-toon)
#   python3 tools/anh/bia-do-vat.py nap  <thư mục PNG>   nạp các PNG đã vẽ thành public/assets/blog/<mã bài>/nen.webp (cần pillow, numpy)
import json, os, sys
G = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
viec, tm = sys.argv[1], os.path.abspath(sys.argv[2])
L = [d.rstrip('\n').split('|') for d in open(f'{G}/tools/anh/bia-do-vat.txt') if '|' in d]
CAU = ('Wide cinematic still life photo of {}. The objects sit in the right half of the frame, close and large, sharp focus. The left half is plain empty dark navy blue wall. '
       'Dark navy blue room, cool blue rim light from behind, bright soft warm key light clearly showing the objects, shallow depth of field, realistic photo, natural colors on the objects. '
       'No people, no hands, no text, no letters, no numbers, no logo.')
if viec == 'viec':
    for ma, canh in L:
        if not os.path.exists(f'{tm}/{ma}.png'): print(json.dumps({'out': f'{tm}/{ma}.png', 'refs': [], 'prompt': CAU.format(canh), 'rong': 1200, 'cao': 672, 'mau': 768, 'hat': 7}))
else:
    import numpy as np
    from PIL import Image, ImageFilter
    n = 0
    for ma, _ in L:
        f = f'{tm}/{ma}.png'
        if not os.path.exists(f): continue
        a = np.asarray(Image.open(f).convert('RGB').resize((1200, 675), Image.LANCZOS)).astype(np.float32) / 255
        phai = a[:, 600:].max(2); k = np.clip(0.62 / max(np.percentile(phai, 97), .05), 1, 1.6)  # ảnh tối thì nâng sáng cho nhìn được ở cỡ nhỏ
        a = 1 - (1 - np.clip(a, 0, 1)) ** k
        nen = np.array([13, 20, 58], np.float32) / 255; t = np.clip(1 - a.max(2) / .16, 0, 1)  # chỗ đen kịt đổi thành xanh đêm của web, làm mềm cho khỏi lốm đốm
        t = np.asarray(Image.fromarray((t * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(9)))[..., None] / 255
        a = a + (nen - a) * t * .85
        Image.fromarray((np.clip(a, 0, 1) * 255).round().astype(np.uint8)).save(f'{G}/public/assets/blog/{ma}/nen.webp', quality=80, method=6); n += 1
    print(f'{n} ảnh bìa')
