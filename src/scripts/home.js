// Trang chủ: đồng hồ "đã ngồi", chọn vấn đề.
import { initClips } from './clip.js';
export function initHome() {
  sitClock(); pains();
  const them = document.getElementById('chatThem');
  them?.addEventListener('click', () => { const c = them.closest('.chat'), li = c.querySelector('li:nth-child(3)'); c.classList.add('mo'); li.tabIndex = -1; li.focus({ preventScroll: true }); });
}

// Đồng hồ ngồi ở đầu trang. Giờ làm: tính từ 8:30, trừ một tiếng nghỉ trưa (12–13 giờ đứng yên), ngồi đủ 8 tiếng, cuối tuần hoặc trước giờ làm: đếm ngược tới 8:30 của ngày làm kế tiếp, để số luôn chạy.
// Bấm "Vừa đứng dậy? Đếm lại": đếm lại từ lúc bấm, nhớ tới hết ngày (localStorage).
function sitClock() {
  const $ = (id) => document.getElementById(id), h = $('sitH'), m = $('sitM'), note = $('sitNote'), btn = $('sitReset');
  if (!h) return;
  const START = 8.5 * 60, DAY = 8 * 60, TRUA = 12 * 60, KEY = 'dung-day', calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const now = () => { const n = new Date(); return n.getHours() * 60 + n.getMinutes(); }, today = () => new Date().toDateString();
  let up = null, shown = -1, raf = 0;
  try { const [d, t] = (localStorage.getItem(KEY) || '').split('|'); if (d === today() && +t <= now()) up = +t; } catch {}
  const put = (t) => { h.textContent = Math.floor(t / 60); m.textContent = String(Math.floor(t % 60)).padStart(2, '0'); };
  const read = () => {
    const p = now(), thu = new Date().getDay();
    if (up !== null) return [p - up, 'Bạn đã ngồi liền một mạch'];
    const t = p - START - Math.min(60, Math.max(0, p - TRUA)), nghi = thu === 0 || thu === 6;
    if (nghi || t >= DAY || p < START) {
      const ngay = !nghi && p < START ? 0 : thu === 5 ? 3 : thu === 6 ? 2 : 1; // còn mấy ngày nữa tới buổi làm kế tiếp
      return [ngay * 1440 + START - p, nghi ? 'Cuối tuần. 8:30 thứ Hai lại vào ghế, còn' : ngay ? `Hôm nay ngồi đủ 8 tiếng rồi. 8:30 ${ngay > 1 ? 'thứ Hai' : 'mai'} lại vào ghế, còn` : '8:30 sáng nay lại vào ghế, còn'];
    }
    return [t, p > TRUA ? 'Nếu vào làm lúc 8:30, trừ giờ trưa, bạn đã ngồi' : 'Nếu vào làm lúc 8:30, bạn đã ngồi'];
  };
  const tick = (run) => {
    const [t, k] = read(); if (note.textContent !== k) note.textContent = k;
    $('sitSr').textContent = `${Math.floor(t / 60)} tiếng ${t % 60} phút`;
    if (t === shown) return;
    const from = shown < 0 ? 0 : shown, t0 = performance.now(); shown = t; cancelAnimationFrame(raf);
    if (!run || calm) return put(t);
    // Số chạy một lần lúc mở trang và lúc bấm đếm lại
    const step = (x) => { const q = Math.min(1, Math.max(0, x - t0) / 1100), e = 1 - (1 - q) ** 4; put(Math.round(from + (t - from) * e)); if (q < 1) raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step);
  };
  btn.hidden = false;
  btn.addEventListener('click', () => { up = now(); try { localStorage.setItem(KEY, `${today()}|${up}`); } catch {} tick(true); });
  tick(true); setInterval(() => tick(false), 5000);
}

function pains() {
  const grid = document.getElementById('painGrid'), out = document.getElementById('painOut');
  if (!grid) return;
  const go = document.getElementById('painGo'), n = document.getElementById('painN'), fix = document.getElementById('painFix'), hd = fix.parentNode, nho = matchMedia('(max-width:900px)');
  initClips(fix);
  // Dòng đầu chọn sẵn làm mẫu: khách bấm dòng khác thì bỏ chọn mẫu, khỏi phải tự gỡ
  let mau = grid.querySelector('.pain'); if (nho.matches) mau.after(fix);
  grid.addEventListener('click', (e) => {
    const b = e.target.closest('.pain'); if (!b) return;
    if (mau && b !== mau) mau.setAttribute('aria-pressed', 'false'); mau = null;
    b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true');
    const chon = [...grid.querySelectorAll('[aria-pressed=true]')], ids = chon.map((x) => x.dataset.id);
    // Động tác của mục vừa bấm; bỏ chọn thì về mục còn lại. Điện thoại: hiện ngay dưới dòng vừa bấm
    const xem = chon.includes(b) ? b : chon.at(-1) || grid.querySelector('.pain');
    fix.querySelectorAll('figure').forEach((f) => { f.hidden = f.dataset.id !== xem.dataset.id; });
    fix.classList.toggle('mo', ids.length > 0);
    if (nho.matches) xem.after(fix); else if (fix.parentNode !== hd) hd.insertBefore(fix, out);
    out.hidden = !ids.length; n.textContent = ids.length > 1 ? `${ids.length} vấn đề đã chọn` : chon[0]?.querySelector('.pain-t').textContent.toLowerCase();
    go.href = go.href.split('?')[0] + (ids.length ? `?van-de=${ids.join(',')}` : '');
  });
}
