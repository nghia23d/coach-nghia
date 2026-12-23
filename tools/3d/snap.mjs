// Ảnh tĩnh của nhân vật 3D, nền trong suốt. Chạy web ở chế độ dev rồi chụp bằng chính module của web:
//   npx astro dev --port 4330   (cửa sổ khác)   CHROME=<đường dẫn Chrome> node tools/3d/snap.mjs
// Ra: public/assets/3d/doi-hinh.webp (bảy dáng người: trang /cong-cu/, ảnh chia sẻ og-co-the.jpg), doi-hinh-nho.webp (năm dáng, cho điện thoại)
import { chromium } from 'playwright-core';
import sharp from 'sharp';
const URL0 = process.env.URL || 'http://localhost:4330', OUT = process.env.OUT || 'public/assets/3d/';
const b = await chromium.launch({ executablePath: process.env.CHROME, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 900, height: 900 } });
p.on('pageerror', (e) => console.log('LỖI', String(e).slice(0, 300)));
await p.goto(URL0 + '/404/', { waitUntil: 'load' });
// Mỗi người chụp riêng ở cùng tỉ lệ (1 m = PM điểm ảnh), trả về ảnh cùng vị trí gót chân
const chup = (L, PM) => p.evaluate(async ([L, PM]) => {
  const { mount3D } = await import('/src/scripts/body-3d.js'), { plan, measures } = await import('/src/scripts/body-figure.js');
  const box = window.hop ||= Object.assign(document.createElement('div'), { style: 'position:fixed;inset:0;width:100px;height:100px' }); document.body.append(box);
  const api = (window.api ||= await mount3D(box)), D = api.dev, ra = [];
  D.scene.traverse((o) => { if (/Cylinder|Torus|Plane/.test(o.geometry?.type)) o.visible = false; });
  for (const o of L) {
    const base = { goal: 'giam', pace: 'vua', act: 1.375, age: 30, ...o.q }, A = plan(base), M = o.x ? measures({ ...base, ...Object.fromEntries(Object.entries(o.x).map(([k, v]) => [k, A.M[k] * v])) }) : A.M;
    const m = 1.215 * (base.cm / 100), h = Math.round(PM * m), w = Math.round(h * 0.72); box.style.width = w + 'px'; box.style.height = h + 'px';
    await api.set(M, A.G); api.at(o.t || 0); D.turn(0.35); D.view([0.5, 0]); await new Promise((r) => setTimeout(r, 150)); D.draw();
    const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(D.ren.domElement, 0, 0, w, h);
    const v = D.cam.position.clone().set(0, 0, 0).project(D.cam); ra.push({ png: c.toDataURL(), lat: o.lat, w, h, y: ((1 - v.y) * h) / 2 });
  }
  return ra;
}, [L, PM]);
const anh = (r) => Buffer.from(r.png.split(',')[1], 'base64');

// Người mẫu: cao (cm), BMI, % mỡ, 1 = lật ảnh cho người bên phải quay mặt vào giữa, tỉ lệ chỉnh thêm vài vòng. Ai cũng chụp ở góc 0,35, đúng góc ảnh vẽ mặt trước
const nguoi = (sex) => (cm, bmi, bf, lat, x) => ({ q: { sex, cm, kg: bmi * (cm / 100) ** 2, bf }, lat: !!lat, x }), nam = nguoi('nam'), nu = nguoi('nu');
const AI = { gay: nam(174, 17.6, 10, 0), nuBeo: nu(161, 34, 45, 0), v: nam(177, 25.8, 11, 0, { vai: 1.1, chest: 1.09, waist: 0.92, arm: 1.12, thigh: 1.05 }), do: nam(181, 30, 14, 0, { vai: 1.03, chest: 1.03, arm: 1.08 }), nuDep: nu(165, 21.5, 23, 1, { waist: 0.93, hip: 1.03 }), beo: nam(172, 35, 36, 1), nuGay: nu(160, 18.4, 21, 1) };
const PM = 500, H = Math.round(1.98 * PM), san = H - Math.round(0.05 * PM), R = Object.fromEntries((await chup(Object.values(AI), PM)).map((r, i) => [Object.keys(AI)[i], r]));
// Đội hình hai hàng: [ai, chỗ đứng (mét), 1 = hàng sau]. Hàng sau lùi lên 7 cm, nhỏ hơn chút và ngả màu trời đêm cho có chiều sâu
async function doiHinh(ten, rong, L) {
  const W = Math.round(rong * PM), lop = [];
  for (const [ai, px, sau] of [...L].sort((a, c) => (c[2] || 0) - (a[2] || 0))) {
    const r = R[ai], k = sau ? 0.95 : 1, w = Math.round(r.w * k), h = Math.round(r.h * k), y = r.y * k, day = san - (sau ? 0.07 * PM : 0);
    const nguoi = await sharp(anh(r)).flop(r.lat).resize(w, h).linear(sau ? [0.84, 0.84, 0.86, 1] : [1, 1, 1, 1], sau ? [2, 5, 16, 0] : [0, 0, 0, 0]).png().toBuffer();
    // Bóng dưới chân: hình bàn chân tô đen, làm nhòe, đặt lệch xuống một chút
    const top = Math.round(y - 0.06 * PM), cao = Math.min(h - top, Math.round(0.1 * PM)), e = 30;
    const bong = await sharp(nguoi).extract({ left: 0, top, width: w, height: cao }).extend({ top: e, bottom: e, left: e, right: e, background: '#0000' }).linear([0, 0, 0, 0.62], [2, 4, 20, 0]).blur(8).png().toBuffer();
    for (const [input, l, t] of [[bong, px * PM - w / 2 - e, day - (y - top) - e + 9], [nguoi, px * PM - w / 2, day - y]]) {
      const m = await sharp(input).metadata(), left = Math.round(l), tp = Math.round(t), cl = Math.max(0, -left), ct = Math.max(0, -tp);
      lop.push({ input: await sharp(input).extract({ left: cl, top: ct, width: Math.min(m.width - cl, W - Math.max(0, left)), height: Math.min(m.height - ct, H - Math.max(0, tp)) }).toBuffer(), left: Math.max(0, left), top: Math.max(0, tp) });
    }
  }
  await sharp({ create: { width: W, height: H, channels: 4, background: '#0000' } }).composite(lop).webp({ quality: 84, alphaQuality: 90 }).toFile(`${OUT}${ten}.webp`);
  console.log(ten, W, 'x', H);
}
await doiHinh('doi-hinh', 4.1, [['gay', 1.03, 1], ['do', 2.05, 1], ['nuGay', 3.05, 1], ['nuBeo', 0.5], ['v', 1.55], ['nuDep', 2.53], ['beo', 3.56]]);
await doiHinh('doi-hinh-nho', 2.5, [['gay', 0.86, 1], ['nuBeo', 1.66, 1], ['v', 0.42], ['nuDep', 1.24], ['beo', 2.02]]);
await b.close();
