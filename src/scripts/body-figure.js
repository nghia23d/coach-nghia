// Số đo cơ thể, dáng mẫu và dáng mục tiêu cho công cụ phân tích cơ thể. Phần vẽ người ở body-2d.js.
// Các vòng (eo, mông, ngực, tay, đùi…) ước tính bằng bảng VONG bên dưới. Có số đo thước dây thì dùng số thật.
// shortcut: vòng đo là ước tính theo người thật cùng chiều cao, cân nặng; muốn sát hơn thì nhập số thước dây.
import { bmi, energy } from './calc.js';

const PI = Math.PI;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const r2 = (n) => Math.round(n * 10) / 10;

// % mỡ: công thức Hải quân Mỹ (Hodgdon & Beckett 1984) khi có thước dây; không thì ước tính từ BMI, tuổi, giới (estBf).
export function navyBf({ sex, cm, waist, neck, hip }) {
  if (!waist || !neck || waist <= neck) return null;
  const bf = sex === 'nu'
    ? hip ? 495 / (1.29579 - 0.35004 * Math.log10(waist + hip - neck) + 0.221 * Math.log10(cm)) - 450 : null
    : 495 / (1.0324 - 0.19077 * Math.log10(waist - neck) + 0.15456 * Math.log10(cm)) - 450;
  return bf && isFinite(bf) && bf >= 3 && bf <= 60 ? bf : null;
}
// % mỡ khi chỉ có cân nặng, chiều cao, tuổi: khớp trên 28.876 người đo máy quét DXA (NHANES 1999–2018, CDC Mỹ), hạ 2,3 (nam), 3,3 (nữ) điểm cho cùng mức với máy đo điện trở quen dùng ở phòng tập
const MO = { nam: [21.899, 24.563, -1.425, 0.21, 0.185], nu: [33.069, 25.505, -11.153, 0.254, 0.166] };
export const estBf = ({ sex, cm, kg, age = 30 }) => { const L = Math.log(bmi(kg, cm) / 25), t = (age - 30) / 10, m = MO[sex === 'nu' ? 'nu' : 'nam']; return clamp(m[0] + m[1] * L + m[2] * L * L + m[3] * t + m[4] * t * t, 4, 55); };

