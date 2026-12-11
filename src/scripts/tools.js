// Công cụ tính: TDEE & macro, BMI & vòng eo, % mỡ (US Navy), 1RM. Tính ngay khi nhập.
// Chỉ số cơ thể (giới, tuổi, cao, nặng) lưu trên máy (localStorage) để điền sẵn ở các công cụ khác.
import { bmi, bmiClass } from './calc.js';

const PROFILE = 'coach-profile', KEYS = ['sex', 'age', 'cm', 'kg'];
// Mức vận động (hệ số thông dụng 1,2–1,9)
export const ACT = { 1.2: 'Ngồi văn phòng, gần như không tập', 1.375: 'Tập nhẹ 1–3 buổi/tuần', 1.55: 'Tập vừa 3–5 buổi/tuần', 1.725: 'Tập nặng 6–7 buổi/tuần', 1.9: 'Lao động nặng hoặc tập 2 lần/ngày' };
const fmt = (n) => Math.round(n).toLocaleString('vi-VN');
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

export function initCalc() {
  const f = document.getElementById('calc'); if (!f) return;
  const out = document.getElementById('calcOut'), tool = f.dataset.tool;
  // Điền sẵn chỉ số đã lưu
  try { const p = JSON.parse(localStorage.getItem(PROFILE) || '{}'); KEYS.forEach((k) => { const i = f.elements[k]; if (!i || !p[k]) return; if (i instanceof RadioNodeList) { const r = [...i].find((x) => x.value === p[k]); if (r) r.checked = true; } else i.value = p[k]; }); } catch {}
  const run = () => {
    if (![...f.querySelectorAll('input[required]')].every((x) => x.checkValidity())) return;
    const d = Object.fromEntries(new FormData(f));
    for (const k in d) if (d[k] !== '' && !isNaN(+d[k]) && k !== 'sex') d[k] = +d[k];
    try { const p = JSON.parse(localStorage.getItem(PROFILE) || '{}'); KEYS.forEach((k) => d[k] !== undefined && d[k] !== '' && (p[k] = d[k])); localStorage.setItem(PROFILE, JSON.stringify(p)); } catch {}
    const res = { tdee, bmi: bmiTool, bodyfat, orm }[tool](d);
    out.replaceChildren(...res.nodes); out.hidden = false;
    document.getElementById('calcCta')?.toggleAttribute('hidden', !res.summary);
    out.dataset.summary = res.summary;
  };
  f.addEventListener('input', run); f.addEventListener('change', run); f.addEventListener('submit', (e) => { e.preventDefault(); run(); });
  document.getElementById('copyRes')?.addEventListener('click', (e) => {
    const t = out.dataset.summary; if (!t) return;
    navigator.clipboard?.writeText(t).then(() => { e.currentTarget.lastChild.textContent = 'Đã chép, dán vào Zalo cho Nghĩa'; });
  });
  run();
}

const stat = (k, v, sub, cls = '') => { const d = el('div', cls); d.append(el('span', '', k), el('b', '', v)); if (sub) d.append(el('i', '', sub)); return d; };
const grid = (...items) => { const g = el('div', 'go-stats'); g.append(...items); return g; };
const note = (t) => el('p', 'go-note', t);
const table = (head, rows, hi) => {
  const t = el('table', 'calc-table'), tr = el('tr'); head.forEach((h) => tr.append(el('th', '', h))); t.append(tr);
  rows.forEach((r, i) => { const x = el('tr', i === hi ? 'on' : ''); r.forEach((c) => x.append(el('td', '', c))); t.append(x); });
  return t;
};

