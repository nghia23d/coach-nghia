// Trang chủ: đồng hồ "đã ngồi", chọn vấn đề, chuyển phiên bản một ngày.
export function initHome() {
  sitClock(); pains(); day(); hard(); term();
}

function sitClock() {
  const v = document.getElementById('sitClock'), bar = document.getElementById('sitBar'), note = document.getElementById('sitNote');
  if (!v) return;
  const START = 8.5 * 3600, DAY = 8 * 3600; // tính từ 8:30, một ngày làm 8 tiếng
  const tick = () => {
    const n = new Date(), s = n.getHours() * 3600 + n.getMinutes() * 60 + n.getSeconds() - START;
    const sat = Math.min(Math.max(s, 0), DAY + 3600 * 2);
    const p = (x) => String(Math.floor(x)).padStart(2, '0');
    v.textContent = `${p(sat / 3600)}:${p((sat % 3600) / 60)}:${p(sat % 60)}`;
    bar.style.width = `${Math.min(100, (sat / DAY) * 100)}%`;
    if (s <= 0) note.textContent = 'Chưa vào ca. Tranh thủ đi bộ vài phút trước khi ngồi nhé.';
    else if (s > DAY + 3600) { v.textContent = '08:00:00+'; note.textContent = 'Hết ca rồi. Hôm nay bạn đã ngồi hơn 8 tiếng, tối nay vận động chút nhé.'; }
    else if (s > DAY) note.textContent = 'Quá 8 tiếng rồi. Đứng dậy vươn vai đi, mình đợi.';
  };
  tick(); setInterval(tick, 1000);
}

function pains() {
  const grid = document.getElementById('painGrid'), out = document.getElementById('painOut');
  if (!grid) return;
  const go = document.getElementById('painGo'), n = document.getElementById('painN');
  grid.addEventListener('click', (e) => {
    const b = e.target.closest('.pain'); if (!b) return;
    b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true');
    const ids = [...grid.querySelectorAll('[aria-pressed=true]')].map((x) => x.dataset.id);
    out.hidden = !ids.length; n.textContent = ids.length;
    go.href = go.href.split('?')[0] + (ids.length ? `?van-de=${ids.join(',')}` : '');
  });
}

function day() {
  const tl = document.getElementById('dayTl'); if (!tl) return;
  const seg = tl.closest('section').querySelector('.seg');
  seg.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    seg.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', x === b));
    seg.classList.toggle('r', b.dataset.v === 'new');
    tl.dataset.v = b.dataset.v;
  });
}

// Thẻ "những ngày khó": bấm để lật xem cách xử lý
function hard() {
  document.getElementById('hardGrid')?.addEventListener('click', (e) => {
    const b = e.target.closest('.hard'); if (b) b.setAttribute('aria-expanded', b.getAttribute('aria-expanded') !== 'true');
  });
}

// Terminal ở hero: gõ từng dòng kết quả "quét" (giờ ngồi lấy từ đồng hồ bên cạnh)
function term() {
  const pre = document.getElementById('term'); if (!pre) return;
  const out = document.getElementById('termOut'), lines = JSON.parse(pre.dataset.lines);
  const sit = () => document.getElementById('sitClock')?.textContent || '';
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const add = (cls, txt) => { const s = document.createElement('span'); s.className = cls; s.textContent = txt; out.append(s); return s; };
  if (calm) return lines.forEach(([c, t]) => add(c, t.replace('{sit}', sit())));
  let i = 0;
  const next = () => {
    if (i >= lines.length) return;
    const [c, t] = lines[i++], full = t.replace('{sit}', sit()), s = add(c, '');
    let j = 0; const type = () => { s.textContent = full.slice(0, ++j); if (j < full.length) setTimeout(type, 22); else setTimeout(next, i === 1 ? 500 : 260); };
    type();
  };
  setTimeout(next, 900);
}