// Vòng (cm) = e^(a + b·ln(cao, m) + c·ln(nặng, kg) + d·lệch mỡ + e·t + f·t² + g·ln²(BMI/25)), t = (tuổi - 30)/10, lệch mỡ = (% mỡ đang dùng - estBf)/100.
// Eo, mông, bắp tay khớp trên người 18–80 tuổi của NHANES (eo hơn 40.000 người); ngực, cổ, vai, đùi, bắp chân trên 6.062 người của ANSUR II (quân đội Mỹ, 2012). Cách khớp, sai số: docs/cong-cu-co-the.md.
// Eo đã nhân 0,98 (người Việt trong các khảo sát đã công bố nhỏ eo hơn chừng đó). Không trộn với công thức % mỡ khác: lệch mỡ phải tính từ chính estBf ở trên.
const VONG = {
  nam: { waist: [1.8896, -0.8175, 0.7002, 0.6957, 0.0202, 0, 0], hip: [2.8208, -0.2226, 0.4346, 0.2579, -0.0089, 0.0025, 0.1446], chest: [2.7457, -0.4527, 0.4892, 0.0625, 0.0119, -0.003, 0], arm: [1.2058, -0.7612, 0.6217, -0.3586, -0.0016, -0.0026, -0.1541], thigh: [1.6633, -0.6819, 0.6442, 0.0876, -0.0151, 0, -0.1819], calf: [1.9526, -0.3471, 0.4305, -0.2233, -0.0085, 0, 0], neck: [2.3716, -0.3529, 0.3399, -0.4966, 0.0063, 0, 0], cangTay: [1.8204, -0.1941, 0.3805, -0.7199, -0.0016, -0.0026, 0], vai: [2.4507, -0.2122, 0.3612, -0.1441, 0.0023, -0.0037, 0] },
  nu: { waist: [1.9669, -0.7166, 0.65, 0.2069, 0.0194, 0.0012, 0], hip: [2.7305, -0.3149, 0.4846, 0.2567, -0.0007, 0.0011, 0.0877], chest: [2.6883, -0.5352, 0.505, 0.1805, 0.0143, -0.0025, 0], arm: [1.0233, -0.8545, 0.664, 0.102, 0.0024, -0.0011, -0.0871], thigh: [1.8737, -0.5904, 0.6021, 0.0807, -0.0165, 0, -0.103], calf: [1.9705, -0.2602, 0.4216, -0.1538, -0.0073, 0, 0], neck: [2.3563, -0.2155, 0.2958, -0.4459, 0.006, 0, 0], cangTay: [1.6812, -0.218, 0.3972, -0.5023, 0, 0, 0], vai: [2.3366, -0.2439, 0.3779, -0.0298, -0.001, -0.0012, 0] },
};
// Nam tập lâu năm: ít mỡ hơn mức thường gặp ở cùng cân nặng từ 6 tới 15 điểm thì ngực, đùi, tay to dần và eo nhỏ dần so với bảng VONG, nhiều nhất là chừng này (đo trên 53 người thi đấu thể hình, nguồn ở docs/cong-cu-co-the.md)
const NAC = { arm: 0.036, chest: 0.05, waist: -0.036, hip: 0.044, thigh: 0.06, calf: 0.019 };
// Số đo ước tính (cm) từ giới, chiều cao, cân nặng, % mỡ; số đo thật (waist, hip, neck…) ghi đè. tap = 0: không tính phần NAC (dáng mẫu đã có tỉ lệ chỉnh riêng)
export function measures({ sex, age = 30, cm, kg, bf, waist, hip, neck, chest, arm, thigh, calf, vai }, tap = 1) {
  const nu = sex === 'nu', m2 = (cm / 100) ** 2, fat = (kg * bf) / 100;
  const FMI = clamp(fat / m2, 1, 22), FFMI = clamp((kg - fat) / m2, 11, 27); // tổ hợp phi thực tế (vd 130 cm, 200 kg, 4% mỡ) không làm hình vỡ
  const B = FMI + FFMI, t = (age - 30) / 10, lech = clamp(bf - estBf({ sex, cm, kg, age }), -15, 15) / 100, e = {}, V = VONG[nu ? 'nu' : 'nam'];
  for (const k in V) { const [a, b, c, d, u, v, g] = V[k]; e[k] = Math.exp(a + b * Math.log(cm / 100) + c * Math.log(B * m2) + d * lech + u * t + v * t * t + g * Math.log(B / 25) ** 2) * (1 + (nu ? 0 : tap * (NAC[k] || 0) * clamp((-lech * 100 - 6) / 9, 0, 1))); }
  const got = { waist, hip, neck, chest, arm, thigh, calf, vai }, real = {}, tay = e.arm;
  for (const k in got) if ((real[k] = !!got[k])) e[k] = got[k];
  e.sh = e.vai / 2; e.cangTay *= 0.93 * (e.arm / tay) ** 0.6; // cẳng tay: chỉ để dựng hình, theo bắp tay; thon hơn thống kê một chút, không thì tay nhìn như tay Popeye
  return { ...e, age, cm, kg, bf, FMI, FFMI, nu: nu ? 1 : 0, real };
}

