// Công cụ giáo án: form nhiều bước → giáo án 3/6/9 tháng + dinh dưỡng, in ra PDF bằng window.print().
import { EX, FIX, DAYS, SPLITS, PER_SESSION, PHASES, MENUS, MUSCLE } from '../data/giao-an.js';
import { bmi, bmiClass, targets } from './calc.js';
import { logPlan } from './lead.js';
import { clip, still as img, initClips, sao } from './clip.js';

const $ = (s, r = document) => r.querySelector(s);
const LABEL = { giam: 'Giảm mỡ', tang: 'Tăng cơ', lung: 'Khỏe lưng, đẹp tư thế', khoe: 'Khỏe tổng thể' };
const ISSUE = { lung: 'đau lưng', co: 'mỏi cổ', vai: 'vai tròn', bung: 'bụng mỡ', pin: 'thiếu năng lượng', ngu: 'ngủ kém', goi: 'đau gối' };

export function initGiaoAn() {
  const form = document.getElementById('ga'); if (!form) return;
  const steps = [...form.querySelectorAll('.ga-step')], bar = $('#gaBar'), count = $('#gaCount');
  let i = 0;
  // Nhận vấn đề chọn từ trang chủ: ?van-de=lung,co
  new URLSearchParams(location.search).get('van-de')?.split(',').forEach((v) => { const c = form.querySelector(`[name=issue][value="${CSS.escape(v)}"]`); if (c) c.checked = true; });
  const show = (n) => {
    i = Math.max(0, Math.min(steps.length - 1, n));
    steps.forEach((s, k) => (s.hidden = k !== i));
    bar.style.width = `${((i + 1) / steps.length) * 100}%`; count.textContent = `${i + 1}/${steps.length}`;
    $('#gaBack').hidden = i === 0; $('#gaNext').hidden = i === steps.length - 1; $('#gaDone').hidden = i !== steps.length - 1;
    steps[i].querySelector('input')?.focus({ preventScroll: true });
    // Đưa đầu form vào khung nhìn nếu đang bị cuộn khuất dưới menu
    if (form.getBoundingClientRect().top < 80) form.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  // Báo lỗi bằng chữ tiếng Việt ngay trong bước, không dùng bong bóng của trình duyệt
  const MSG = { email: 'Nhập email đúng dạng, ví dụ ban@gmail.com.', age: 'Nhập tuổi từ 15 đến 80.', cm: 'Nhập chiều cao từ 130 đến 220 cm.', kg: 'Nhập cân nặng từ 35 đến 200 kg.' };
  const valid = () => {
    const bad = [...steps[i].querySelectorAll('input')].find((x) => !x.checkValidity());
    let msg = steps[i].querySelector('.ga-err'); if (!msg) { msg = document.createElement('p'); msg.className = 'ga-err'; msg.setAttribute('role', 'alert'); steps[i].append(msg); }
    msg.textContent = bad ? MSG[bad.name] || 'Chọn một đáp án để tiếp tục.' : '';
    if (bad) bad.focus(); return !bad;
  };
  $('#gaNext').addEventListener('click', () => valid() && show(i + 1));
  $('#gaBack').addEventListener('click', () => show(i - 1));
  // Chọn 1 đáp án (radio) thì tự sang bước sau cho nhanh
  // "Không có" và các vấn đề khác loại trừ nhau
  form.addEventListener('change', (e) => {
    if (e.target.name !== 'issue') return;
    form.querySelectorAll('[name=issue]').forEach((c) => { if (e.target.checked && (e.target.value === 'khong') !== (c.value === 'khong')) c.checked = false; });
  });
  // Chỉ tự sang bước nếu người dùng vẫn đang ở bước đó (bấm "Tiếp" trong 220ms thì không nhảy thêm 1 bước nữa)
  form.addEventListener('change', (e) => { const at = i; if (e.target.type === 'radio' && 'auto' in steps[at].dataset && at < steps.length - 1) setTimeout(() => i === at && show(at + 1), 220); });
  form.addEventListener('submit', (e) => {
    // Kiểm tra mọi bước (không chỉ bước cuối): bước nào thiếu thì quay về bước đó
    e.preventDefault(); const miss = steps.findIndex((s) => [...s.querySelectorAll('input')].some((x) => !x.checkValidity()));
    if (miss >= 0) { show(miss); valid(); return; }
    const f = new FormData(form), d = Object.fromEntries(f);
    d.issues = f.getAll('issue').filter((x) => x !== 'khong');
    ['age', 'cm', 'kg', 'sessions', 'minutes', 'months'].forEach((k) => (d[k] = +d[k]));
    const code = encode(d);
    // Có bước email (đã nối Apps Script): gửi giáo án qua mail, trang chỉ báo đã gửi. Link trong mail mở lại đúng giáo án này.
    if (form.email) return sendPlan(d, code, f, form);
    render(d); logPlan(d); history.replaceState(null, '', `#g=${code}`);
  });
  // Mở từ link trong email: #g=<mã> → hiện giáo án luôn, ẩn form.
  // Mã nằm sau dấu # nên trình duyệt không gửi lên máy chủ (không vào log, không lộ qua Referer). Vẫn đọc ?g= cho link mail cũ.
  const g = decode(new URLSearchParams(location.hash.slice(1)).get('g') || new URLSearchParams(location.search).get('g'), form);
  if (g) { form.hidden = true; render(g); $('#gaOut').scrollIntoView({ block: 'start' }); }
  // Nút trong kết quả (không dùng onclick nội tuyến để giữ CSP chặt)
  const out = $('#gaOut');
  out.addEventListener('click', (e) => { const a = e.target.closest('[data-act]')?.dataset.act; if (a === 'pdf') pdf(e.target.closest('[data-act]')); if (a === 'lai') location.href = location.pathname; if (a === 'mail') { $('#gaOut').hidden = true; form.hidden = false; show(steps.length - 1); } });
  show(0);
  // In PDF: ảnh động tác để loading=lazy nên ngày đang ẩn chưa tải ảnh; decode() phải chờ rất lâu.
  // Ép tải ngay mọi ảnh, chờ tối đa 4 giây rồi mở hộp in (ảnh nào chưa kịp thì trình duyệt in khi tải xong).
  function pdf(btn) {
    const imgs = [...out.querySelectorAll('img')], txt = btn.textContent;
    imgs.forEach((i) => { i.loading = 'eager'; });
    btn.disabled = true; btn.textContent = 'Đang chuẩn bị PDF…';
    Promise.race([Promise.all(imgs.map((i) => i.decode().catch(() => {}))), new Promise((r) => setTimeout(r, 4000))])
      .then(() => { btn.disabled = false; btn.textContent = txt; print(); });
  }
}

// Mã giáo án trong link: các câu trả lời nối bằng "_" (vấn đề nối bằng "-"). Bộ tạo giáo án không ngẫu nhiên nên cùng mã → cùng giáo án.
const KEYS = ['goal', 'sex', 'age', 'cm', 'kg', 'job', 'level', 'issues', 'place', 'sessions', 'minutes', 'months'];
const RANGE = { age: [15, 80], cm: [130, 220], kg: [35, 200] };
export const encode = (d) => KEYS.map((k) => (k === 'issues' ? d.issues.join('-') || '0' : d[k])).join('_');
export function decode(s, form) {
  const v = String(s || '').split('_'); if (v.length !== KEYS.length) return null;
  const d = Object.fromEntries(KEYS.map((k, i) => [k, v[i]]));
  const allowed = (name) => [...form.querySelectorAll(`[name=${name}]`)].map((x) => x.value);
  d.issues = d.issues === '0' ? [] : d.issues.split('-');
  if (!d.issues.every((x) => allowed('issue').includes(x))) return null;
  for (const k of ['goal', 'sex', 'job', 'level', 'place', 'sessions', 'minutes', 'months']) if (!allowed(k).includes(d[k])) return null;
  for (const [k, [lo, hi]] of Object.entries(RANGE)) { d[k] = +d[k]; if (!(d[k] >= lo && d[k] <= hi)) return null; }
  ['sessions', 'minutes', 'months'].forEach((k) => (d[k] = +d[k]));
  return d;
}

// Gửi giáo án qua email (Apps Script dựng mail từ dữ liệu này; link trong mail do Apps Script tự ghép từ mã, không lấy link từ trình duyệt)
function sendPlan(d, code, f, form) {
  const { sp, days, fixes, phases, t } = plan(d), p1 = PHASES[0], b = bmi(d.kg, d.cm), [bc] = bmiClass(b);
  const data = {
    goal: LABEL[d.goal], months: d.months, who: `${d.sex === 'nu' ? 'Nữ' : 'Nam'}, ${d.age} tuổi, ${d.cm} cm, ${d.kg} kg`,
    issues: d.issues.map((x) => ISSUE[x]), bmi: b.toFixed(1), bmiClass: bc, kcal: t.kcal, tdee: t.tdee, protein: t.protein, fat: t.fat, carb: t.carb, water: t.water,
    split: sp.label, minutes: d.minutes, place: d.place === 'nha' ? 'Tại nhà' : 'Phòng gym',
    days: days.map((day) => ({ when: day.when, name: day.name, ex: day.ex.map((e) => ({ n: e.n, vi: e.vi, dose: e.dose || `${e.main ? p1.main : p1.acc} rep` })) })),
    fixes: fixes.map((x) => ({ n: x.n, d: x.d })), phases: phases.map((p) => ({ name: p.name, months: p.months.filter((m) => m <= d.months).join(', '), main: p.main, rest: p.rest })),
  };
  const btn = $('#gaDone'); btn.disabled = true;
  const body = new URLSearchParams({ action: 'plan-mail', email: f.get('email').trim(), ten: (f.get('ten') || '').trim(), tips: f.get('tips') ? '1' : '', website: f.get('website') || '', g: code, data: JSON.stringify(data),
    goal: d.goal, sex: d.sex, age: d.age, sessions: d.sessions, minutes: d.minutes, months: d.months, place: d.place, issues: d.issues.join(',') });
  // Apps Script không trả CORS nên gửi no-cors: chỉ biết được lỗi mạng
  fetch(form.dataset.endpoint, { method: 'POST', mode: 'no-cors', body }).then(() => {
    const out = $('#gaOut'); form.hidden = true; out.hidden = false;
    out.innerHTML = `<div class="go-sent card"><p class="eyebrow">Đã gửi</p><h2>Giáo án đang tới hộp thư</h2><p class="go-mail-to"></p>
      <p>Mở email "Giáo án ${LABEL[d.goal]} ${d.months} tháng" để xem phân tích và link giáo án đầy đủ. Sau 2 phút chưa thấy thì xem mục Quảng cáo hoặc Spam.</p>
      <div class="go-act"><button type="button" class="btn btn-ghost" data-act="mail">Sửa email</button><a class="btn btn-main" href="${form.dataset.zalo}" target="_blank" rel="noopener">Nhắn Zalo hẹn buổi đầu</a></div></div>`;
    out.querySelector('.go-mail-to').textContent = f.get('email').trim(); // email do người dùng nhập: gán bằng textContent
    out.scrollIntoView({ block: 'start' });
  }, () => { const e = form.querySelector('.ga-err') || form.appendChild(Object.assign(document.createElement('p'), { className: 'ga-err' })); e.setAttribute('role', 'alert'); e.textContent = 'Chưa gửi được, kiểm tra mạng rồi bấm lại.'; })
    .finally(() => (btn.disabled = false));
}

// Người mới: chỉ chọn trong các bài easy (nếu có). Bỏ qua bài đã có trong buổi (used) để không trùng.
function pick(slot, v, place, lv, beginner, used) {
  const ok = EX[slot].filter((e) => e.place.includes(place) && (lv > 1 || e.lv === 1));
  const easy = ok.filter((e) => e.easy);
  const list = beginner && easy.length ? easy : ok;
  for (let i = 0; i < list.length; i++) { const e = list[(v + i) % list.length]; if (!used.has(e.img)) return e; }
  return null;
}

function plan(d) {
  const place = d.place === 'nha' ? 'h' : 'g';
  // Chỉ người tập trên 1 năm mới được bài thanh đòn (lv 2); đau lưng hoặc mục tiêu khỏe lưng thì luôn lv 1
  const lv = d.level === 'lau' && !d.issues.includes('lung') && d.goal !== 'lung' ? 2 : 1, beginner = d.level === 'moi';
  // Người mới: tối đa 3 buổi/tuần và 5 bài/buổi, đủ kích thích mà không quá tải
  const sessions = beginner ? Math.min(3, d.sessions) : d.sessions;
  const sp = SPLITS[sessions], n = Math.min(beginner ? 5 : 7, PER_SESSION[d.minutes] + (d.level === 'lau' ? 1 : 0));
  // Đau gối: bỏ lunge/split squat/step-up, thay bằng bài đùi có ghế đỡ
  const swap = (s) => (d.issues.includes('goi') && s === 'lunge' ? 'squat' : s);
  // Vai tròn, mỏi cổ: bỏ dips ghế (dồn áp lực lên vai trước)
  const banned = new Set(d.issues.some((x) => x === 'vai' || x === 'co') ? ['Bench_Dips'] : []);
  const days = sp.days.map((k, j) => {
    const used = new Set(), ex = [];
    for (const [s0, v] of DAYS[k].slots) {
      if (ex.length >= n) break;
      const s = swap(s0); banned.forEach((b) => used.add(b));
      const e = pick(s, s === s0 ? v : 1, place, lv, beginner, used);
      if (!e) continue;
      used.add(e.img); ex.push({ ...e, slot: s, main: ex.length < 2 && !e.dose });
    }
    return { when: sp.when[j], name: DAYS[k].name, ex };
  });
  // Từ tháng 4: đổi biến thể bài chính để có kích thích mới
  const swaps = days.flatMap((day) => day.ex.filter((e) => e.main).map((e) => { const u = new Set(day.ex.map((x) => x.img)); const alt = pick(e.slot, 1, place, d.level === 'lau' ? 2 : 1, false, u); return alt ? `${e.n} → ${alt.n}` : null; })).filter(Boolean);
  // Bài sửa tư thế: lấy lần lượt mỗi vấn đề 1 bài trước, tối đa 4
  const lists = d.issues.map((x) => FIX[x] || []), fixes = [], seen = new Set();
  for (let r = 0; fixes.length < 4 && r < 2; r++) for (const l of lists) { const x = l[r]; if (x && !seen.has(x.n) && fixes.length < 4) { seen.add(x.n); fixes.push(x); } }
  // Số hiệp mỗi nhóm cơ mỗi tuần theo tháng 1 (bài chính 3 hiệp, bài phụ 2 hiệp; nhóm cơ phụ tính nửa)
  const [sm, sa] = PHASES[0].sets, vol = {};
  days.forEach((day) => day.ex.forEach((e) => MUSCLE[e.slot].forEach((m, k) => (vol[m] = (vol[m] || 0) + (e.main ? sm : sa) * (k ? 0.5 : 1)))));
  return { sp, days, fixes, vol, sessions, swaps: [...new Set(swaps)], phases: PHASES.filter((p) => p.months[0] <= d.months), t: targets(d) };
}

// Ước lượng thời gian một buổi: khởi động 10 phút, mỗi bài chính ~12 phút, bài phụ ~8 phút, giãn cơ 5 phút
// Ước lượng thời gian một buổi: bài chính 3 hiệp × (45 giây tập + 2 phút nghỉ) + 1 phút chuẩn bị ≈ 9 phút;
// bài phụ 2 hiệp × (45 giây + 80 giây) + 1 phút đổi máy ≈ 5 phút; buổi 90 phút thêm 20 phút cardio nhẹ
const time = (min, n) => { const acc = Math.max(0, n - 2), cardio = min >= 90 ? 20 : 0; return `<span>Khởi động 10'</span><span>2 bài chính ~18'</span><span>${acc} bài phụ ~${acc * 5}'</span>${cardio ? `<span>Cardio nhẹ 20'</span>` : ''}<span>Giãn cơ 5'</span><span class="hot">≈ ${10 + 18 + acc * 5 + cardio + 5} phút</span>`; };

function render(d) {
  const { sp, days, fixes, vol, sessions, swaps, phases, t } = plan(d), p1 = PHASES[0], b = bmi(d.kg, d.cm), [bc, bk] = bmiClass(b);
  // Thực đơn mẫu: trong các mức calo gần mục tiêu (±300), chọn mức có đạm sát nhất
  const near = MENUS.filter((m) => Math.abs(m.kcal - t.kcal) <= 300);
  const menu = (near.length ? near : MENUS).reduce((a, m) => (Math.abs(m.p - t.protein) + Math.abs(m.kcal - t.kcal) / 20 < Math.abs(a.p - t.protein) + Math.abs(a.kcal - t.kcal) / 20 ? m : a));
  const steps = d.goal === 'giam' ? '8.000–10.000 bước/ngày, thêm 2 buổi đi bộ nhanh 20–30 phút' : '7.000–8.000 bước/ngày, đứng dậy mỗi 45 phút';
  const out = $('#gaOut');
  out.innerHTML = `
  <div class="go-hd">
    <p class="eyebrow">Giáo án của bạn</p>
    <h2>${LABEL[d.goal]} · ${d.months} tháng</h2>
    <p class="lead">${d.sex === 'nu' ? 'Nữ' : 'Nam'}, ${d.age} tuổi, ${d.cm} cm, ${d.kg} kg. ${sp.label}, mỗi buổi khoảng ${d.minutes} phút${d.place === 'nha' ? ', tập tại nhà với tạ đơn' : ' tại phòng gym'}.${d.issues.length ? ` Ưu tiên xử lý: ${d.issues.map((x) => ISSUE[x]).join(', ')}.` : ''}</p>
    <div class="go-act no-print">
      <button type="button" class="btn btn-main" data-act="pdf">Tải PDF</button>
      <a class="btn btn-ghost" href="${$('#ga').dataset.zalo}" target="_blank" rel="noopener">Gửi Nghĩa xem qua Zalo</a>
      <button type="button" class="btn btn-ghost" data-act="lai">Làm lại</button>
    </div>
  </div>
  ${sessions !== d.sessions ? `<p class="go-alert">Bạn mới bắt đầu nên mình để <b>${sessions} buổi/tuần</b> thay vì ${d.sessions}. Tập đều 6–8 tuần rồi hãy lên thêm buổi, cơ thể kịp thích nghi và ít chấn thương hơn.</p>` : ''}
  ${b >= 30 ? '<p class="go-alert">BMI từ 30: nên khám sức khỏe tổng quát trước khi tập. Bắt đầu bằng đi bộ mỗi ngày và các bài có máy đỡ, tăng dần.</p>' : b < 18.5 ? '<p class="go-alert">BMI dưới 18,5: ưu tiên ăn đủ calo và đạm trước, tập nhẹ để tăng cơ. Nếu sụt cân không rõ lý do, nên đi khám.</p>' : ''}
  <div class="go-stats">
    <div><span>BMI (chuẩn châu Á)</span><b>${b.toFixed(1)}</b><i class="${bk}">${bc}</i></div>
    <div><span>Calo mỗi ngày</span><b>${t.kcal}</b><i>TDEE khoảng ${t.tdee} kcal</i></div>
    <div><span>Đạm</span><b>${t.protein} g</b><i>chia 3–4 bữa</i></div>
    <div><span>Béo · Tinh bột</span><b>${t.fat} · ${t.carb} g</b><i>nước khoảng ${t.water} lít</i></div>
  </div>
  <section class="go-sec"><h3>Lộ trình ${d.months} tháng</h3><div class="go-phases">
    ${phases.map((p) => `<article><p class="go-m">Tháng ${p.months.filter((m) => m <= d.months).join(', ')}</p><h4>${p.name}</h4><p>${p.goal}</p>
      <ul><li><b>Bài chính:</b> ${p.main}</li><li><b>Bài phụ:</b> ${p.acc}</li><li><b>Độ nặng:</b> ${p.rir}</li><li><b>Nghỉ:</b> ${p.rest}</li></ul></article>`).join('')}
  </div>${swaps.length && d.months >= 6 ? `<p class="go-note"><b>Từ tháng 4 đổi bài chính:</b> ${swaps.slice(0, 6).join(' · ')}.</p>` : ''}<p class="go-note">Không cần tuần giảm tải cố định. Khi mệt kéo dài, ngủ kém, tạ đi lùi 2 buổi liền, hoặc sau 8–10 tuần tập đều: làm 1 tuần nhẹ (bớt 1 hiệp, tạ nhẹ 10%).</p></section>
  <section class="go-sec"><h3>Khởi động mỗi buổi (8–10 phút)</h3><ul class="go-warm">
    <li>5 phút đi bộ nhanh hoặc đạp xe nhẹ.</li><li>2 hiệp nhẹ của bài đầu tiên với tạ khoảng 50%.</li>
    ${fixes.map((x) => `<li class="go-fix">${clip(x.img, '', 120, 80)}<span><b>${x.n}</b> <small>${x.vi}</small> · ${x.d} ${sao(x.img)}</span></li>`).join('')}
  </ul></section>
  <section class="go-sec"><h3>Lịch tập mỗi tuần</h3>
    <p class="go-gloss"><b>Hiệp</b>: 1 lượt làm liên tục · <b>Rep</b>: 1 lần nâng · <b>"Còn 2 rep"</b>: dừng khi vẫn còn sức làm thêm 2 lần, không cố tới kiệt</p>
    <div class="go-tabs" role="tablist" aria-label="Chọn ngày tập">${days.map((day, i) => `<button type="button" role="tab" id="gt${i}" aria-controls="gp${i}" aria-selected="${i === 0}"><b>${day.when}</b><span>${day.name}</span></button>`).join('')}</div>
    ${days.map((day, i) => `<article class="go-day" role="tabpanel" id="gp${i}" aria-labelledby="gt${i}" ${i ? 'hidden' : ''}>
      <header><h4>${day.when} · ${day.name}</h4><div class="go-chips">${time(d.minutes, day.ex.length)}</div></header>
      <ol>${day.ex.map((e, k) => `<li>
        <span class="go-num">${k + 1}</span>
        ${clip(e.img, e.n, 180, 120)}
        <div class="go-ex"><b>${e.n}</b><small>${e.vi}</small>${sao(e.img)}${e.c ? `<em>${e.c}</em>` : ''}
          <div class="go-chips"><span class="${e.main ? 'hot' : ''}">${e.main ? 'Bài chính' : e.dose ? 'Bụng, thân' : 'Bài phụ'}</span><span>${e.dose || `${e.main ? p1.main : p1.acc} rep`}</span><span>Nghỉ ${e.main ? p1.restMain : e.dose ? '45–60 giây' : p1.restAcc}</span></div>
        </div></li>`).join('')}</ol>
    </article>`).join('')}
  </div><p class="go-note">Số hiệp và rep ở trên là của tháng 1. Từ tháng 2, theo bảng lộ trình. Ngày không tập: ${steps}.${d.sessions === 2 ? ' 2 buổi là mức tối thiểu để bắt đầu; quen nhịp rồi thì lên 3 buổi để tiến bộ nhanh hơn.' : ''}</p>
  <h3 class="go-sub">Mỗi nhóm cơ được tập bao nhiêu hiệp mỗi tuần</h3><div class="go-vol">
    ${Object.entries(vol).sort((a, b) => b[1] - a[1]).map(([m, v]) => `<div><span>${m}</span><i style="--w:${Math.min(100, (v / 20) * 100)}%"></i><b>${Math.round(v)}</b></div>`).join('')}
  </div><p class="go-note">Tính theo tháng 1 (bài chính 3 hiệp, bài phụ 2 hiệp). Người mới tập khoảng 4–10 hiệp mỗi nhóm cơ mỗi tuần đã tiến bộ rõ; tập lâu năm mới cần 10–20 hiệp (Schoenfeld 2017; Baz-Valle 2022).</p></section>
  <section class="go-sec"><h3>Ăn một ngày mẫu (khoảng ${menu.kcal} kcal, ${menu.p} g đạm)</h3><table class="go-menu">
    ${menu.meals.map(([k, v]) => `<tr><th>${k}</th><td>${v}</td></tr>`).join('')}
  </table><p class="go-note">${(() => { const dk = t.kcal - menu.kcal, dp = t.protein - menu.p, por = Math.round(Math.abs(dp) / 25); return [Math.abs(dk) >= 150 ? `Mục tiêu của bạn ${dk > 0 ? 'nhiều' : 'ít'} hơn thực đơn này khoảng ${Math.round(Math.abs(dk) / 10) * 10} kcal: ${dk > 0 ? 'thêm' : 'bớt'} khoảng ${Math.max(1, Math.round(Math.abs(dk) / 200))} chén cơm hoặc phần tinh bột tương đương.` : '', por >= 1 ? `Đạm: ${dp > 0 ? 'thêm' : 'bớt'} ${por} phần thịt, cá (mỗi phần cỡ lòng bàn tay, khoảng 100 g) để sát mục tiêu ${t.protein} g.` : ''].filter(Boolean).join(' ') + ' '; })()}Số liệu là ước lượng. Ăn ngoài thì giữ nguyên tắc: mỗi bữa có một phần đạm cỡ lòng bàn tay, nửa đĩa rau, cơm vừa phải. Mục tiêu calo của bạn: ${t.kcal} kcal.</p></section>
  <section class="go-sec"><h3>Theo dõi tiến độ</h3><ul class="go-warm">
    <li>Cân mỗi sáng sau khi đi vệ sinh, nhìn trung bình 7 ngày, đừng nhìn từng ngày.</li>
    <li>Đo vòng eo ngang rốn mỗi 2 tuần. Chụp ảnh cùng góc, cùng ánh sáng mỗi tháng.</li>
    <li>Ghi mức tạ và số rep mỗi buổi. Tiến bộ là tạ hoặc rep tăng dần.</li>
    <li>Ngủ đủ 7 tiếng. Thiếu ngủ thì tập nhẹ đi, đừng bỏ hẳn.</li>
  </ul></section>
  <div class="calc-cta card go-book"><div><b>Muốn có người đứng cạnh sửa từng rep?</b><p>Buổi đầu mình xem tư thế, chỉnh giáo án này theo cơ thể bạn. Không ép mua gói.</p></div>
    <div class="calc-cta-btns"><a class="btn btn-main" href="${$('#ga').dataset.zalo}" target="_blank" rel="noopener">Nhắn Zalo hẹn buổi đầu</a></div></div>
  <p class="go-legal">Giáo án tạo tự động từ nguyên tắc tập phổ biến, không thay thế tư vấn y tế. Có bệnh tim mạch, huyết áp, tiểu đường, thoát vị đĩa đệm hoặc đang mang thai: hỏi bác sĩ trước khi tập. Ảnh và clip động tác: free-exercise-db (public domain), gymatlas-media (CC0).</p>`;
  initClips(out);
  out.querySelector('.go-tabs')?.addEventListener('click', (e) => {
    const b = e.target.closest('[role=tab]'); if (!b) return;
    out.querySelectorAll('[role=tab]').forEach((t) => t.setAttribute('aria-selected', t === b));
    out.querySelectorAll('.go-day').forEach((p) => (p.hidden = p.id !== b.getAttribute('aria-controls')));
  });
  $('#ga').hidden = true; out.hidden = false;
  out.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
