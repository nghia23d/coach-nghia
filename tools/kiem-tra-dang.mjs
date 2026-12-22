// Kiểm hình người 3D bằng Node (không cần trình duyệt): vòng đo trên lưới phải đúng số đã nhập, thể tích phải khớp cân nặng.
// Chạy trong `npm run kiem-tra`. Sửa body-shape.js, body-figure.js hoặc dựng lại nguoi-*.bin.gz thì chạy lại.
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { unpack, body, RINGS } from '../src/scripts/body-shape.js';
import { measures, estBf } from '../src/scripts/body-figure.js';
const SAI_VONG = 0.5, THE_TICH = [0.84, 1.2]; // cm; tỉ lệ thể tích lưới / thể tích suy từ cân nặng và % mỡ (mỡ 0,90 kg/lít, phần còn lại 1,10). Cao mà rất gầy là dày nhất: đầu, bàn tay, bàn chân phóng theo chiều cao, không có vòng đo để thon lại; lưới tính cả tóc (~0,5 lít)

const theTich = (P, q) => {
  let v = 0;
  for (let i = 0; i < q.length; i += 4) for (const [a, b, c] of q[i + 3] === 65535 ? [[q[i], q[i + 1], q[i + 2]]] : [[q[i], q[i + 1], q[i + 2]], [q[i], q[i + 2], q[i + 3]]]) {
    const A = a * 3, B = b * 3, C = c * 3;
    v += P[A] * (P[B + 1] * P[C + 2] - P[B + 2] * P[C + 1]) + P[A + 1] * (P[B + 2] * P[C] - P[B] * P[C + 2]) + P[A + 2] * (P[B] * P[C + 1] - P[B + 1] * P[C]);
  }
  return (Math.abs(v) / 6) * 1000;
};
let loi = 0, dem = 0, lon = 0, tl = [9, 0];
for (const sex of ['nam', 'nu']) {
  const nguoi = body(unpack(new Uint8Array(gunzipSync(readFileSync(new URL(`../public/assets/3d/nguoi-${sex}.bin.gz`, import.meta.url)))))), q = nguoi.get('da.q'), nu = sex === 'nu';
  const thu = [];
  for (const cm of nu ? [150, 158, 168] : [160, 170, 184]) for (const b of [17, 20, 23, 27, 32, 38, 45]) for (const d of [-5, 0, 5]) { const kg = b * (cm / 100) ** 2; thu.push([`${cm} cm BMI ${b} mỡ ${d}`, { cm, kg, bf: Math.max(nu ? 14 : 6, estBf({ sex, cm, kg, age: 30 }) + d) }, true]); }
  // Người dùng tự nhập số đo lệch hẳn mức trung bình: vẫn phải ra đúng số đó
  const c = nu ? { cm: 160, kg: 56, bf: 26 } : { cm: 172, kg: 72, bf: 18 };
  for (const x of nu ? [{ arm: 22 }, { arm: 38 }, { waist: 60, hip: 104 }, { waist: 88, hip: 92 }, { chest: 104 }, { thigh: 66, calf: 42 }, { neck: 28, calf: 29 }] : [{ arm: 25 }, { arm: 44, chest: 116, waist: 76 }, { waist: 104 }, { neck: 46 }, { hip: 112, thigh: 70 }, { thigh: 46, calf: 31 }, { calf: 46 }]) thu.push([JSON.stringify(x), { ...c, ...x }, false]);
  for (const [ten, d, can] of thu) {
    const M = measures({ sex, ...d }), o = nguoi.shape(M, true), sai = Math.max(...RINGS.map(([, m]) => Math.abs(o.S.rings[m].cm - M[m]))), v = theTich(o.full, q) / (M.kg * (M.bf / 90 + (100 - M.bf) / 110));
    dem++; lon = Math.max(lon, sai); if (can) tl = [Math.min(tl[0], v), Math.max(tl[1], v)];
    if (sai > SAI_VONG || (can && (v < THE_TICH[0] || v > THE_TICH[1]))) { loi++; console.log(`  ✗ ${sex} ${ten}: vòng lệch ${sai.toFixed(2)} cm, thể tích ${v.toFixed(2)}`); }
  }
}
console.log(`Hình 3D: ${dem} dáng, vòng lệch nhiều nhất ${lon.toFixed(2)} cm, thể tích so với cân nặng ${tl.map((x) => x.toFixed(2)).join('–')}${loi ? `, ${loi} LỖI` : ', đạt'}`);
process.exitCode = loi ? 1 : 0;