// Dáng mục tiêu tham khảo theo mục tiêu: giảm mỡ giữ cơ, tăng cơ, vừa giảm vừa tăng, giữ dáng.
export function goalBody(d, bf) {
  const nu = d.sex === 'nu', lean = d.kg * (1 - bf / 100);
  const fit = nu ? 24 : 15, floor = nu ? 20 : 11;
  const T = {
    giam: { lean, bf: bf > fit + 1 ? fit : Math.max(floor, bf - 3) },
    tang: { lean: lean + (nu ? 2.5 : 4), bf: Math.max(floor, bf - 1) },
    recomp: { lean: lean + (nu ? 1.5 : 2.5), bf: Math.max(floor, Math.min(bf - 4, bf > fit ? fit + 2 : bf)) },
    giu: { lean: lean + (nu ? 1 : 1.5), bf: Math.max(floor, bf - 2) },
  }[d.goal] || { lean, bf: Math.max(floor, Math.min(bf, fit)) };
  T.bf = Math.min(bf, T.bf); // đã ít mỡ sẵn thì không đặt mục tiêu mỡ cao hơn hiện tại
  // Không đặt đích thiếu cân (BMI < 18,5): nâng cân mục tiêu, % mỡ tính lại theo khối nạc
  const minKg = 18.5 * (d.cm / 100) ** 2;
  if (T.lean / (1 - T.bf / 100) < minKg) T.bf = Math.min(bf, Math.max(0, (1 - T.lean / minKg) * 100));
  const kg = T.lean / (1 - T.bf / 100), fatLoss = Math.max(0, (d.kg * bf) / 100 - (kg * T.bf) / 100), leanGain = Math.max(0, T.lean - lean);
  return { kg: r2(kg), bf: r2(T.bf), fatLoss: r2(fatLoss), leanGain: r2(leanGain) };
}

// Dáng mẫu: [mã ảnh vẽ, tên trên nút (trống: không có nút, chỉ để pha hình), BMI, % mỡ (0: ước tính), tỉ lệ chỉnh thêm vài vòng, tuổi]. Mỗi dáng sáu tranh public/assets/nguoi/<giới>-<mã>*.webp: đổi số ở đây thì phải dựng khung và vẽ lại tranh đó (tools/3d/ve/)
export const MAU = {
  nam: [['gay', 'Gầy', 17.5, 10], ['skinnyfat', 'Skinny fat', 21, 27, { waist: 1.07, arm: 0.96, vai: 0.97 }], ['candoi', 'Cân đối', 22.3, 13, { vai: 1.03, chest: 1.03, arm: 1.05 }], ['vshape', 'V-shape', 25.8, 11, { vai: 1.12, chest: 1.1, waist: 0.92, arm: 1.13, thigh: 1.05, calf: 1.03 }], ['docon', 'Đô con', 32.5, 17, { neck: 1.08, vai: 1.15, chest: 1.1, waist: 0.97, arm: 1.22, thigh: 1.05, calf: 1.1 }], ['beophi', 'Béo phì', 38.5, 40], ['thuong', '', 23.5, 0], ['thuacan', '', 28.5, 30], ['gia', '', 22.1, 0, null, 75], ['giabeo', '', 31, 0, null, 72]],
  nu: [['gay', 'Gầy', 17.5, 19], ['skinnyfat', 'Skinny fat', 21, 34, { waist: 1.12, arm: 0.93, vai: 0.95, thigh: 0.95, calf: 0.95 }], ['candoi', 'Cân đối', 20.8, 24], ['sanchac', 'Săn chắc', 22, 17, { waist: 0.95, vai: 1.08, chest: 1.03, arm: 1.1, thigh: 1.06, calf: 1.06 }], ['dongho', 'Đồng hồ cát', 21.5, 25, { waist: 0.9, hip: 1.05, chest: 1.04, thigh: 1.04 }], ['beophi', 'Béo phì', 36, 46], ['thuong', '', 22.5, 0], ['thuacan', '', 27.5, 38], ['gia', '', 22.5, 0, null, 70], ['giabeo', '', 31, 0, null, 70]],
};
// Ảnh nhân vật: mỗi ảnh là khung x, y, w, h cắt từ khung hình 1164 × 1745 của máy quay (cả người cao chừng 1.436 điểm). cot × hang: lưới nút của bảng co giãn. DO: các số đo làm ảnh co giãn, đúng thứ tự trong bảng. buc: ảnh cái bục nằm từ dòng nào, cao bao nhiêu; cm: chiều cao của dáng mẫu lúc vẽ
export const ANH = { W: 1164, H: 1745, x: 242, y: 14, w: 680, h: 1696, cot: 13, hang: 29, buc: [1425, 320], cm: { nam: 172, nu: 160 } }, DO = ['neck', 'arm', 'chest', 'waist', 'hip', 'thigh', 'calf', 'vai', 'cangTay', 'cm', 'FMI', 'FFMI'];
export const dangMau = (sex, [, , b, bf, x, age = 30], cm) => { const d = { sex, cm, age, kg: b * (cm / 100) ** 2 }, M = measures({ ...d, bf: bf || estBf(d) }, 0); return Object.assign(x ? measures({ ...d, bf: M.bf, ...Object.fromEntries(Object.entries(x).map(([k, v]) => [k, M[k] * v])) }, 0) : M, { real: {}, mau: 1 }); };

