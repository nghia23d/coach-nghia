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
  const req = [...f.querySelectorAll('input[required]')];
  const name = (x) => x.closest('.num')?.querySelector('span')?.textContent.toLowerCase() || x.name;
  const run = () => {
    // Ô bắt buộc còn trống: thay kết quả bằng lời nhắc. Số đang gõ dở (ngoài khoảng) thì giữ kết quả cũ, tránh nháy.
    const miss = req.filter((x) => x.validity.valueMissing);
    if (miss.length) {
      out.replaceChildren(el('p', 'calc-empty', `Nhập đủ ${new Intl.ListFormat('vi', { type: 'conjunction' }).format(miss.map(name))} để xem kết quả.`));
      out.hidden = false; out.dataset.summary = ''; document.getElementById('calcCta')?.setAttribute('hidden', ''); return;
    }
    const bad = req.find((x) => !x.checkValidity());
    if (bad) { if (!out.dataset.summary) out.replaceChildren(el('p', 'calc-empty', `${name(bad)[0].toUpperCase()}${name(bad).slice(1)}: nhập từ ${bad.min} đến ${bad.max}.`)), (out.hidden = false); return; }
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
// hi: số dòng hoặc mảng số dòng cần tô; ô có thể là chữ hoặc phần tử
const table = (head, rows, hi) => {
  const t = el('table', 'calc-table'), tr = el('tr'); head.forEach((h) => tr.append(el('th', '', h))); t.append(tr);
  rows.forEach((r, i) => { const x = el('tr', [].concat(hi).includes(i) ? 'on' : ''); r.forEach((c) => { const td = el('td'); td.append(c); x.append(td); }); t.append(x); });
  return t;
};
// Thẻ kết quả chính: nhãn, số lớn, diễn giải, thêm phần hình (thang, thanh)
const hero = (k, v, sub, cls, ...extra) => { const d = el('div', `res-main ${cls || ''}`); d.append(el('span', 'res-k', k), el('b', 'res-v', v)); if (sub) d.append(el('i', 'res-sub', sub)); d.append(...extra); return d; };
// Thang màu có vạch chỉ vị trí v. zones: [[mốc trên, nhãn, màu CSS]], mốc cuối là max.
const scale = (v, min, zones, fmtTick = (n) => String(n).replace('.', ',')) => {
  const max = zones.at(-1)[0], at = (n) => `${((Math.min(max, Math.max(min, n)) - min) / (max - min)) * 100}%`;
  const box = el('div', 'scale'), bar = el('div', 'scale-bar'), lab = el('div', 'scale-lab'), tick = el('div', 'scale-tick');
  box.setAttribute('aria-hidden', 'true');
  let from = min;
  zones.forEach(([to, name, c], i) => {
    const w = `${((to - from) / (max - min)) * 100}%`, seg = el('i'), l = el('span', '', name);
    seg.style.cssText = `width:${w};background:${c}`; l.style.width = w; bar.append(seg); lab.append(l);
    if (i < zones.length - 1) { const t = el('span', '', fmtTick(to)); t.style.left = at(to); tick.append(t); }
    if (v >= from && (v < to || i === zones.length - 1)) l.className = 'on';
    from = to;
  });
  const mk = el('b', 'scale-mk'); mk.style.left = at(v); bar.append(mk);
  box.append(tick, bar, lab); return box;
};
const Z = { lo: 'var(--gold)', ok: 'var(--accent)', ok2: 'color-mix(in srgb,var(--accent) 55%,var(--gold))', mid: 'var(--warn)', hi: 'var(--bad)' };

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
  // Thanh chia calo theo đạm, tinh bột, béo (tỉ lệ đúng theo calo của từng chất)
  const mac = el('div', 'mac-bar'); mac.setAttribute('aria-hidden', 'true');
  [[pg * 4, 'p', 'Đạm'], [cg * 4, 'c', 'Tinh bột'], [fg * 9, 'f', 'Béo']].forEach(([k, c, t]) => { const i = el('i', `m-${c}`, `${t} ${Math.round((k / kcal) * 100)}%`); i.style.flexGrow = k; mac.append(i); });
  const nodes = [
    hero('Calo mục tiêu mỗi ngày', `${fmt(kcal)} kcal`, `${{ giam: `Thâm hụt ${Math.round(pace * 100)}% so với TDEE`, giu: 'Bằng TDEE để giữ cân', tang: 'Dư 10% so với TDEE để tăng cơ', recomp: 'Thấp hơn TDEE một chút' }[d.goal]} (${fmt(td)} kcal).`, '', mac),
    grid(stat('Đạm · giữ và xây cơ', `${pg} g`, pct(pg, 4), 'dot m-p'), stat('Tinh bột · năng lượng tập', `${cg} g`, pct(cg, 4), 'dot m-c'), stat('Chất béo · hormone', `${fg} g`, pct(fg, 9), 'dot m-f'), stat('TDEE mỗi ngày', `${fmt(td)} kcal`, `BMR ${fmt(bmr)} kcal`)),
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
  const nodes = [hero('BMI của bạn', b.toFixed(1).replace('.', ','), `${c}. Cân nặng hợp lý với chiều cao ${d.cm} cm: ${Math.round(lo)}–${Math.round(hi)} kg.`, k, scale(b, 15, [[18.5, 'Thiếu cân', Z.lo], [23, 'Bình thường', Z.ok], [25, 'Thừa cân', Z.mid], [32, 'Béo phì', Z.hi]])),
    grid(stat('Cân nặng hợp lý', `${Math.round(lo)}–${Math.round(hi)} kg`, 'BMI 18,5–22,9 chuẩn châu Á'), ...(r ? [stat('Eo / chiều cao', r.toFixed(2).replace('.', ','), r < 0.5 ? 'Ổn' : r < 0.6 ? 'Nên giảm vòng eo' : 'Nguy cơ cao', r < 0.5 ? 'ok' : 'warn')] : [stat('Eo / chiều cao', '…', 'Nhập vòng eo để xem mỡ bụng')]))];
  if (r) nodes[1].lastChild.append(scale(r, 0.35, [[0.5, 'Ổn', Z.ok], [0.6, 'Nên giảm', Z.mid], [0.75, 'Cao', Z.hi]]));
  nodes.push(el('h3', 'go-sub', 'Thang BMI cho người châu Á'), table(['BMI', 'Phân loại'], [['Dưới 18,5', 'Thiếu cân'], ['18,5–22,9', 'Bình thường'], ['23–24,9', 'Thừa cân'], ['Từ 25', 'Béo phì']], b < 18.5 ? 0 : b < 23 ? 1 : b < 25 ? 2 : 3));
  nodes.push(note('BMI không phân biệt cơ và mỡ: người tập tạ nhiều cơ có thể bị xếp thừa cân. Xem thêm % mỡ và vòng eo để biết chính xác hơn.'));
  return { nodes, summary: `Chào Nghĩa, BMI của mình ${b.toFixed(1)} (${c}), ${d.cm} cm, ${d.kg} kg${d.waist ? `, eo ${d.waist} cm` : ''}. Mình muốn được tư vấn.` };
}

// % mỡ theo công thức Hải quân Mỹ (Hodgdon & Beckett 1984), đơn vị cm
function bodyfat(d) {
  const nu = d.sex === 'nu';
  if (nu && !d.hip) return { nodes: [el('p', 'calc-empty', 'Nữ cần nhập thêm vòng mông để xem kết quả.')], summary: '' };
  const bf = nu ? 495 / (1.29579 - 0.35004 * Math.log10(d.waist + d.hip - d.neck) + 0.221 * Math.log10(d.cm)) - 450 : 495 / (1.0324 - 0.19077 * Math.log10(d.waist - d.neck) + 0.15456 * Math.log10(d.cm)) - 450;
  if (!isFinite(bf) || bf < 2 || bf > 60) return { nodes: [note('Số đo chưa hợp lý, kiểm tra lại vòng eo và vòng cổ.')], summary: '' };
  const cuts = nu ? [[14, 'Rất thấp'], [21, 'Vận động viên'], [25, 'Săn chắc'], [32, 'Trung bình'], [99, 'Cao']] : [[6, 'Rất thấp'], [14, 'Vận động viên'], [18, 'Săn chắc'], [25, 'Trung bình'], [99, 'Cao']];
  const i = cuts.findIndex(([m]) => bf < m), fat = (d.kg * bf) / 100;
  const tone = [Z.lo, Z.ok, Z.ok2, Z.mid, Z.hi], lean = d.kg - fat;
  const parts = el('div', 'mac-bar'); parts.setAttribute('aria-hidden', 'true');
  [[fat, 'f', `Mỡ ${Math.round(bf)}%`], [lean, 'l', `Nạc ${100 - Math.round(bf)}%`]].forEach(([k, c, t]) => { const x = el('i', `m-${c}`, t); x.style.flexGrow = k; parts.append(x); });
  const nodes = [hero('% mỡ cơ thể', `${bf.toFixed(1).replace('.', ',')}%`, `Mức ${cuts[i][1].toLowerCase()} theo bảng ACE cho ${nu ? 'nữ' : 'nam'}.`, '', scale(bf, nu ? 8 : 2, cuts.map(([m, t], k) => [k === cuts.length - 1 ? (nu ? 45 : 40) : m, t, tone[k]]))),
    grid(stat('Khối mỡ', `${fat.toFixed(1).replace('.', ',')} kg`, 'mỡ dự trữ và mỡ thiết yếu'), stat('Khối nạc', `${lean.toFixed(1).replace('.', ',')} kg`, 'cơ, xương, nước')), parts];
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
  const nodes = [hero('1RM ước tính', `${r(one)} kg`, `${d.lift || 'Bài tập'}: ${d.w} kg × ${d.reps} rep. Tạ tăng cơ (70–80%): ${r(one * 0.7)}–${r(one * 0.8)} kg.`), grid(stat('Theo Epley', `${r(e)} kg`), stat('Theo Brzycki', `${r(b)} kg`))];
  const pbar = (p) => { const s = el('span', 'pct'), i = el('i'); i.style.width = `${p}%`; s.append(i, `${p}%`); return s; };
  nodes.push(el('h3', 'go-sub', 'Mức tạ theo % 1RM'), table(['% 1RM', 'Mức tạ', 'Số rep', 'Dùng cho'], P.map(([p, n, t]) => [pbar(p), `${r((one * p) / 100)} kg`, `~${n}`, t]), [4, 5, 6]));
  nodes.push(note('Người mới không cần thử 1RM thật. Dùng con số này để chọn tạ: buổi tăng cơ ở 70–80%, dừng khi còn 1–2 rep.'));
  return { nodes, summary: `Chào Nghĩa, mình ${d.lift || 'tập'} ${d.w} kg x ${d.reps} rep, 1RM ước tính ${r(one)} kg. Mình muốn được lên giáo án.` };
}
