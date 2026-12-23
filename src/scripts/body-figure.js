// Hình người 2D (nhìn trước + nhìn nghiêng) vẽ bằng SVG từ chỉ số cơ thể, đơn vị cm thật.
// Các vòng (eo, mông, ngực, tay, đùi…) ước tính bằng bảng VONG bên dưới. Có số đo thước dây thì dùng số thật.
// shortcut: hình minh họa tỉ lệ, không phải quét 3D; muốn sát người thật hơn thì cần ảnh hoặc máy đo.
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
// Số đo ước tính (cm) từ giới, chiều cao, cân nặng, % mỡ; số đo thật (waist, hip, neck…) ghi đè.
export function measures({ sex, age = 30, cm, kg, bf, waist, hip, neck, chest, arm, thigh, calf, vai }) {
  const nu = sex === 'nu', m2 = (cm / 100) ** 2, fat = (kg * bf) / 100;
  const FMI = clamp(fat / m2, 1, 22), FFMI = clamp((kg - fat) / m2, 11, 27); // tổ hợp phi thực tế (vd 130 cm, 200 kg, 4% mỡ) không làm hình vỡ
  const B = FMI + FFMI, t = (age - 30) / 10, lech = clamp(bf - estBf({ sex, cm, kg, age }), -15, 15) / 100, e = {}, V = VONG[nu ? 'nu' : 'nam'];
  for (const k in V) { const [a, b, c, d, u, v, g] = V[k]; e[k] = Math.exp(a + b * Math.log(cm / 100) + c * Math.log(B * m2) + d * lech + u * t + v * t * t + g * Math.log(B / 25) ** 2); }
  const got = { waist, hip, neck, chest, arm, thigh, calf, vai }, real = {}, tay = e.arm;
  for (const k in got) if ((real[k] = !!got[k])) e[k] = got[k];
  e.sh = e.vai / 2; e.cangTay *= (e.arm / tay) ** 0.6; // cẳng tay: chỉ để dựng hình, theo bắp tay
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

// Đường cong mượt qua các điểm (Catmull-Rom → Bézier bậc 3)
const pt = (p) => `${p[0].toFixed(2)} ${p[1].toFixed(2)}`;
function spline(P, closed = true) {
  const n = P.length, g = (i) => (closed ? P[(i + n) % n] : P[clamp(i, 0, n - 1)]);
  let d = `M${pt(P[0])}`;
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const p0 = g(i - 1), p1 = g(i), p2 = g(i + 1), p3 = g(i + 2);
    d += `C${pt([p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6])} ${pt([p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6])} ${pt(p2)}`;
  }
  return d + (closed ? 'Z' : '');
}
const mirror = (P) => P.map(([x, y]) => [-x, y]);