// Trộn 2 bộ số đo (để chuyển dần hình)
export const mix = (A, B, t) => { const o = { ...A }; for (const k in A) if (typeof A[k] === 'number' && typeof B[k] === 'number') o[k] = lerp(A[k], B[k], t); return o; };

// Gom một lần cho cả hình và phần phân tích: % mỡ (nguồn), số đo hiện tại, dáng mục tiêu, calo, số tuần ước tính.
export function plan(d) {
  const navy = navyBf(d), bf = d.bf || navy || estBf(d), src = d.bf ? 'nhap' : navy ? 'navy' : 'bmi';
  const M = measures({ ...d, bf }), g = goalBody(d, bf), G = measures({ sex: d.sex, age: d.age, cm: d.cm, kg: g.kg, bf: g.bf });
  // Có số đo thật: dáng mục tiêu giữ đúng tỉ lệ riêng của người đó (vd. eo thật nhỏ hơn ước tính)
  const E = measures({ sex: d.sex, age: d.age, cm: d.cm, kg: d.kg, bf }); // cùng người, chỉ dùng ước tính: để biết số đo thật lệch bao nhiêu
  for (const k in M.real) if (M.real[k]) G[k] *= M[k] / E[k];
  G.cangTay *= M.cangTay / E.cangTay;
  // Đã ít mỡ mà chọn giảm mỡ: ăn duy trì, không khuyên thâm hụt khi dáng mục tiêu không đổi
  const goal = d.goal === 'giam' && g.fatLoss <= 0.3 ? 'giu' : d.goal;
  const e = energy({ ...d, goal, bf: src === 'bmi' ? 0 : bf });
  const def = goal === 'recomp' ? e.td * 0.05 : e.td - e.kcal;
  const fatW = g.fatLoss > 0.3 ? (def > 50 ? (g.fatLoss * 7700) / (def * 7) : Infinity) : 0;
  const leanW = g.leanGain / (d.sex === 'nu' ? 0.12 : 0.22); // người mới: nam ~1 kg cơ/tháng, nữ ~0,5 kg
  const w = Math.max(fatW, leanW);
  // Không có thâm hụt đủ lớn, hoặc mục tiêu không đổi: không đưa ra số tuần
  return { bf, src, M, G, g, e, goal, weeks: isFinite(w) && w > 0.5 ? Math.max(4, Math.round(w)) : null };
}

// Xếp nhãn theo hàng dọc: mỗi nhãn sát chỗ nó chỉ nhất có thể, cách nhau ít nhất `gap`, nằm gọn trong [lo, hi]
export const xepNhan = (Y, gap, lo, hi) => {
  const S = []; // các nhóm nhãn dính nhau: [tổng, số nhãn]
  Y.forEach((y, i) => { S.push([y - i * gap, 1]); while (S.length > 1 && S.at(-2)[0] / S.at(-2)[1] > S.at(-1)[0] / S.at(-1)[1]) { const [s, n] = S.pop(); S.at(-1)[0] += s; S.at(-1)[1] += n; } });
  return S.flatMap(([s, n]) => Array(n).fill(Math.max(lo, Math.min(s / n, hi - (Y.length - 1) * gap)))).map((v, i) => v + i * gap);
};

