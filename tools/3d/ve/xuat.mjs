// Từ lưới dáng mẫu ra phần số cho hình 2D của web: node tools/3d/ve/xuat.mjs, rồi chạy ghep.py để ra ảnh.
// → .cache/n/<mã>-2d.f32: mỗi đỉnh [mặt–thân (vR), độ cao] rồi ở từng góc [sáng, viền xanh, chỗ của bóng soi trên sàn x, y, độ sâu], cho ghep.py tô sáng tranh
// → public/assets/nguoi/<mã>.json: bảng co giãn của tranh theo số đo và chỗ đặt thước dây, cho src/scripts/body-2d.js
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { PerspectiveCamera, Vector3, MathUtils } from 'three';
import { unpack, body } from '../body-shape.js';
import { MAU, dangMau, ANH, DO } from '../../../src/scripts/body-figure.js';
import { KHUNG, BANG, chieu, doSau, datMay, vungCo } from '../body-view.js';
const { smoothstep: ss, lerp } = MathUtils, G = new URL('../', import.meta.url).pathname, RA = new URL('./.cache/n/', import.meta.url).pathname, WEB = new URL('../../../public/assets/nguoi/', import.meta.url).pathname; mkdirSync(WEB, { recursive: true });
const { cot, hang, x: X0, y: Y0, w: W, h: H1 } = ANH, NUT = cot * hang, B = 0.05, den = new Vector3(-0.55, 0.55, 0.63).normalize();
const EM = 40; // độ cứng của lưới: nhỏ thì khớp từng chỗ nhưng ảnh gợn, 40 thì gợn còn một nửa mà lệch thêm chưa tới 0,5 mm
const VONG = ['neck', 'arm', 'chest', 'waist', 'hip', 'thigh', 'calf'], KHOI = ['FMI', 'FFMI'];
// Dáng M khi số đo k đổi: khối mỡ, khối nạc cộng thêm d (thì % mỡ đổi theo), vòng đo nhân e^d; chiều cao đổi thì các vòng to nhỏ theo cho đúng tỉ lệ
const khac = (M, k, d) => { const o = { ...M }; if (KHOI.includes(k)) { o[k] += d; o.bf = (100 * o.FMI) / (o.FMI + o.FFMI); } else for (const j of k === 'cm' ? DO : [k]) if (!KHOI.includes(j)) o[j] *= Math.exp(d); return o; };

// Sáng tối của từng đỉnh khi người xoay góc q: đèn chính trên trái, viền xanh bên phải, giữa hai đùi thì tối. Đầu lấy hướng tròn đều cho mặt êm
function toSang({ P, N, M, co }, nhom, q) {
  const H = M.cm / 100, cam = new PerspectiveCamera(20, 1, 0.5, 30), [y0, y1, cz] = vungCo(H, co), c = Math.cos(KHUNG.goc[q]), s = Math.sin(KHUNG.goc[q]), n = nhom.length, o = new Float32Array(n * 5); datMay(cam, H, KHUNG.w / KHUNG.h); const V = cam.matrixWorldInverse, v = new Vector3(), m = new Vector3(), k = new Vector3(), w = new Vector3(), f = new Vector3();
  for (let i = 0; i < n; i++) {
    const [x, y, z] = P.subarray(i * 3), [nx, ny, nz] = N.subarray(i * 3), t = ss(y, y0, y1), xoay = (x, y, z, e) => e.set(x * c + z * s, y, z * c - x * s);
    f.set(x, (y - y1 - 0.12) * 0.5, z - cz - 0.015).normalize(); k.set(lerp(nx, f.x, t * 0.85), lerp(ny, f.y, t * 0.85), lerp(nz, f.z, t * 0.85)).normalize(); xoay(k.x, k.y, k.z, k).transformDirection(V);
    xoay(x, y, z, v); w.copy(v); xoay(nx, ny, nz, m).transformDirection(V); const mat = v.clone().applyMatrix4(V).negate().normalize(), vR = nhom[i] > 3 ? -0.4 : 1 - t, h = y / (H * 0.72);
    const O = 1 - 0.7 * ss(Math.max(-nx * Math.sign(x), Math.abs(nx) * (1 - ss(Math.abs(x), 0.03, 0.07))), -0.35, 0.75) * (1 - ss(Math.abs(x), 0.06, 0.16)) * (1 - ss(h, 0.62, 0.7)) * lerp(0.4, 1, ss(h, 0.3, 0.5));
    const vien = (1 - Math.max(m.dot(mat), 0)) ** 2.5 * lerp(0.4, 1, Math.max(vR, 0)) * (ss(m.x, 0, 0.8) * ss(w.x, 0.01, 0.09) * 0.85 + ss(-m.x, 0.2, 0.9) * ss(-w.x, 0.01, 0.09) * 0.22);
    v.y *= -1; const sau = v.distanceTo(cam.position); v.project(cam); o.set([ss(k.dot(den), -0.45, 0.95) * O, vien, (((v.x + 1) / 2) * KHUNG.w - X0), (((1 - v.y) / 2) * KHUNG.h - Y0), sau], i * 5);
  }
  return o;
}