// TDEE & macro. Có % mỡ thì dùng Katch-McArdle, không thì Mifflin-St Jeor.
function tdee(d) {
  const lbm = d.bf ? d.kg * (1 - d.bf / 100) : 0;
  const bmr = lbm ? 370 + 21.6 * lbm : 10 * d.kg + 6.25 * d.cm - 5 * d.age + (d.sex === 'nu' ? -161 : 5);
  const act = +d.act || 1.2, td = bmr * act;
  const pace = { nhe: 0.1, vua: 0.2, nhanh: 0.25 }[d.pace] || 0.2;
  const factor = { giam: 1 - pace, giu: 1, tang: 1.1, recomp: 0.95 }[d.goal] ?? 1;
  const floor = Math.max(d.sex === 'nu' ? 1200 : 1500, bmr);
  let kcal = td * factor; const low = d.goal === 'giam' && kcal < floor; if (low) kcal = floor;
  const ref = lbm ? lbm / 0.8 : bmi(d.kg, d.cm) >= 25 ? 24 * (d.cm / 100) ** 2 : d.kg; // người thừa cân tính đạm theo cân nặng hợp lý
  const pg = Math.round(ref * ({ giam: 2, tang: 1.8, recomp: 2.2 }[d.goal] ?? 1.6));
  const fg = Math.round((kcal * 0.27) / 9), cg = Math.max(0, Math.round((kcal - pg * 4 - fg * 9) / 4));
  const pct = (g, k) => `${Math.round(((g * k) / kcal) * 100)}% calo`;
  const nodes = [
    grid(stat('TDEE mỗi ngày', `${fmt(td)} kcal`, `BMR ${fmt(bmr)} kcal`), stat('Calo mục tiêu', `${fmt(kcal)} kcal`, { giam: `thâm hụt ${Math.round(pace * 100)}%`, giu: 'giữ cân', tang: 'dư 10% để tăng cơ', recomp: 'gần bằng TDEE' }[d.goal], 'main')),
    grid(stat('Đạm · giữ và xây cơ', `${pg} g`, pct(pg, 4)), stat('Tinh bột · năng lượng tập', `${cg} g`, pct(cg, 4)), stat('Chất béo · hormone', `${fg} g`, pct(fg, 9))),
  ];
  if (low) nodes.push(el('p', 'calc-warn', `Calo đã chạm mức tối thiểu an toàn (${fmt(floor)} kcal). Đừng ăn thấp hơn, nên giảm tốc độ hoặc tăng vận động.`));
  if (d.goal === 'giam' && d.target && d.target < d.kg) { const wk = Math.ceil(((d.kg - d.target) * 7700) / ((td - kcal) * 7)); if (isFinite(wk) && wk > 0) nodes.push(note(`Ước tính chạm ${d.target} kg sau khoảng ${wk} tuần nếu giữ đều. Cơ thể thật sẽ chậm dần, đây chỉ là mốc tham khảo.`)); }
  nodes.push(el('h3', 'go-sub', 'Đổi ra đồ ăn quen thuộc'), table(['Món', 'Lượng để đủ đạm cả ngày'], [['Chỉ ăn ức gà chín', `khoảng ${fmt((pg / 31) * 100)} g`], ['Chỉ ăn trứng gà', `khoảng ${Math.round(pg / 6.3)} quả`], ['Kết hợp thực tế', `${fmt(((pg * 0.5) / 31) * 100)} g ức gà + ${Math.round((pg * 0.25) / 6.3)} trứng + ${Math.round((pg * 0.25) / 8)} hũ sữa chua Hy Lạp`]]));
  nodes.push(el('h3', 'go-sub', 'Chia bữa'), table(['Bữa', 'Calo', 'Đạm'], [['Sáng', fmt(kcal * 0.25), `${Math.round(pg * 0.25)} g`], ['Trưa', fmt(kcal * 0.35), `${Math.round(pg * 0.35)} g`], ['Xế', fmt(kcal * 0.1), `${Math.round(pg * 0.1)} g`], ['Tối', fmt(kcal * 0.3), `${Math.round(pg * 0.3)} g`]]));
  nodes.push(el('h3', 'go-sub', 'TDEE theo từng mức vận động'), table(['Mức vận động', 'kcal/ngày'], Object.entries(ACT).map(([k, v]) => [v, fmt(bmr * k)]), Object.keys(ACT).indexOf(String(act))));
  nodes.push(note(`Cách tính: BMR theo ${lbm ? 'Katch-McArdle (dùng khối nạc)' : 'Mifflin-St Jeor'} → nhân hệ số vận động ${act} ra TDEE → ${d.goal === 'giam' ? 'trừ' : d.goal === 'tang' ? 'cộng' : 'giữ'} theo mục tiêu → đạm theo cân nặng → béo 27% calo → tinh bột là phần còn lại. Theo dõi cân trung bình 2–3 tuần rồi chỉnh ±100–200 kcal.`));
  return { nodes, summary: `Chào Nghĩa, mình vừa tính TDEE: ${d.sex === 'nu' ? 'Nữ' : 'Nam'} ${d.age} tuổi, ${d.cm} cm, ${d.kg} kg. TDEE ${fmt(td)} kcal, mục tiêu ${fmt(kcal)} kcal, đạm ${pg} g. Mình muốn được tư vấn thêm.` };
}

function bmiTool(d) {
  const b = bmi(d.kg, d.cm), [c, k] = bmiClass(b), r = d.waist ? d.waist / d.cm : 0;
  const lo = 18.5 * (d.cm / 100) ** 2, hi = 22.9 * (d.cm / 100) ** 2;
  const nodes = [grid(stat('BMI', b.toFixed(1), c, `main ${k}`), stat('Cân nặng hợp lý', `${Math.round(lo)}–${Math.round(hi)} kg`, 'BMI 18,5–22,9 chuẩn châu Á'), ...(r ? [stat('Eo / chiều cao', r.toFixed(2), r < 0.5 ? 'Ổn' : r < 0.6 ? 'Nên giảm vòng eo' : 'Nguy cơ cao', r < 0.5 ? 'ok' : 'warn')] : []))];
  nodes.push(el('h3', 'go-sub', 'Thang BMI cho người châu Á'), table(['BMI', 'Phân loại'], [['Dưới 18,5', 'Thiếu cân'], ['18,5–22,9', 'Bình thường'], ['23–24,9', 'Thừa cân'], ['Từ 25', 'Béo phì']], b < 18.5 ? 0 : b < 23 ? 1 : b < 25 ? 2 : 3));
  nodes.push(note('BMI không phân biệt cơ và mỡ: người tập tạ nhiều cơ có thể bị xếp thừa cân. Xem thêm % mỡ và vòng eo để biết chính xác hơn.'));
  return { nodes, summary: `Chào Nghĩa, BMI của mình ${b.toFixed(1)} (${c}), ${d.cm} cm, ${d.kg} kg${d.waist ? `, eo ${d.waist} cm` : ''}. Mình muốn được tư vấn.` };
}