// Tự kiểm tra nhanh: node src/scripts/body-figure.js
if (typeof process !== 'undefined' && process.argv?.[1]?.endsWith('body-figure.js')) {
  const ok = (c, m) => { if (!c) throw new Error(m); };
  const nam = plan({ sex: 'nam', age: 30, cm: 172, kg: 70, act: 1.375, goal: 'giam', pace: 'vua' });
  ok(nam.M.waist > 75 && nam.M.waist < 90, 'eo nam 172/70 khoảng 80 cm');
  const gia = plan({ sex: 'nam', age: 75, cm: 173, kg: 66, act: 1.2, goal: 'giu' }).M;
  ok(Math.abs(gia.waist - 87) < 1 && gia.waist < gia.hip && gia.waist > plan({ sex: 'nam', age: 30, cm: 173, kg: 66, act: 1.2, goal: 'giu' }).M.waist + 5, 'cùng cân nặng, 75 tuổi eo to hơn 30 tuổi nhưng vẫn nhỏ hơn mông (người thật: 89 và 80)');
  ok(Math.abs(navyBf({ sex: 'nam', cm: 175, waist: 85, neck: 38 }) - 16.9) < 0.2, 'Navy nam 175/85/38 ≈ 16,9%');
  const beo = plan({ sex: 'nam', age: 35, cm: 170, kg: 95, act: 1.2, goal: 'giam', pace: 'vua' });
  ok(beo.g.kg < 95 && beo.weeks > 10, 'người béo: mục tiêu nhẹ hơn, cần nhiều tuần');
  const that = plan({ sex: 'nam', age: 30, cm: 172, kg: 70, waist: 76, neck: 37, act: 1.375, goal: 'giam' });
  ok(that.src === 'navy' && that.M.waist === 76 && that.G.waist <= 76.01, 'số đo thật dùng cho hình và mục tiêu');
  const thieu = plan({ sex: 'nu', age: 30, cm: 160, kg: 70, bf: 60, act: 1.2, goal: 'giam' });
  ok(thieu.g.kg >= 18.5 * 1.6 ** 2 - 0.1, 'mục tiêu không dưới BMI 18,5');
  const it = plan({ sex: 'nam', age: 30, cm: 170, kg: 70, bf: 10, act: 1.375, goal: 'giam' });
  ok(it.goal === 'giu' && Math.abs(it.e.kcal - it.e.td) < 1, 'đã ít mỡ thì ăn duy trì');
  const lech = plan({ sex: 'nu', age: 80, cm: 130, kg: 35, act: 1.2, goal: 'giam' });
  ok(lech.weeks === null || lech.e.kcal < lech.e.td, 'không bịa số tuần khi không thâm hụt');
  const tap = measures({ sex: 'nam', age: 27, cm: 173, kg: 80, bf: 6.65 }), thuong = measures({ sex: 'nam', cm: 172, kg: 70, bf: 15 });
  ok(Math.abs(tap.waist - 78.5) < 1.5 && tap.arm > 36 && tap.chest > 106 && Math.abs(thuong.arm - measures({ sex: 'nam', cm: 172, kg: 70, bf: 15 }, 0).arm) < 0.1, 'nam thi đấu thể hình 173 cm, 80 kg: eo đo được 78,5; người thường không đổi');
  const cuc = measures({ sex: 'nam', cm: 130, kg: 200, bf: 4 });
  ok(cuc.sh < 40, 'tổ hợp cực đoan không làm vai vượt khung');
  ok(String(xepNhan([10, 100, 100, 200], 40, 0, 240)) === '10,80,120,200' && String(xepNhan([0, 0, 0], 40, 48, 200)) === '48,88,128', 'nhãn dồn đều hai phía, không vượt mép');
  console.log('body-figure: ok');
}
