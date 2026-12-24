// Công cụ tính: phân tích cơ thể (hình người, % mỡ, BMI, TDEE & macro) và 1RM. Tính ngay khi nhập.
// Chỉ số cơ thể (giới, tuổi, cao, nặng) lưu trên máy (localStorage) để điền sẵn ở các công cụ khác.
import { bmi, bmiClass, energy } from './calc.js';
import { plan, navyBf } from './body-figure.js';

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
    const mau = tool === 'body' && miss.length > 0; // công cụ cơ thể: ô trống thì tính theo số gợi ý như hình đang vẽ, ghi rõ là ví dụ
    if (miss.length && !mau) {
      out.replaceChildren(el('p', 'calc-empty', `Nhập đủ ${new Intl.ListFormat('vi', { type: 'conjunction' }).format(miss.map(name))} để xem kết quả.`));
      out.hidden = false; out.dataset.summary = ''; document.getElementById('calcCta')?.setAttribute('hidden', ''); return;
    }
    const bad = req.find((x) => !x.validity.valueMissing && !x.checkValidity());
    if (bad) { if (!out.dataset.summary) out.replaceChildren(el('p', 'calc-empty', `${name(bad)[0].toUpperCase()}${name(bad).slice(1)}: nhập từ ${bad.min} đến ${bad.max}.`)), (out.hidden = false); return; }
    const d = Object.fromEntries(new FormData(f));
    for (const k in d) if (d[k] !== '' && !isNaN(+d[k]) && k !== 'sex') d[k] = +d[k];
    if (mau) miss.forEach((x) => { d[x.name] = +x.placeholder; });
    d.invalid = []; f.querySelectorAll('input[type=number]:not([required])').forEach((x) => { if (!x.checkValidity()) { d.invalid.push(x.name); d[x.name] = ''; } }); // số ngoài khoảng ở ô không bắt buộc: bỏ qua
    if (!mau) try { const p = JSON.parse(localStorage.getItem(PROFILE) || '{}'); KEYS.forEach((k) => d[k] !== undefined && d[k] !== '' && (p[k] = d[k])); localStorage.setItem(PROFILE, JSON.stringify(p)); } catch {}
    const res = { body, orm }[tool](d);
    if (mau) {
      const U = { age: 'tuổi', cm: 'cm', kg: 'kg' }, so = miss.map((x) => `${x.placeholder} ${U[x.name]}`).join(', ');
      res.nodes.unshift(el('p', 'calc-vd', miss.length === KEYS.length - 1 ? `Ví dụ: ${d.sex === 'nu' ? 'nữ' : 'nam'} ${so}. Kéo thanh hoặc gõ số của bạn, kết quả đổi theo.` : `Đang tạm tính với ${so}. Nhập thêm ${new Intl.ListFormat('vi', { type: 'conjunction' }).format(miss.map(name))} để ra đúng số của bạn.`));
      res.summary = '';
    }
    out.replaceChildren(...res.nodes); out.hidden = false;
    document.getElementById('calcCta')?.toggleAttribute('hidden', !res.summary && !mau);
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
const hero = (k, v, sub, cls, ...extra) => { const d = el('div', `res-main ${cls || ''}`); d.append(el('span', 'res-k', k), el('b', 'res-v', v)); if (sub) { const i = el('i', 'res-sub'); i.append(...[sub].flat()); d.append(i); } d.append(...extra); return d; };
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
const Z = { lo: 'var(--gold)', ok: 'var(--accent)', mid: 'var(--warn)', hi: 'var(--bad)' };