const FEET = 212; // mặt đất: người cao hơn thì đỉnh đầu cao hơn trên hình
// Nhìn trước: thân + chân (1 đường), tay, đầu. Trả về các đường SVG và vị trí để ghi số đo.
function front(M) {
  const top = FEET - M.cm, y = (f) => top + f * M.cm, r = (c) => c / (2 * PI);
  const kw = M.nu ? clamp(0.68 + 0.015 * (M.FMI - 6), 0.62, 0.95) : clamp(0.72 + 0.02 * (M.FMI - 4), 0.65, 1);
  const W = M.waist / (PI * (1 + kw)), H = M.hip / (PI * (M.nu ? 1.75 : 1.8)), C = M.chest / (PI * 1.7), N = r(M.neck) * 0.9, S = M.sh;
  const tR = r(M.thigh), kR = r(M.thigh * 0.66), cR = r(M.calf), aR = 3.3 + M.FMI * 0.04;
  const belly = M.nu ? lerp(W, H, 0.55) : Math.max(W * 1.02, lerp(W, H, 0.4));
  const legC = Math.max(tR + 0.4, H - tR * 0.95), midC = legC * 0.93, kneeC = Math.max(kR + 1.2, legC * 0.74), calfC = kneeC * 0.96, ankC = Math.max(aR + 1.4, kneeC * 0.78);
  const outer = [[N, y(0.133)], [N * 1.12, y(0.152)], [lerp(N, S, 0.62), y(0.165)], [S * 0.95, y(0.18)], [S * 0.98, y(0.205)], [C * 1.04, y(0.24)], [C * (M.nu ? 1.01 : 1), y(0.275)], [lerp(C, W, 0.5), y(0.32)], [W, y(0.39)], [belly, y(0.44)], [H, y(0.5)],
    [legC + tR, y(0.56)], [midC + r(M.thigh * 0.86), y(0.63)], [kneeC + kR, y(0.715)], [calfC + cR, y(0.79)], [ankC + aR * 1.05, y(0.94)], [ankC + aR + 1.6, y(0.985)], [ankC + aR + 1.2, y(1)]];
  const inner = [[ankC - aR - 0.4, y(1)], [ankC - aR, y(0.95)], [calfC - cR * 0.85, y(0.8)], [kneeC - kR, y(0.715)], [Math.max(0.35, midC - r(M.thigh * 0.86)), y(0.63)], [Math.max(0.35, legC - tR), y(0.548)]];
  const body = spline([...outer, ...inner, [0, y(0.528)], ...mirror(inner).reverse(), ...mirror(outer).reverse()]);
  // Tay thả hai bên, không cắm vào thân: khuỷu ngoài eo, cổ tay ngoài hông
  const capR = r(M.arm) * 1.12, armR = r(M.arm), elR = armR * 0.82, foR = armR * 0.86, wrR = 2.5 + M.FMI * 0.05;
  const ax = S - capR * 0.82, ux = Math.max(lerp(ax, ax + 1.5, 0.5), C * 1.04 + armR + 0.5), ex = Math.max(ux + 0.4, W + elR + 1.2), wx = Math.max(ex + 0.5, H + wrR + 1.4), fx = lerp(ex, wx, 0.3);
  const arm = [[ax - capR * 0.2, y(0.172)], [ax + capR * 0.75, y(0.185)], [ax + capR, y(0.215)], [ux + armR, y(0.28)], [ex + elR, y(0.385)], [fx + foR, y(0.42)], [wx + wrR, y(0.49)], [wx + wrR * 1.25, y(0.535)], [wx + 0.3, y(0.578)], [wx - wrR * 1.1, y(0.535)], [wx - wrR, y(0.49)], [fx - foR, y(0.42)], [ex - elR, y(0.385)], [ux - armR, y(0.285)], [C * 1.04 + 0.2, y(0.242)], [ax - capR * 0.7, y(0.2)]];
  const hx = (M.nu ? 6.5 : 7.1) + M.FMI * 0.06, hy = M.cm * 0.066;
  const head = `M${-hx} ${y(0.066)}a${hx} ${hy} 0 1 0 ${2 * hx} 0a${hx} ${hy} 0 1 0 ${-2 * hx} 0Z`;
  const hairR = M.nu
    ? [[0, y(-0.007)], [hx * 0.75, y(0.003)], [hx + 1.1, y(0.04)], [hx + 1.6, y(0.1)], [hx + 2.2, y(0.168)], [hx + 0.2, y(0.172)], [hx - 0.5, y(0.11)], [hx - 0.9, y(0.05)], [hx * 0.35, y(0.022)]]
    : [[0, y(-0.005)], [hx * 0.8, y(0.006)], [hx + 0.35, y(0.04)], [hx + 0.1, y(0.062)], [hx - 0.7, y(0.05)], [hx * 0.4, y(0.024)]];
  const hair = spline([...hairR, [0, y(M.nu ? 0.017 : 0.021)], ...mirror(hairR).reverse()]);
  // Đường cơ: hiện dần khi ít mỡ (nam dưới ~19%, nữ dưới ~26%), đậm hơn khi nhiều cơ. Rốn luôn có; ngấn bụng khi nhiều mỡ.
  const lean = M.nu ? clamp((26 - M.bf) / 8, 0, 1) : clamp((19 - M.bf) / 8, 0, 1), mf = clamp((M.FFMI - (M.nu ? 14 : 17)) / 4, 0.35, 1);
  const aw = clamp(W * 0.5, 5.5, 9), q = (x1, y1, cx, cy, x2, y2) => `M${x1.toFixed(2)} ${y1.toFixed(2)}Q${cx.toFixed(2)} ${cy.toFixed(2)} ${x2.toFixed(2)} ${y2.toFixed(2)}`;
  const both = (f) => f(1) + f(-1), abO = lean * mf * (M.nu ? 0.55 : 0.9), pecO = M.nu ? 0.4 : clamp(lean * 0.6 + (M.FFMI - 18) / 6, 0.12, 0.8);
  const lines = [
    [pecO, both((k) => M.nu ? q(k * C * 0.88, y(0.245), k * C * 0.55, y(0.322), k * 1.2, y(0.29)) : q(k * C * 0.86, y(0.255), k * C * 0.42, y(0.312), 0, y(0.292)))],
    [abO, `M0 ${y(0.305).toFixed(2)}L0 ${y(0.47).toFixed(2)}` + [0.338, 0.373, 0.408].map((f, i) => q(-aw * (0.92 - i * 0.04), y(f), 0, y(f) + 0.9, aw * (0.92 - i * 0.04), y(f))).join('')],
    [abO * 0.8, both((k) => q(k * aw, y(0.305), k * aw * 1.12, y(0.39), k * aw * 0.7, y(0.475)))],
    [lean * 0.7, both((k) => q(k * W * 0.86, y(0.44), k * W * 0.45, y(0.49), k * 1.3, y(0.518)))],
    [lean * mf * 0.6, both((k) => q(k * (legC - tR * 0.15), y(0.6), k * (legC - tR * 0.75), y(0.665), k * (legC - tR * 0.3), y(0.705)) + q(k * (legC + tR * 0.6), y(0.565), k * (legC + tR * 0.78), y(0.635), k * (legC + tR * 0.35), y(0.7)))],
    [clamp((M.FMI - (M.nu ? 10 : 7.5)) / 5, 0, 0.6), q(-W * 0.82, y(0.452), 0, y(0.478), W * 0.82, y(0.452))],
  ].filter(([o]) => o > 0.03).map(([o, d]) => [o.toFixed(2), d]);
  const navel = [0, y(0.418)];
  return { body, arms: [spline(arm), spline(mirror(arm))], head, hair, lines, navel, marks: { chest: [C, y(0.27)], waist: [W, y(0.39)], hip: [H, y(0.5)], thigh: [legC + tR, y(0.58)] }, top };
}