// Bảng co giãn: lưới cot × hang nút phủ ảnh, tìm độ dời của từng nút sao cho nội suy ra đúng độ dời của mọi đỉnh nhìn thấy, chỗ không có người thì kéo êm theo quanh đó
function giaiLuoi(x, y, ds) {
  const A = new Float64Array(NUT * NUT), R = ds.map(() => new Float64Array(NUT)), I = [0, 0, 0, 0], w = [0, 0, 0, 0];
  for (let i = 0; i < x.length; i++) {
    const u = Math.min(cot - 1.001, Math.max(0, (x[i] / W) * (cot - 1))), v = Math.min(hang - 1.001, Math.max(0, (y[i] / H1) * (hang - 1))), a = u | 0, b = v | 0, p = u - a, q = v - b;
    I[0] = b * cot + a; I[1] = I[0] + 1; I[2] = I[0] + cot; I[3] = I[2] + 1; w[0] = (1 - p) * (1 - q); w[1] = p * (1 - q); w[2] = (1 - p) * q; w[3] = p * q;
    for (let j = 0; j < 4; j++) { for (let k = 0; k < 4; k++) A[I[j] * NUT + I[k]] += w[j] * w[k]; for (let d = 0; d < ds.length; d++) R[d][I[j]] += w[j] * ds[d][i]; }
  }
  const em = (a, b, c, l) => { for (const [i, p] of [[a, 1], [b, -2], [c, 1]]) for (const [j, q] of [[a, 1], [b, -2], [c, 1]]) A[i * NUT + j] += l * p * q; };
  for (let r = 0; r < hang; r++) for (let c = 0; c < cot; c++) { const i = r * cot + c; if (c && c < cot - 1) em(i - 1, i, i + 1, EM); if (r && r < hang - 1) em(i - cot, i, i + cot, EM); A[i * NUT + i] += 1e-3; }
  for (let i = 0; i < NUT; i++) for (let j = 0; j <= i; j++) { let s = A[i * NUT + j]; for (let k = 0; k < j; k++) s -= A[i * NUT + k] * A[j * NUT + k]; A[i * NUT + j] = i === j ? Math.sqrt(s) : s / A[j * NUT + j]; }
  for (const b of R) { for (let i = 0; i < NUT; i++) { let s = b[i]; for (let k = 0; k < i; k++) s -= A[i * NUT + k] * b[k]; b[i] = s / A[i * NUT + i]; } for (let i = NUT - 1; i >= 0; i--) { let s = b[i]; for (let k = i + 1; k < NUT; k++) s -= A[k * NUT + i] * b[k]; b[i] = s / A[i * NUT + i]; } }
  return R;
}
// Đầu chỉ được phóng đều và dời đi, không kéo riêng chiều ngang hay dọc, để mặt không bao giờ bè ra hoặc dài ra. Từ cằm xuống gốc cổ thì chuyển dần sang độ dời thường
function dauDeu(L, X, Y, dau, ds) {
  let n = 0, mx = 0, my = 0, S = 0, cam = 0; dau.forEach((d, i) => { if (d) { n++; mx += X[i]; my += Y[i]; cam = Math.max(cam, Y[i]); } }); mx /= n; my /= n; dau.forEach((d, i) => { if (d) S += (X[i] - mx) ** 2 + (Y[i] - my) ** 2; });
  for (let d = 0; d < ds.length; d += 2) {
    let tx = 0, ty = 0, k = 0; dau.forEach((c, i) => { if (c) { tx += ds[d][i] / n; ty += ds[d + 1][i] / n; } }); dau.forEach((c, i) => { if (c) k += ((X[i] - mx) * (ds[d][i] - tx) + (Y[i] - my) * (ds[d + 1][i] - ty)) / S; });
    for (let i = 0; i < NUT; i++) { const x = ((i % cot) / (cot - 1)) * W, y = (Math.floor(i / cot) / (hang - 1)) * H1, t = 1 - ss(y, cam - 10, cam + 90); if (t) { L[d][i] = lerp(L[d][i], tx + k * (x - mx), t); L[d + 1][i] = lerp(L[d + 1][i], ty + k * (y - my), t); } }
  }
  return L;
}
const cho = (C, q) => { const n = C.sau.length, o = [new Float32Array(n), new Float32Array(n)]; for (let i = 0; i < n; i++) { o[0][i] = C.u[i * 2] * KHUNG.RONG + KHUNG.x + KHUNG.X0 - X0; o[1][i] = C.u[i * 2 + 1] * KHUNG.H + KHUNG.y[q] - Y0; if (q === 2 || q === 3) o[0][i] += (q === 2 ? -1 : 1) * KHUNG.chan[0] * ss(o[1][i], KHUNG.chan[1], KHUNG.chan[2]); } return o; }; // nhìn ngang: cẳng chân dời y như ghep.py

