// "In" lên da người mẫu nam (tools/3d/da-nam-goc.webp → public/assets/3d/da-nam.webp) các chi tiết của Nghĩa:
// hình xăm cẳng tay phải (tools/3d/xam.png, lấy từ hình minh họa hero), 2 vòng xăm cẳng tay trái, đồng hồ tay trái, vòng hạt tay phải, dây chuyền thánh giá.
// Mỗi chi tiết là một hàm theo vị trí 3D của điểm trên da, được quét vào đúng ô UV của từng tam giác. Chạy: node tools/3d/xam.mjs (build.mjs tự gọi).
import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib'; import sharp from 'sharp';
const meta = JSON.parse(readFileSync('public/assets/3d/body.json')), buf = gunzipSync(readFileSync('public/assets/3d/body.bin.gz'));
const i16 = (off, len, U) => { const a = new (U ? Uint16Array : Int16Array)(len); for (let i = 0; i < len; i++) a[i] = buf[off + i] | (buf[off + len + i] << 8); return a; };
const pos = i16(0, meta.n * 3), idx = i16(meta.n * 6, meta.tris * 3, 1), uv = i16(meta.uv, meta.nm * 2, 1), q = meta.q;
const S = 1024, { data: skin } = await sharp('tools/3d/da-nam-goc.webp').resize(S, S).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const { data: tat, info: ti } = await sharp('tools/3d/xam.png').raw().toBuffer({ resolveWithObject: true });
const tatAt = (u, v) => (u < 0 || u >= 1 || v < 0 || v >= 1 ? 0 : tat[((v * ti.height) | 0) * ti.width * ti.channels + ((u * ti.width) | 0) * ti.channels] / 255);
// Tay ở tư thế chữ A: khuỷu E → cổ tay W (đơn vị dm, đã lật về phía +x)
const E = [3.0, 3.55, 0.33], W = [4.21, 2.49, 1.65], A = W.map((w, k) => w - E[k]), A2 = A[0] ** 2 + A[1] ** 2 + A[2] ** 2, L2 = Math.hypot(A[0], A[1]);
const INK = [38, 34, 40], SILVER = [200, 204, 212], BLACK = [16, 16, 20];
// → [màu, độ đậm] hoặc null. p: điểm trên da, nz: pháp tuyến hướng ra trước (z)
function paint(p, nz) {
  const right = p[0] < 0, x = Math.abs(p[0]), y = p[1], z = p[2];
  if (x > 2.7 && y > 1.7) { // cẳng tay
    const t = ((x - E[0]) * A[0] + (y - E[1]) * A[1] + (z - E[2]) * A[2]) / A2;
    if (right) {
      if (t > 0.9 && t < 0.955) return [BLACK, 0.9]; // vòng hạt
      if (nz > 0.1) { const tx = ((x - E[0]) * A[0] + (y - E[1]) * A[1]) / (L2 * L2), s = ((x - E[0]) * A[1] - (y - E[1]) * A[0]) / L2; // chiếu từ phía trước
        const a = tatAt(1 - (tx - 0.12) / 0.74, 0.5 + s / 0.44); if (a > 0.03) return [INK, a * 0.92]; }
    } else {
      if (t > 0.9 && t < 1.0) return [BLACK, 0.95]; // dây đồng hồ
      if ((t > 0.2 && t < 0.265) || (t > 0.31 && t < 0.375)) return [INK, 0.85]; // 2 vòng xăm
    }
  }
  if (x < 0.9 && y > 4.6 && y < 6.2 && nz > 0.05 && z > 0) { // dây chuyền: chữ V từ hai bên cổ xuống ngực + thánh giá
    const cy = 5.02 + 0.92 * (x / 0.62) ** 1.5;
    if (x < 0.62 && Math.abs(y - cy) < 0.011 + 0.014 * (x / 0.62)) return [SILVER, 0.7];
    if ((x < 0.022 && y < 5.0 && y > 4.74) || (x < 0.075 && Math.abs(y - 4.92) < 0.02)) return [SILVER, 0.95];
  }
  return null;
}
const out = Buffer.from(skin), P = (v) => [pos[v * 3] / q, pos[v * 3 + 1] / q, pos[v * 3 + 2] / q];
let hit = 0;
for (let f = 0; f < idx.length; f += 3) { const [a, b, c] = [idx[f], idx[f + 1], idx[f + 2]]; if (Math.max(a, b, c) >= meta.nm) continue;
  const p = [P(a), P(b), P(c)], t = [a, b, c].map((v) => [uv[v * 2] / 65535 * S, (1 - uv[v * 2 + 1] / 65535) * S]);
  const e1 = p[1].map((x, k) => x - p[0][k]), e2 = p[2].map((x, k) => x - p[0][k]), nx = e1[1] * e2[2] - e1[2] * e2[1], ny = e1[2] * e2[0] - e1[0] * e2[2], nzr = e1[0] * e2[1] - e1[1] * e2[0], nz = nzr / (Math.hypot(nx, ny, nzr) || 1);
  const den = (t[1][1] - t[2][1]) * (t[0][0] - t[2][0]) + (t[2][0] - t[1][0]) * (t[0][1] - t[2][1]); if (!den) continue;
  const x0 = Math.max(0, Math.floor(Math.min(t[0][0], t[1][0], t[2][0]))), x1 = Math.min(S - 1, Math.ceil(Math.max(t[0][0], t[1][0], t[2][0]))), y0 = Math.max(0, Math.floor(Math.min(t[0][1], t[1][1], t[2][1]))), y1 = Math.min(S - 1, Math.ceil(Math.max(t[0][1], t[1][1], t[2][1])));
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const w0 = ((t[1][1] - t[2][1]) * (x + 0.5 - t[2][0]) + (t[2][0] - t[1][0]) * (y + 0.5 - t[2][1])) / den, w1 = ((t[2][1] - t[0][1]) * (x + 0.5 - t[2][0]) + (t[0][0] - t[2][0]) * (y + 0.5 - t[2][1])) / den, w2 = 1 - w0 - w1;
    if (w0 < -0.02 || w1 < -0.02 || w2 < -0.02) continue;
    const r = paint([0, 1, 2].map((k) => w0 * p[0][k] + w1 * p[1][k] + w2 * p[2][k]), nz); if (!r) continue;
    const o = (y * S + x) * 3; for (let k = 0; k < 3; k++) out[o + k] = skin[o + k] * (1 - r[1]) + r[0][k] * r[1]; hit++; } }
console.assert(hit > 2000, 'xam.mjs: quá ít điểm được in, kiểm tra lại tọa độ tay/cổ'); // tự kiểm: phải in được vài nghìn điểm
await sharp(out, { raw: { width: S, height: S, channels: 3 } }).webp({ quality: 90 }).toFile('public/assets/3d/da-nam.webp');
console.log(`xam.mjs: in ${hit} điểm lên da-nam.webp`);