// Nhìn nghiêng (mặt quay sang phải): thân + chân, tay, đầu có mũi
function side(M) {
  const top = FEET - M.cm, y = (f) => top + f * M.cm, r = (c) => c / (2 * PI);
  const kw = M.nu ? clamp(0.68 + 0.015 * (M.FMI - 6), 0.62, 0.95) : clamp(0.72 + 0.02 * (M.FMI - 4), 0.65, 1);
  const W = M.waist / (PI * (1 + kw)), H = M.hip / (PI * (M.nu ? 1.75 : 1.8)), C = M.chest / (PI * 1.7), N = r(M.neck);
  const cD = 2 * C * 0.7, wD = 2 * W * kw, hD = 2 * H * (M.nu ? 0.75 : 0.8), tR = r(M.thigh), kR = r(M.thigh * 0.66), cR = r(M.calf), aR = 3.3;
  const bust = M.nu ? 2.2 + M.FMI * 0.22 : M.FMI * 0.08, sag = Math.max(0, M.FMI - (M.nu ? 7 : 4)) * (M.nu ? 0.3 : 0.45);
  const frontE = [[N * 0.95, y(0.14)], [N * 1.05, y(0.165)], [cD * 0.5, y(0.215)], [cD * 0.55 + bust, y(0.27)], [lerp(cD * 0.5, wD * 0.55, 0.5) + bust * 0.3, y(0.315)], [wD * 0.55, y(0.385)], [wD * 0.55 + sag, y(0.435)], [hD * 0.38 + sag * 0.4, y(0.5)], [tR * 1.05, y(0.58)], [kR * 1.05, y(0.71)], [cR * 0.72, y(0.8)], [aR, y(0.94)], [aR + M.cm * 0.1, y(0.985)], [aR + M.cm * 0.1, y(1)]];
  const backE = [[-aR * 1.4, y(1)], [-aR * 1.25, y(0.95)], [-cR * 1.25, y(0.8)], [-kR * 0.95, y(0.715)], [-tR * 1.05, y(0.62)], [-hD * 0.5, y(0.545)], [-hD * 0.62, y(0.485)], [-wD * 0.42, y(0.38)], [-cD * 0.5, y(0.245)], [-N * 1.15, y(0.165)], [-N, y(0.14)]];
  const body = spline([...frontE, ...backE]);
  const armR = r(M.arm) * 0.9, sx = -cD * 0.14;
  const arm = spline([[sx - armR * 1.05, y(0.19)], [sx + armR * 1.1, y(0.19)], [sx + armR * 1.05, y(0.27)], [sx + 0.6 + armR * 0.85, y(0.385)], [sx + 1.6 + armR * 0.75, y(0.45)], [sx + 2.2 + 2.6, y(0.49)], [sx + 2.6 + 3, y(0.54)], [sx + 2.4, y(0.575)], [sx + 2.2 - 2.6, y(0.5)], [sx + 1.4 - armR * 0.75, y(0.44)], [sx + 0.4 - armR * 0.85, y(0.385)], [sx - armR, y(0.27)]]);
  const hx = M.cm * 0.058, hy = M.cm * 0.066, cx = 1.2, cy = y(0.066);
  const head = spline([...[-90, -45, 0].map((a) => [cx + hx * Math.cos((a * PI) / 180), cy + hy * Math.sin((a * PI) / 180)]), [cx + hx + 1.4, cy + hy * 0.18], [cx + hx * 0.92, cy + hy * 0.42], [cx + hx * 0.55, cy + hy * 0.92], [cx - hx * 0.1, cy + hy], ...[135, 180, 225].map((a) => [cx + hx * Math.cos((a * PI) / 180), cy + hy * Math.sin((a * PI) / 180)])]);
  const H2 = (a, b) => [cx + hx * a, cy + hy * b];
  const hair = spline(M.nu
    ? [H2(0.45, -1.06), H2(-0.5, -1.02), H2(-1.1, -0.45), H2(-1.18, 0.4), H2(-1.05, 1.35), H2(-0.55, 1.4), H2(-0.35, 0.55), H2(-0.1, 0.05), H2(0.25, -0.35), H2(0.75, -0.7)]
    : [H2(0.55, -1.05), H2(-0.45, -1.04), H2(-1.06, -0.5), H2(-1.06, 0.15), H2(-0.7, 0.2), H2(-0.35, -0.15), H2(0.2, -0.55), H2(0.8, -0.72)]);
  return { body, arm, head, hair };
}