// TDEE & macro. Có % mỡ thì dùng Katch-McArdle, không thì Mifflin-St Jeor.
function tdee(d) {
  const { lbm, bmr, act, td, kcal, low, floor } = energy(d);
  const ref = lbm ? lbm / 0.8 : bmi(d.kg, d.cm) >= 25 ? 24 * (d.cm / 100) ** 2 : d.kg; // người thừa cân tính đạm theo cân nặng hợp lý
  const fg = Math.floor((Math.round(kcal) * 0.27) / 9), pg = Math.min(Math.round(ref * ({ giam: 2, tang: 1.8, recomp: 2.2 }[d.goal] ?? 1.6)), Math.floor((Math.round(kcal) - fg * 9) / 4));
  const cg = Math.max(0, Math.floor((Math.round(kcal) - pg * 4 - fg * 9) / 4));
  const pct = (g, k) => `${Math.round(((g * k) / kcal) * 100)}% calo`;
  // Thanh chia calo theo đạm, tinh bột, béo (tỉ lệ đúng theo calo của từng chất)
  const mac = el('div', 'mac-bar'); mac.setAttribute('aria-hidden', 'true');
  [[pg * 4, 'p', 'Đạm'], [cg * 4, 'c', 'Tinh bột'], [fg * 9, 'f', 'Béo']].forEach(([k, c, t]) => { const i = el('i', `m-${c}`, `${t} ${Math.round((k / kcal) * 100)}%`); i.style.flexGrow = k; mac.append(i); });
  const nodes = [
    hero('Calo mục tiêu mỗi ngày', `${fmt(kcal)} kcal`, `${{ giam: low && floor > td ? 'Ăn quanh mức đốt mỗi ngày và hỏi Nghĩa để có kế hoạch riêng' : `Thâm hụt ${Math.round((td - kcal) / td * 100)}% so với mức đốt mỗi ngày`, giu: 'Bằng mức đốt mỗi ngày để giữ cân', tang: 'Dư 10% so với mức đốt mỗi ngày để tăng cơ', recomp: 'Thấp hơn mức đốt mỗi ngày một chút' }[d.goal]} (${fmt(td)} kcal).`, '', mac),
    grid(stat('Đạm · giữ và xây cơ', `${pg} g`, pct(pg, 4), 'dot m-p'), stat('Tinh bột · năng lượng tập', `${cg} g`, pct(cg, 4), 'dot m-c'), stat('Chất béo · hormone', `${fg} g`, pct(fg, 9), 'dot m-f'), stat('Đốt mỗi ngày (TDEE)', `${fmt(td)} kcal`, `Lúc nghỉ (BMR) ${fmt(bmr)}`)),
  ];
  if (low) nodes.push(el('p', 'calc-warn', floor > td ? 'Mức sàn cao hơn TDEE ước tính. Hãy ăn quanh TDEE và hỏi Nghĩa để có kế hoạch riêng.' : `Calo đã chạm mức sàn tham khảo (${fmt(floor)} kcal). Nên giảm tốc độ hoặc hỏi Nghĩa để có kế hoạch riêng.`));
  if (d.goal === 'giam' && d.target && d.target < d.kg) { const wk = Math.ceil(((d.kg - d.target) * 7700) / ((td - kcal) * 7)); if (isFinite(wk) && wk > 0) nodes.push(note(`Ước tính chạm ${d.target} kg sau khoảng ${wk} tuần nếu giữ đều. Cơ thể thật sẽ chậm dần, đây chỉ là mốc tham khảo.`)); }
  nodes.push(el('h3', 'go-sub', 'Đổi ra đồ ăn quen thuộc'), table(['Món', 'Lượng để đủ đạm cả ngày'], [['Chỉ ăn ức gà chín', `khoảng ${fmt((pg / 31) * 100)} g`], ['Chỉ ăn trứng gà', `khoảng ${Math.round(pg / 6.3)} quả`], ['Kết hợp thực tế', `${fmt(((pg * 0.5) / 31) * 100)} g ức gà + ${Math.round((pg * 0.25) / 6.3)} trứng + ${Math.round((pg * 0.25) / 8)} hũ sữa chua Hy Lạp`]]));
  nodes.push(el('h3', 'go-sub', 'Chia bữa'), table(['Bữa', 'Calo', 'Đạm'], [['Sáng', fmt(kcal * 0.25), `${Math.round(pg * 0.25)} g`], ['Trưa', fmt(kcal * 0.35), `${Math.round(pg * 0.35)} g`], ['Xế', fmt(kcal * 0.1), `${Math.round(pg * 0.1)} g`], ['Tối', fmt(kcal * 0.3), `${Math.round(pg * 0.3)} g`]]));
  nodes.push(el('h3', 'go-sub', 'Mỗi ngày bạn đốt bao nhiêu (TDEE)'), table(['Mức vận động', 'kcal/ngày'], Object.entries(ACT).map(([k, v]) => [v, fmt(bmr * k)]), Object.keys(ACT).indexOf(String(act))));
  nodes.push(note(`Cách tính: BMR theo ${lbm ? 'Katch-McArdle (dùng khối nạc)' : 'Mifflin-St Jeor'} → nhân hệ số vận động ${act} ra TDEE → ${d.goal === 'giam' ? 'trừ' : d.goal === 'tang' ? 'cộng' : 'giữ'} theo mục tiêu → đạm theo cân nặng → béo 27% calo → tinh bột là phần còn lại. Theo dõi cân trung bình 2–3 tuần rồi chỉnh ±100–200 kcal.`));
  return { kcal, pg, nodes, summary: `Chào Nghĩa, mình vừa tính TDEE: ${d.sex === 'nu' ? 'Nữ' : 'Nam'} ${d.age} tuổi, ${d.cm} cm, ${d.kg} kg. TDEE ${fmt(td)} kcal, mục tiêu ${fmt(kcal)} kcal, đạm ${pg} g. Mình muốn được tư vấn thêm.` };
}

