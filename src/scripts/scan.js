// "10 năm tích tụ": cuộn trong #quet-tu-the → đổi ảnh (0..6), lỗi mọc trên người, đếm giờ ngồi.
// Ảnh 0–3: tích tụ (viền đỏ dày dần, ảnh hòa mượt sang nhau); 4: quyết định (đứng thẳng, chỉ hết lỗi dáng); 5: đang tập (tia xanh quét qua, lỗi còn lại đổi sang xanh = đã sửa); 6: bây giờ, sạch lỗi.
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (k) => k * k * (3 - 2 * k);
const fmt = (n) => Math.round(n).toLocaleString('vi-VN');
const put = (el, text, cls) => { if (el.textContent !== text) el.textContent = text; if (cls !== undefined && el.className !== cls) el.className = cls; };
const LABELS = { 4: 'Ngày quyết định', 5: 'Những tháng sau', 6: 'Bây giờ' };

const NAM = [1, 3, 6, 10]; // số năm của bốn ảnh đầu, khớp STAGES trong Scan.astro

export function initScan() {
  const sec = document.getElementById('quet-tu-the'); if (!sec) return;
  const $ = (id) => document.getElementById(id);
  const LOAD = JSON.parse(sec.dataset.load), BUGS = JSON.parse(sec.dataset.bugs), N = LOAD.length - 1;
  const imgs = [...sec.querySelectorAll('.scan-frame img')], tags = [...$('scBugTags').children];
  const stages = [...$('scStages').children], clock = $('scClock'), zoom = $('scZoom');
  const frame = sec.querySelector('.scan-frame'), hours = $('scHours'), snack = $('scSnack'), load = $('scLoad'), bar = $('scBar');
  let last = -1;
  // Giải mã ảnh trước, tránh khựng ở lần đầu ảnh hiện lên
  imgs.forEach((im) => im.decode?.().catch(() => {}));

  const draw = (k) => {
    // Mỗi ảnh đứng yên một lúc rồi mới chuyển: đoạn 0.25–0.8 của mỗi khoảng là chuyển cảnh
    const raw = k * N, i0 = Math.min(N - 1, Math.floor(raw)), t = ease(clamp((raw - i0 - 0.25) / 0.55)), f = i0 + t, s = Math.round(f);
    imgs.forEach((im, i) => { const o = i <= s ? '1' : '0'; if (im.style.opacity !== o) im.style.opacity = o; }); // đổi hẳn ở mốc (CSS mờ nhanh .35s): dừng cuộn chỗ nào cũng chỉ thấy một người
    stages.forEach((li, i) => li.classList.toggle('on', i === s));
    const q = Math.min(f, 2.999), a = Math.floor(q), yrs = Math.round(NAM[a] + (NAM[a + 1] - NAM[a]) * (q - a));
    const nhan = s < 4 ? `Năm ${yrs}` : LABELS[s]; // năm chạy cùng số giờ, luôn khớp nhau
    put(clock, nhan, 'scan-clock' + (s >= 4 ? ' good' : s ? ' bad' : '') + (nhan.length > 7 ? ' long' : ''));
    // Năm càng lâu: ảnh càng sát vào người, viền đỏ càng dày; quyết định xong thì trả lại
    const heavy = f < 3.6 ? clamp(f / 3) : clamp(1 - (raw - 3.6) / 0.4);
    const phong = Math.min(clamp(f / 3), clamp((3.5 - f) / 0.25)); // ảnh "quyết định" người đứng cao: thu phóng về 1 trước khi nó hiện, đầu khỏi bị cắt
    zoom.style.transform = `scale(${(1 + 0.07 * ease(phong)).toFixed(4)})`;
    frame.style.setProperty('--danger', (0.42 * heavy).toFixed(3));
    sec.classList.toggle('crit', f > 2.6 && raw < 3.7);
    sec.classList.toggle('bad', f > 0.5 && raw < 3.8);
    sec.classList.toggle('done', s === N);
    // Tia quét lúc ảnh "đang tập" đứng yên (raw 4.62 → 5.2): đi tới đâu lỗi xanh tới đó. Quét ở ngày quyết định thì như vừa đứng dậy đã hết hết triệu chứng
    const beam = clamp((raw - 4.62) / 0.58), beaming = beam > 0 && beam < 1;
    sec.classList.toggle('beaming', beaming); frame.style.setProperty('--beam', `${(beam * 105 - 3).toFixed(2)}%`);
    BUGS.forEach((b, j) => {
      const el = tags[j], [x, y] = b.pos[s], L = `${x}%`, T = `${y}%`;
      if (el.style.left !== L) el.style.left = L; if (el.style.top !== T) el.style.top = T;
      el.classList.toggle('l', b.side === 'l' && x > 19); // sát mép trái thì lật nhãn sang phải cho khỏi bị cắt
      const on = f >= b.from - 0.45 + j * 0.05 && raw < 5.28 + j * 0.03, fixed = raw >= 5.2 || (b.dang && s >= 4) || (beaming && beam * 105 - 3 > y);
      el.classList.toggle('on', on); el.classList.toggle('fixed', fixed);
    });
    put(hours, fmt(yrs * 2000));
    put(snack, `${fmt(yrs * 250)} lần`, f > 0.5 && f < 4 ? 'bad' : '');
    const ld = LOAD[i0] + (LOAD[Math.min(N, i0 + 1)] - LOAD[i0]) * t;
    put(load, `${Math.round(ld)} kg`, ld > 10 ? 'bad' : f > 4 ? 'good' : '');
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