const fmt = (n) => String(Math.round(n));
const LAB = { chest: 'Ngực', waist: 'Eo', hip: 'Mông', thigh: 'Đùi' };
// SVG đầy đủ: hình hiện tại (có thể đang chuyển dần sang mục tiêu), đường mục tiêu nét đứt, số đo vòng.
// id: tiền tố cho gradient/clipPath (mỗi trang chỉ có 1 hình nên mặc định 'bf').
export function bodySVG(M, G, { ghost = true, label = true, bare = false, id = 'bf' } = {}) {
  const F = front(M), Sd = side(M), off = 92, gf = G && ghost ? front(G) : null, gs = G && ghost ? side(G) : null;
  const top = Math.min(F.top, G ? FEET - G.cm : F.top) - 10, fatA = clamp((M.FMI - (M.nu ? 6 : 3.5)) / 12, 0, 0.55).toFixed(2);
  const frontShapes = [F.body, ...F.arms, F.head], sideShapes = [Sd.body, Sd.head];
  const shapes = (list, cls = '') => list.map((d) => `<path${cls} d="${d}"/>`).join('');
  const lab = label ? Object.keys(LAB).map((k) => {
    const [x, yy] = F.marks[k], X = (x + 0.9).toFixed(1), Y = yy.toFixed(1);
    return `<g class="bf-lab"><path d="M${X} ${Y}H40"/><circle cx="${X}" cy="${Y}" r="1"/><text x="41.5" y="${(yy - 0.6).toFixed(1)}">${LAB[k]}</text><text class="v" x="41.5" y="${(yy + 4).toFixed(1)}">${M.real[k] ? '' : '~'}${fmt(M[k])}<tspan> cm</tspan></text></g>`;
  }).join('') : '';
  return `<svg viewBox="-46 ${top.toFixed(1)} 196 ${(FEET - top + 14).toFixed(1)}" class="bf-svg" role="img" aria-label="Hình minh họa dáng người nhìn trước và nhìn nghiêng theo chỉ số đã nhập">
<defs>
<linearGradient id="${id}F" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--accent)" stop-opacity=".42"/><stop offset=".55" stop-color="var(--accent)" stop-opacity=".2"/><stop offset="1" stop-color="var(--accent)" stop-opacity=".08"/></linearGradient>
<radialGradient id="${id}Fat" cx=".5" cy="${M.nu ? '.5' : '.43'}" r="${M.nu ? '.36' : '.3'}"><stop offset="0" stop-color="var(--warn)" stop-opacity="${fatA}"/><stop offset="1" stop-color="var(--warn)" stop-opacity="0"/></radialGradient>
<linearGradient id="${id}Sw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--accent)" stop-opacity="0"/><stop offset=".85" stop-color="var(--accent)" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity=".9"/></linearGradient>
<filter id="${id}Glow" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="1.3"/></filter>
<clipPath id="${id}Clip">${shapes(frontShapes)}<g transform="translate(${off} 0)">${shapes(sideShapes)}<path d="${Sd.arm}"/></g></clipPath>
</defs>
<g class="bf-floor"><ellipse cx="0" cy="${FEET + 0.8}" rx="${(M.sh + 6).toFixed(1)}" ry="2.4"/><ellipse cx="${off}" cy="${FEET + 0.8}" rx="20" ry="2.2"/></g>
<g class="bf-glow" filter="url(#${id}Glow)">${shapes([F.body, F.head])}<g transform="translate(${off} 0)">${shapes(sideShapes)}</g></g>
<g class="bf-fig">${shapes(F.arms)}<path d="${F.body}"/><path d="${F.head}"/><path class="bf-hair" d="${F.hair}"/></g>
<g class="bf-def">${F.lines.map(([o, d]) => `<path d="${d}" style="opacity:${o}"/>`).join('')}<ellipse cx="0" cy="${F.navel[1].toFixed(2)}" rx=".55" ry=".8"/></g>
<g class="bf-fig">
<g transform="translate(${off} 0)"><path d="${Sd.body}"/><path d="${Sd.head}"/><path class="bf-hair" d="${Sd.hair}"/><path class="bf-arm" d="${Sd.arm}"/></g></g>
<g clip-path="url(#${id}Clip)">
<path d="${F.body}" fill="url(#${id}Fat)"/><path d="${Sd.body}" fill="url(#${id}Fat)" transform="translate(${off} 0)"/>
<rect class="bf-sweep" x="-46" y="${(F.top - 22).toFixed(1)}" width="196" height="22" fill="url(#${id}Sw)"/></g>
${gf ? `<g class="bf-ghost"><path d="${gf.body}"/><path d="${gs.body}" transform="translate(${off} 0)"/></g>` : ''}
${lab}
${bare ? '' : `<text class="bf-cap" x="0" y="${FEET + 9}">NHÌN TRƯỚC</text><text class="bf-cap" x="${off}" y="${FEET + 9}">NHÌN NGHIÊNG</text>
<g class="bf-h"><path d="M-40 ${F.top.toFixed(1)}h6M-37 ${F.top.toFixed(1)}V${FEET}M-40 ${FEET}h6"/><text x="-35" y="${(F.top + M.cm / 2).toFixed(1)}" transform="rotate(-90 -35 ${(F.top + M.cm / 2).toFixed(1)})">${fmt(M.cm)} cm</text></g>`}
</svg>`;
}

