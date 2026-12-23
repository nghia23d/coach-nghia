// Kiểm hình người của công cụ Phân tích cơ thể (không cần trình duyệt): vòng đo trên lưới phải đúng số đã nhập, thể tích phải khớp cân nặng, tranh và bảng số của mọi dáng mẫu phải có đủ.
// Chạy trong `npm run kiem-tra`. Sửa body-shape.js, body-figure.js hoặc dựng lại nguoi-*.bin.gz thì chạy lại.
import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { unpack, body, tape, hull, VONG } from './3d/body-shape.js';
import { measures, estBf, MAU, ANH, DO } from '../src/scripts/body-figure.js';
import { KHUNG } from './3d/body-view.js';
const SAI_VONG = 0.5, SAI_THAY = 2, THE_TICH = [0.84, 1.18]; // cm; tỉ lệ thể tích thân (không tính tóc) / thể tích suy từ cân nặng và % mỡ (mỡ 0,90 kg/lít, phần còn lại 1,10)

const theTich = (P, F, noi) => {
  let v = 0;
  for (let i = 0; i < F.length; i += 3) { const [A, B, C] = [noi[F[i]] * 3, noi[F[i + 1]] * 3, noi[F[i + 2]] * 3]; v += P[A] * (P[B + 1] * P[C + 2] - P[B + 2] * P[C + 1]) + P[A + 1] * (P[B + 2] * P[C] - P[B] * P[C + 2]) + P[A + 2] * (P[B] * P[C + 1] - P[B + 1] * P[C]); }
  return (Math.abs(v) / 6) * 1000;
};
// Quấn thước quanh lưới đang hiện (da lẫn vải): từ tâm vòng đo bắn tia trong mặt phẳng của nó, lấy điểm chạm đầu tiên ở mặt quay ra ngoài (mặt trong cánh tay ép vào sườn thì bỏ qua). Không đo bắp tay kiểu này: tia chạm sườn trước
const quan = (P, F, vong) => {
  const { n, c } = hull(vong), l = Math.hypot(n[1], n[2]) || 1, u = [0, n[2] / l, -n[1] / l], v = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]], TIA = 180, r = new Float64Array(TIA).fill(9), dot = (o, w) => (P[o] - c[0]) * w[0] + (P[o + 1] - c[1]) * w[1] + (P[o + 2] - c[2]) * w[2];
  for (let t = 0; t < F.length; t += 3) {
    const Q = [0, 1, 2].map((i) => F[t + i] * 3), h = Q.map((o) => dot(o, n)); if (h.every((x) => x > 0) || h.every((x) => x <= 0)) continue;
    const [a, b] = [0, 1, 2].filter((i) => h[i] > 0 !== h[(i + 1) % 3] > 0).map((i) => { const j = (i + 1) % 3, k = h[i] / (h[i] - h[j]); return [u, v].map((w) => dot(Q[i], w) * (1 - k) + dot(Q[j], w) * k); });
    const [A, B, C] = Q, m = [0, 1, 2].map((i) => { const j = (i + 1) % 3, k = (i + 2) % 3; return (P[B + j] - P[A + j]) * (P[C + k] - P[A + k]) - (P[B + k] - P[A + k]) * (P[C + j] - P[A + j]); }), [mu, mv] = [u, v].map((w) => m[0] * w[0] + m[1] * w[1] + m[2] * w[2]);
    for (let i = 0; i < TIA; i++) { const x = Math.cos((i * 2 * Math.PI) / TIA), y = Math.sin((i * 2 * Math.PI) / TIA); if (mu * x + mv * y <= 0) continue; const p = x * a[1] - y * a[0], q = x * b[1] - y * b[0]; if (p > 0 === q > 0) continue; const k = p / (p - q), s = (a[0] + (b[0] - a[0]) * k) * x + (a[1] + (b[1] - a[1]) * k) * y; if (s > 0 && s < r[i]) r[i] = s; }
  }
  return tape(Float64Array.from([...r].flatMap((s, i) => { const x = s * Math.cos((i * 2 * Math.PI) / TIA), y = s * Math.sin((i * 2 * Math.PI) / TIA); return [0, 1, 2].map((k) => c[k] + u[k] * x + v[k] * y); }))) * 100;
};
let loi = 0, dem = 0, lon = 0, lonT = 0, tl = [9, 0];
for (const sex of ['nam', 'nu']) {
  const nguoi = body(unpack(new Uint8Array(gunzipSync(readFileSync(new URL(`./3d/nguoi-${sex}.bin.gz`, import.meta.url)))))), than = nguoi.F0.subarray(0, nguoi.meta.nhom[1][0] + nguoi.meta.nhom[1][1]), hien = nguoi.faces.subarray(0, nguoi.nhom[1][0] + nguoi.nhom[1][1]), nu = sex === 'nu';
  const thu = [];
  for (const cm of nu ? [150, 158, 168] : [160, 170, 184]) for (const b of [17, 20, 23, 27, 32, 38, 45]) for (const [d, age] of [[-5, 30], [0, 30], [5, 30], [0, 75]]) { const kg = b * (cm / 100) ** 2; thu.push([`${age} tuổi, ${cm} cm, BMI ${b}, mỡ ${d}`, { age, cm, kg, bf: Math.max(nu ? 14 : 6, estBf({ sex, cm, kg, age }) + d) }, true]); }
  // Người dùng tự nhập số đo lệch hẳn mức trung bình: vẫn phải ra đúng số đó
  const c = nu ? { cm: 160, kg: 56, bf: 26 } : { cm: 172, kg: 72, bf: 18 };
  for (const x of nu ? [{ arm: 22 }, { arm: 38 }, { waist: 60, hip: 104 }, { waist: 88, hip: 92 }, { chest: 104 }, { thigh: 66, calf: 42 }, { neck: 28, calf: 29 }] : [{ arm: 25 }, { arm: 44, chest: 116, waist: 76 }, { waist: 104 }, { neck: 46 }, { hip: 112, thigh: 70 }, { thigh: 46, calf: 31 }, { calf: 46 }]) thu.push([JSON.stringify(x), { ...c, ...x }, false]);
  for (const [ten, d, can] of thu) {
    const M = measures({ sex, ...d }), o = nguoi.shape(M), sai = Math.max(...VONG.map((k) => Math.abs(tape(o.rings[k].pts) * 100 - M[k]))), v = theTich(o.V, than, nguoi.noi) / (M.kg * (M.bf / 90 + (100 - M.bf) / 110)), thay = VONG.filter((k) => k !== 'arm').map((k) => [k, quan(o.P, hien, o.rings[k].pts) - M[k]]).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]))[0];
    dem++; lon = Math.max(lon, sai); lonT = Math.max(lonT, Math.abs(thay[1])); if (can) tl = [Math.min(tl[0], v), Math.max(tl[1], v)];
    if (sai > SAI_VONG || Math.abs(thay[1]) > SAI_THAY || (can && (v < THE_TICH[0] || v > THE_TICH[1]))) { loi++; console.log(`  ✗ ${sex} ${ten}: vòng lệch ${sai.toFixed(2)} cm, quấn thước ngoài quần áo lệch ${thay[1].toFixed(1)} cm ở ${thay[0]}, thể tích ${v.toFixed(2)}`); }
  }
}
// Tranh web đang dùng: sáu góc mỗi dáng, bảng co giãn đúng số cột, số nút mà body-2d.js đọc
for (const sex in MAU) for (const [ma] of MAU[sex]) {
  const goc = new URL(`../public/assets/nguoi/${sex}-${ma}`, import.meta.url).pathname, so = existsSync(`${goc}.json`) ? JSON.parse(readFileSync(`${goc}.json`)) : [], thieu = KHUNG.duoi.filter((q) => !existsSync(`${goc}${q}.webp`)), cot = 2 * (DO.length + 1);
  if (thieu.length || so.length !== KHUNG.duoi.length || so.some((g) => g.s.length !== cot || Buffer.from(g.d, 'base64').length !== cot * ANH.cot * ANH.hang)) { loi++; console.log(`  ✗ ${sex}-${ma}: thiếu tranh ${thieu.join(' ') || 'không'}, hoặc bảng số cũ: chạy lại tools/3d/ve/xuat.mjs, ghep.py`); }
}
console.log(`Dáng người: ${dem} dáng, vòng lệch nhiều nhất ${lon.toFixed(2)} cm (quấn thước ngoài quần áo: ${lonT.toFixed(1)}), thể tích so với cân nặng ${tl.map((x) => x.toFixed(2)).join('–')}${loi ? `, ${loi} LỖI` : ', đạt'}`);
process.exitCode = loi ? 1 : 0;