for (const sex of ['nam', 'nu']) {
  const b = body(unpack(new Uint8Array(gunzipSync(readFileSync(`${G}nguoi-${sex}.bin.gz`))))), { nhom } = b.nen(), n = nhom.length;
  for (const m of MAU[sex]) {
    if (process.argv[2] && !process.argv[2].split(',').includes(`${sex}-${m[0]}`)) continue;
    const M = dangMau(sex, m, KHUNG.cm[sex]), D = b.dung(M), gia = M.age > 60, bo = sex === 'nam' ? (gia ? 4 : 5) : 9, F = b.faces.filter((_, i, L) => nhom[L[i - (i % 3)]] !== bo), S = new Float32Array(n * 32), [y0, y1] = vungCo(M.cm / 100, D.co);
    for (let i = 0; i < n; i++) S.set([nhom[i] > 3 ? -0.4 : 1 - ss(D.P[i * 3 + 1], y0, y1), D.P[i * 3 + 1] / (M.cm * 0.0072)], i * 32);
    KHUNG.goc.forEach((_, q) => { const o = toSang(D, nhom, q); for (let i = 0; i < n; i++) S.set(o.subarray(i * 5, i * 5 + 5), i * 32 + 2 + q * 5); }); writeFileSync(`${RA}${sex}-${m[0]}-2d.f32`, Buffer.from(S.buffer));
    // Từng số đo to thêm (tỉ lệ e) thì mỗi đỉnh dời đi đâu
    const thu = DO.flatMap((k) => [1, -1].map((d) => b.dung(khac(M, k, KHOI.includes(k) ? d : d * B)))), lech = [];
    const goc = KHUNG.goc.map((_, q) => {
      const C = chieu(D, q), Z = doSau(C, F), [x, y] = cho(C, q), thay = (C, i, them) => { const u = C.u[i * 2] * BANG[0] | 0, v = C.u[i * 2 + 1] * BANG[1] | 0; return C.sau[i] < (Z[Math.min(BANG[1] - 1, Math.max(0, v)) * BANG[0] + Math.min(BANG[0] - 1, Math.max(0, u))] ?? 99) + them; };
      const co = [...Array(n).keys()].filter((i) => nhom[i] !== bo && C.nghieng[i] > 0 && thay(C, i, 0.012)), P = thu.map((T) => cho(chieu(T, q), q)), ds = DO.map((k, i) => [P[i * 2], P[i * 2 + 1], KHOI.includes(k) ? 2 : 2 * B]).flatMap(([p, r, l]) => [0, 1].map((c) => Float64Array.from(co, (i) => (p[c][i] - r[c][i]) / l)));
      const X = Float32Array.from(co, (i) => x[i]), Y = Float32Array.from(co, (i) => y[i]), L = dauDeu(giaiLuoi(X, Y, ds), X, Y, co.map((i) => D.P[i * 3 + 1] > D.co[0] + 0.01), ds), s = [], o = new Int8Array(L.length * NUT);
      L.forEach((l, d) => { const hi = Math.max(KHOI.includes(DO[d >> 1]) ? 0.15 : 4, Math.max(...l.map(Math.abs)) / 127); s.push(+hi.toPrecision(4)); l.forEach((v, i) => { o[d * NUT + i] = Math.round(v / hi); }); });
      const noi = (l, i) => { const u = Math.min(cot - 1.001, Math.max(0, (X[i] / W) * (cot - 1))), v = Math.min(hang - 1.001, Math.max(0, (Y[i] / H1) * (hang - 1))), a = u | 0, e = v | 0, p = u - a, r = v - e, j = e * cot + a; return (l[j] * (1 - p) + l[j + 1] * p) * (1 - r) + (l[j + cot] * (1 - p) + l[j + cot + 1] * p) * r; };
      ds.forEach((d, k) => { let e = 0; for (let i = 0; i < X.length; i++) e += (noi(L[k], i) - d[i]) ** 2; (lech[k] ||= []).push(Math.sqrt(e / X.length)); });
      // Thước dây: vòng đo nhìn thấy ở góc này bằng bao nhiêu phần cả vòng, rồi từng đoạn nhìn thấy (14 điểm, trái sang phải): bàn tay che ngang hông thì hông có hai đoạn
      // Tay, chân thì xét cả hai bên (người cân nhau), lấy bên thấy rõ và nằm gần nhãn hơn: góc nào số nào cũng có đường kẻ, đường kẻ không bắt chéo qua lưng
      const vong = {}; for (const k of VONG) { const mot = (lat) => { const r = D.rings[k].pts.map((v, i) => (lat && i % 3 === 0 ? -v : v)), l = r.length / 3, N = r.slice(); let cx = 0, cz = 0; for (let i = 0; i < l; i++) { cx += r[i * 3] / l; cz += r[i * 3 + 2] / l; } for (let i = 0; i < l; i++) { const a = r[i * 3] - cx, c = r[i * 3 + 2] - cz, e = Math.hypot(a, c); N.set([a / e, 0, c / e], i * 3); }
        const Cv = chieu({ P: r, N, M }, q), [vx, vy] = cho(Cv, q), ok = Array.from({ length: l }, (_, i) => Cv.nghieng[i] > -0.25 && thay(Cv, i, 0.03)), doan = []; for (let i = 0; i < l; i++) { if (!ok[i] || ok[(i + l - 1) % l]) continue; const d = []; for (let j = i; ok[j % l]; j++) d.push(j % l); if (vx[d[0]] > vx[d.at(-1)]) d.reverse(); if (d.length > 3) doan.push(d); }
        const dai = (L) => L.reduce((s, i, j) => (j ? s + Math.hypot(...[0, 1, 2].map((c) => r[i * 3 + c] - r[L[j - 1] * 3 + c])) : 0), 0), tong = dai([...Array(l).keys(), 0]); return { vx, vy, doan, phan: doan.reduce((s, d) => s + dai(d), 0) / tong, x: vx.reduce((s, v) => s + v, 0) / l }; };
        const [{ vx, vy, doan, phan }] = (['arm', 'thigh', 'calf'].includes(k) ? [mot(false), mot(true)] : [mot(false)]).sort((a, b) => (b.phan > 0.2) - (a.phan > 0.2) || b.x - a.x); if (phan < 0.12) continue;
        vong[k] = [+phan.toFixed(3), ...doan.sort((a, b) => vx[a[0]] - vx[b[0]]).map((d) => { const E = [0]; for (let i = 1; i < d.length; i++) E.push(E[i - 1] + Math.hypot(vx[d[i]] - vx[d[i - 1]], vy[d[i]] - vy[d[i - 1]])); let j = 0; return Array.from({ length: 14 }, (_, i) => { const e = (E.at(-1) * i) / 13; while (j < E.length - 2 && E[j + 1] < e) j++; const t = (e - E[j]) / (E[j + 1] - E[j] || 1), a = d[j], c = d[j + 1]; return [lerp(vx[a], vx[c], t), lerp(vy[a], vy[c], t)].map(Math.round); }).flat(); })]; }
      return { s, d: Buffer.from(o.buffer).toString('base64'), v: vong };
    });
    writeFileSync(`${WEB}${sex}-${m[0]}.json`, JSON.stringify(goc)); console.log(sex, m[0], 'lệch (px, khi số đo đổi 10%):', DO.map((k, i) => `${k} ${(Math.max(...lech[i * 2], ...lech[i * 2 + 1]) * (KHOI.includes(k) ? 1 : 0.1)).toFixed(1)}`).join(', '));
  }
}