// Phân tích cơ thể một lần: % mỡ, BMI, khối mỡ/nạc, chỉ số cơ, vòng eo, nhận xét, dáng mục tiêu, rồi calo và macro (dùng lại tdee).
const n1 = (n) => (Math.round(n * 10) / 10).toLocaleString('vi-VN');
function body(d) {
  const nu = d.sex === 'nu', P = plan(d), { bf, g } = P, b = bmi(d.kg, d.cm), [bc] = bmiClass(b);
  const fat = (d.kg * bf) / 100, lean = d.kg - fat, ffmi = lean / (d.cm / 100) ** 2, whtr = P.M.waist / d.cm;
  const cuts = nu ? [[14, 'Rất thấp'], [21, 'Vận động viên'], [25, 'Săn chắc'], [32, 'Trung bình'], [99, 'Cao']] : [[6, 'Rất thấp'], [14, 'Vận động viên'], [18, 'Săn chắc'], [25, 'Trung bình'], [99, 'Cao']];
  const i = cuts.findIndex(([m]) => bf < m), lvl = cuts[i][1].toLowerCase(), tone = ['#C3D0FB', '#8EA9F5', '#5B82EA', '#5A679F', Z.hi] /* nhạt tới đậm theo mức mỡ; "Trung bình" là bình thường, không tô màu cảnh báo */;
  // FFMI: nam theo Kouri 1995; nữ là ngưỡng tham khảo thường dùng
  const fc = nu ? [[14, 'thấp'], [16, 'trung bình'], [18, 'khá'], [99, 'rất tốt']] : [[18, 'thấp'], [20, 'trung bình'], [22, 'khá'], [99, 'rất tốt']], mi = fc.findIndex(([m]) => ffmi < m);
  const T = tdee({ ...d, goal: P.goal, bf: P.src === 'bmi' ? '' : bf, target: '' });
  const srcT = { nhap: 'theo số bạn nhập', navy: 'đo bằng thước dây (công thức Hải quân Mỹ, có thể lệch vài %)', bmi: 'ước tính từ BMI và tuổi, sai số lớn: đo thêm vòng eo, cổ để chính xác hơn' }[P.src];

  const say = [];
  if (P.src === 'bmi' && (d.waist || d.neck || d.hip || d.invalid?.some((x) => ['waist', 'neck', 'hip'].includes(x)))) {
    const missing = [['waist', 'vòng eo'], ['neck', 'vòng cổ'], ...(nu ? [['hip', 'vòng mông']] : [])].find(([k]) => !d[k]);
    say.push(missing ? `Cần thêm hoặc sửa ${missing[1]} để tính % mỡ bằng thước dây.` : d.waist <= d.neck ? 'Vòng eo cần lớn hơn vòng cổ để tính % mỡ bằng thước dây.' : 'Các số đo chưa phù hợp để tính % mỡ bằng thước dây, hãy kiểm tra lại.');
  }
  // Nhập cả % mỡ (máy) lẫn thước dây: đối chiếu hai cách đo
  const nv = d.bf ? navyBf(d) : null;
  if (nv) say.push(`Theo thước dây, % mỡ khoảng ${n1(nv)}%, ${Math.abs(nv - d.bf) <= 3 ? 'khớp với số bạn nhập' : `lệch ${n1(Math.abs(nv - d.bf))}% so với số bạn nhập; đo lại cùng giờ, cùng cách để so cho chuẩn`}.`);
  if (b < 23 && i >= 4) say.push('BMI bình thường nhưng % mỡ ước tính cao, có thể thuộc kiểu “gầy béo”. Nên kiểm tra thêm số đo.');
  else if (b >= 25 && i <= 2) say.push('BMI cao nhưng % mỡ ước tính thấp, có thể do khối cơ nhiều. Nên kiểm tra thêm số đo.');
  if (whtr >= 0.5) say.push(`Eo ${P.M.real.waist ? '' : '~'}${Math.round(P.M.waist)} cm, ${whtr >= 0.6 ? 'vượt xa' : 'đã chạm'} mốc nửa chiều cao: ưu tiên giảm mỡ bụng.`);
  say.push(`Lượng cơ so với chiều cao: mức ${fc[mi][1]}${mi <= 1 ? '. Tập tạ 3 buổi/tuần để thêm cơ.' : '.'}`);
  say.push(g.fatLoss > 0.3 ? `Mục tiêu: ${n1(g.kg)} kg, ${n1(g.bf)}% mỡ, bớt ~${n1(g.fatLoss)} kg mỡ${P.weeks === null ? ', chưa ước tính được số tuần' : ` trong khoảng ${P.weeks} tuần`}.`
    : g.leanGain > 0.3 ? `Mục tiêu: thêm ~${n1(g.leanGain)} kg khối nạc, lên ${n1(g.kg)} kg${P.weeks === null ? ', chưa ước tính được số tuần' : ` trong khoảng ${P.weeks} tuần`}.` : 'Mức mỡ đã tốt, tập đều để giữ dáng.');
  // Một câu chốt cho cả bảng: BMI, % mỡ, vòng eo có thể nói ba kiểu, người mới cần biết nên làm gì trước
  const chot = i === 0 ? 'Mỡ đang rất thấp. Ăn đủ lại trước, đừng giảm thêm.'
    : b < 18.5 ? 'Bạn đang thiếu cân. Ăn dư một chút và tập tạ để lên cơ trước.'
    : i >= 4 && b < 23 ? 'Cân bình thường nhưng mỡ nhiều, cơ ít. Tập tạ và ăn đủ đạm trước, đừng ép cân.'
    : b >= 25 && i <= 2 ? 'Cân cao phần lớn nhờ cơ. Cứ tập tiếp, theo dõi vòng eo thay vì nhìn cân.'
    : i >= 4 || whtr >= 0.5 ? 'Nên bớt mỡ trước, nhất là vòng eo. Eo nhỏ lại là đúng hướng, dù cân xuống chậm.'
    : b >= 23 ? 'Cân hơi cao theo chuẩn châu Á, nhưng mỡ và vòng eo vẫn ổn. Tập tạ, bớt mỡ từ từ là đủ, không cần nhịn ăn.'
    : mi <= 1 ? 'Chỉ số đang ổn. Thêm cơ là chỗ bạn sẽ thấy khác nhất.' : 'Chỉ số đang tốt. Tập đều để giữ dáng.';
  const ul = el('ul', 'bd-say'); say.forEach((t) => ul.append(el('li', '', t)));

  const bmiS = stat('BMI chuẩn châu Á', n1(b), bc); bmiS.append(scale(b, 15, [[18.5, 'Thiếu', Z.lo], [23, 'Ổn', Z.ok], [25, 'Thừa', Z.mid], [32, 'Béo phì', Z.hi]]));
  const moS = stat('Mỡ · nạc', `${n1(fat)} · ${n1(lean)} kg`, 'nạc là cơ, xương, nước');
  moS.append(scale(bf, 0, [[bf, 'Mỡ', Z.lo], [100, 'Nạc', Z.ok]], () => ''));
  const eoS = stat('Eo / chiều cao', `${P.M.real.waist ? '' : '~'}${whtr.toFixed(2).replace('.', ',')}`, whtr < 0.5 ? 'Ổn, dưới 0,5' : whtr < 0.6 ? 'Nên giảm vòng eo' : 'Nguy cơ cao', whtr < 0.5 ? 'ok' : 'warn');
  eoS.append(scale(whtr, 0.35, [[0.5, 'Ổn', Z.ok], [0.6, 'Nên giảm', Z.mid], [0.7, 'Cao', Z.hi]]));
  const ace = Object.assign(el('a', '', 'Hội đồng Thể dục Mỹ'), { href: 'https://www.acefitness.org/about-ace/press-room/in-the-news/8602/body-fat-percentage-chart', target: '_blank', rel: 'noopener' });
  const nodes = [
    el('p', 'bd-chot', chot),
    hero('% mỡ cơ thể', `${n1(bf)}%`, [`Mức ${lvl} so với ${nu ? 'nữ' : 'nam'} nói chung (bảng của `, ace, `), ${srcT}.`], '', scale(bf, nu ? 8 : 2, cuts.map(([m, t], k) => [k === cuts.length - 1 ? (nu ? 45 : 40) : m, t, tone[k]]))),
    ul,
    grid(bmiS, moS, eoS),
    el('h3', 'go-sub', 'Ăn mỗi ngày'), ...T.nodes.slice(0, T.nodes.findIndex((x) => x.tagName === 'H3')),
    note('Hình và số đo có dấu ~ là ước tính, không phải ảnh chụp.'),
  ];
  return { nodes, summary: `Chào Nghĩa, mình vừa phân tích cơ thể: ${nu ? 'Nữ' : 'Nam'} ${d.age} tuổi, ${d.cm} cm, ${d.kg} kg, mỡ khoảng ${n1(bf)}%, BMI ${n1(b)}, eo ${Math.round(P.M.waist)} cm. Mục tiêu tham khảo ${n1(g.kg)} kg, ăn ${fmt(T.kcal)} kcal, đạm ${T.pg} g mỗi ngày. Mình muốn được tư vấn thêm.` };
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