// Dáng mẫu: [mã ảnh vẽ, tên trên nút (trống: không có nút, chỉ để pha hình), BMI, % mỡ (0: ước tính), tỉ lệ chỉnh thêm vài vòng, tuổi]. Mỗi dáng một ảnh vẽ public/assets/3d/ve/<giới>-<mã>.webp: đổi số ở đây thì phải dựng khung và vẽ lại ảnh đó
export const MAU = {
  nam: [['gay', 'Gầy', 17.5, 10], ['skinnyfat', 'Skinny fat', 21, 27, { waist: 1.05 }], ['candoi', 'Cân đối', 22.3, 15], ['vshape', 'V-shape', 25.8, 11, { vai: 1.12, chest: 1.1, waist: 0.92, arm: 1.13, thigh: 1.05, calf: 1.03 }], ['docon', 'Đô con', 29.5, 15, { vai: 1.1, chest: 1.1, waist: 0.94, arm: 1.17, thigh: 1.07 }], ['beophi', 'Béo phì', 38.5, 40], ['thuong', '', 23.5, 0], ['thuacan', '', 28.5, 30], ['gia', '', 22.1, 0, null, 75], ['giabeo', '', 31, 0, null, 72]],
  nu: [['gay', 'Gầy', 17.5, 19], ['skinnyfat', 'Skinny fat', 21, 34, { waist: 1.08, arm: 1.03 }], ['candoi', 'Cân đối', 20.8, 24], ['sanchac', 'Săn chắc', 22, 19, { waist: 0.95 }], ['dongho', 'Đồng hồ cát', 21.5, 25, { waist: 0.89, hip: 1.07, chest: 1.04 }], ['beophi', 'Béo phì', 36, 46], ['thuong', '', 22.5, 0], ['thuacan', '', 27.5, 38], ['gia', '', 22.5, 0, null, 70], ['giabeo', '', 31, 0, null, 70]],
};
export const dangMau = (sex, [, , b, bf, x, age = 30], cm) => { const d = { sex, cm, age, kg: b * (cm / 100) ** 2 }, M = measures({ ...d, bf: bf || estBf(d) }); return Object.assign(x ? measures({ ...d, bf: M.bf, ...Object.fromEntries(Object.entries(x).map(([k, v]) => [k, M[k] * v])) }) : M, { real: {} }); };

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
  ok(bodySVG(nam.M, nam.G).includes('<svg'), 'vẽ được SVG');
  const thieu = plan({ sex: 'nu', age: 30, cm: 160, kg: 70, bf: 60, act: 1.2, goal: 'giam' });
  ok(thieu.g.kg >= 18.5 * 1.6 ** 2 - 0.1, 'mục tiêu không dưới BMI 18,5');
  const it = plan({ sex: 'nam', age: 30, cm: 170, kg: 70, bf: 10, act: 1.375, goal: 'giam' });
  ok(it.goal === 'giu' && Math.abs(it.e.kcal - it.e.td) < 1, 'đã ít mỡ thì ăn duy trì');
  const lech = plan({ sex: 'nu', age: 80, cm: 130, kg: 35, act: 1.2, goal: 'giam' });
  ok(lech.weeks === null || lech.e.kcal < lech.e.td, 'không bịa số tuần khi không thâm hụt');
  const cuc = measures({ sex: 'nam', cm: 130, kg: 200, bf: 4 });
  ok(cuc.sh < 40, 'tổ hợp cực đoan không làm vai vượt khung');
  ok(String(xepNhan([10, 100, 100, 200], 40, 0, 240)) === '10,80,120,200' && String(xepNhan([0, 0, 0], 40, 48, 200)) === '48,88,128', 'nhãn dồn đều hai phía, không vượt mép');
  console.log('body-figure: ok');
}