// % mỡ theo công thức Hải quân Mỹ (Hodgdon & Beckett 1984), đơn vị cm
function bodyfat(d) {
  const nu = d.sex === 'nu';
  if (nu && !d.hip) return { nodes: [note('Nữ cần nhập thêm vòng mông.')], summary: '' };
  const bf = nu ? 495 / (1.29579 - 0.35004 * Math.log10(d.waist + d.hip - d.neck) + 0.221 * Math.log10(d.cm)) - 450 : 495 / (1.0324 - 0.19077 * Math.log10(d.waist - d.neck) + 0.15456 * Math.log10(d.cm)) - 450;
  if (!isFinite(bf) || bf < 2 || bf > 60) return { nodes: [note('Số đo chưa hợp lý, kiểm tra lại vòng eo và vòng cổ.')], summary: '' };
  const cuts = nu ? [[14, 'Rất thấp'], [21, 'Vận động viên'], [25, 'Săn chắc'], [32, 'Trung bình'], [99, 'Cao']] : [[6, 'Rất thấp'], [14, 'Vận động viên'], [18, 'Săn chắc'], [25, 'Trung bình'], [99, 'Cao']];
  const i = cuts.findIndex(([m]) => bf < m), fat = (d.kg * bf) / 100;
  const nodes = [grid(stat('% mỡ cơ thể', `${bf.toFixed(1)}%`, cuts[i][1], 'main'), stat('Khối mỡ', `${fat.toFixed(1)} kg`), stat('Khối nạc', `${(d.kg - fat).toFixed(1)} kg`, 'cơ, xương, nước'))];
  nodes.push(el('h3', 'go-sub', `Thang % mỡ (${nu ? 'nữ' : 'nam'}, theo ACE)`), table(['Mức', '% mỡ'], cuts.map(([m, t], k) => [t, k === 0 ? `dưới ${m}%` : k === cuts.length - 1 ? `từ ${cuts[k - 1][0]}%` : `${cuts[k - 1][0]}–${m - 1}%`]), i));
  nodes.push(note('Công thức Hải quân Mỹ sai số khoảng ±3–4%. Đo cùng giờ, cùng cách mỗi tháng để xem xu hướng, quan trọng hơn con số tuyệt đối.'));
  return { nodes, summary: `Chào Nghĩa, mình đo % mỡ khoảng ${bf.toFixed(1)}% (${cuts[i][1]}), nặng ${d.kg} kg. Mình muốn được tư vấn.` };
}

// 1RM: trung bình Epley và Brzycki (chính xác nhất khi ≤ 10 rep)
function orm(d) {
  if (d.reps > 12) return { nodes: [note('Nhập số rep từ 1 đến 12 để ước tính chính xác.')], summary: '' };
  const e = d.w * (1 + d.reps / 30), b = (d.w * 36) / (37 - d.reps), one = (e + b) / 2;
  const P = [[100, 1, 'Thử sức tối đa'], [95, 2, 'Sức mạnh'], [90, 4, 'Sức mạnh'], [85, 6, 'Sức mạnh'], [80, 8, 'Tăng cơ'], [75, 10, 'Tăng cơ'], [70, 12, 'Tăng cơ'], [65, 15, 'Sức bền cơ'], [60, 20, 'Sức bền, khởi động']];
  const r = (x) => (Math.round(x / 2.5) * 2.5).toLocaleString('vi-VN');
  const nodes = [grid(stat('1RM ước tính', `${r(one)} kg`, d.lift || 'Bài tập', 'main'), stat('Epley', `${r(e)} kg`), stat('Brzycki', `${r(b)} kg`))];
  nodes.push(el('h3', 'go-sub', 'Mức tạ theo % 1RM'), table(['% 1RM', 'Mức tạ', 'Số rep', 'Dùng cho'], P.map(([p, n, t]) => [`${p}%`, `${r((one * p) / 100)} kg`, `~${n}`, t])));
  nodes.push(note('Người mới không cần thử 1RM thật. Dùng con số này để chọn tạ: buổi tăng cơ ở 70–80%, dừng khi còn 1–2 rep.'));
  return { nodes, summary: `Chào Nghĩa, mình ${d.lift || 'tập'} ${d.w} kg x ${d.reps} rep, 1RM ước tính ${r(one)} kg. Mình muốn được lên giáo án.` };
}
