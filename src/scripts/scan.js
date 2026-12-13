// "10 năm tích tụ": cuộn trong #quet-tu-the → đổi ảnh (0..6), lỗi mọc trên người, đếm giờ ngồi, hiện log.
// Ảnh 0–3: tích tụ (viền đỏ dày dần, chuyển cảnh nhiễu); 4: quyết định (tia xanh quét qua, lỗi chuyển xanh); 5: đang tập; 6: bây giờ.
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (k) => k * k * (3 - 2 * k);
const fmt = (n) => Math.round(n).toLocaleString('vi-VN');
const put = (el, text, cls) => { if (el.textContent !== text) el.textContent = text; if (cls !== undefined && el.className !== cls) el.className = cls; };
const LABELS = ['Năm 1', 'Năm 3', 'Năm 6', 'Năm 10', 'Ngày quyết định', 'Những tháng sau', 'Bây giờ'];

export function initScan() {
  const sec = document.getElementById('quet-tu-the'); if (!sec) return;
  const $ = (id) => document.getElementById(id);
  const LOAD = JSON.parse(sec.dataset.load), BUGS = JSON.parse(sec.dataset.bugs), N = LOAD.length - 1;
  const imgs = [...sec.querySelectorAll('.scan-frame img')], tags = [...$('scBugTags').children];
  const stages = [...$('scStages').children], logs = [...$('scLog').children], clock = $('scClock'), zoom = $('scZoom');
  const frame = sec.querySelector('.scan-frame'), hours = $('scHours'), snack = $('scSnack'), load = $('scLoad'), bugs = $('scBugs'), bar = $('scBar');
  let last = -1;
  // Giải mã ảnh trước, tránh khựng ở lần đầu ảnh hiện lên
  imgs.forEach((im) => im.decode?.().catch(() => {}));

  const draw = (k) => {
    // Mỗi ảnh đứng yên một lúc rồi mới chuyển: đoạn 0.35–0.75 của mỗi khoảng là chuyển cảnh
    const raw = k * N, i0 = Math.min(N - 1, Math.floor(raw)), t = ease(clamp((raw - i0 - 0.35) / 0.4)), f = i0 + t, s = Math.round(f);
    imgs.forEach((im, i) => {
      const o = String(i <= i0 ? 1 : i === i0 + 1 ? +t.toFixed(3) : 0);
      if (im.style.opacity !== o) im.style.opacity = o;
      im.classList.toggle('glitch', i === i0 + 1 && i <= 3 && t > 0.04 && t < 0.96);
    });
    stages.forEach((li, i) => li.classList.toggle('on', i === s));
    put(clock, LABELS[s], 'scan-clock' + (s >= 4 ? ' good' : s ? ' bad' : '') + (LABELS[s].length > 7 ? ' long' : ''));
    logs.forEach((li) => li.classList.toggle('in', +li.dataset.s <= s));
    // Năm càng lâu: ảnh càng sát vào người, viền đỏ càng dày; quyết định xong thì trả lại
    const heavy = f < 3.6 ? clamp(f / 3) : clamp(1 - (raw - 3.6) / 0.4);
    zoom.style.transform = `scale(${(1 + 0.07 * ease(heavy)).toFixed(4)})`;
    frame.style.setProperty('--danger', (0.8 * heavy).toFixed(3));
    sec.classList.toggle('crit', f > 2.6 && raw < 3.7);
    sec.classList.toggle('bad', f > 0.5 && raw < 3.8);
    // Tia quét lúc ảnh "quyết định" đứng yên (raw 3.8 → 4.35): đi tới đâu lỗi xanh tới đó
    const beam = clamp((raw - 3.8) / 0.55), beaming = beam > 0 && beam < 1;
    sec.classList.toggle('beaming', beaming); frame.style.setProperty('--beam', `${(beam * 105 - 3).toFixed(2)}%`);
    let open = 0;
    BUGS.forEach((b, j) => {
      const el = tags[j], p0 = b.pos[i0], p1 = b.pos[Math.min(N, i0 + 1)], y = p0[1] + (p1[1] - p0[1]) * t;
      const x = p0[0] + (p1[0] - p0[0]) * t;
      const L = `${x.toFixed(2)}%`, T = `${y.toFixed(2)}%`;
      if (el.style.left !== L) el.style.left = L; if (el.style.top !== T) el.style.top = T;
      el.classList.toggle('l', b.side === 'l' && x > 19); // sát mép trái thì lật nhãn sang phải cho khỏi bị cắt
      const on = f >= b.from - 0.45 + j * 0.05 && raw < 5.5, fixed = raw >= 4.35 || (beaming && beam * 105 - 3 > y);
      el.classList.toggle('on', on); el.classList.toggle('fixed', fixed);
      if (on && !fixed) open++;
    });
    const yrs = 1 + 9 * clamp(f / 3);
    put(hours, fmt(Math.round(yrs * 20) * 100));
    put(snack, `${fmt(Math.round(yrs * 25) * 10)} lần`, f > 0.5 && f < 4 ? 'bad' : '');
    const ld = LOAD[i0] + (LOAD[Math.min(N, i0 + 1)] - LOAD[i0]) * t;
    put(load, `${Math.round(ld)} kg`, ld > 10 ? 'bad' : f > 4 ? 'good' : '');
    put(bugs, String(open), open ? 'bad' : f > 4 ? 'good' : '');
    bar.style.transform = `scaleX(${k.toFixed(4)})`;
  };

  // Bánh xe chuột nhảy từng nấc: cho hiệu ứng trượt mượt tới vị trí cuộn thay vì giật theo nấc
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let target = 0, cur = -1, raf = 0, prev = 0;
  // Lúc CSS chưa áp (trang vừa mở) section có thể cao bằng màn hình: chia cho 0 ra NaN, nên chặn lại
  const progress = () => { const r = sec.getBoundingClientRect(), h = r.height - innerHeight; return h > 0 ? clamp(-r.top / h) : 0; };
  const loop = (now) => {
    raf = 0;
    if (!(cur >= 0)) cur = target;
    const d = target - cur, a = still ? 1 : 1 - Math.pow(0.84, clamp((now - prev) / 16.7, 0.5, 4));
    // now của rAF có thể sớm hơn prev (lấy lúc cuộn): chặn để không trượt ngược ra ngoài [0, 1]
    prev = now; cur = Math.abs(d) < 0.0004 ? target : clamp(cur + d * a);
    if (Math.abs(cur - last) >= 0.0002) { last = cur; draw(cur); }
    if (cur !== target) raf = requestAnimationFrame(loop);
  };
  const kick = () => { target = progress(); if (!raf) { prev = performance.now(); raf = requestAnimationFrame(loop); } };
  addEventListener('scroll', kick, { passive: true });
  addEventListener('resize', kick);
  kick();
}
