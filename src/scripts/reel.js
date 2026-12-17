// Story học viên (components/StoryReel.astro): mỗi ảnh GIAY giây, chạm phải/trái để tới/lùi ảnh, hết ảnh của người này sang người kế,
// giữ để dừng, vuốt xuống hoặc Esc để đóng, phím mũi tên để chuyển. Nhạc nền mỗi người một bản ngẫu nhiên (reel-nhac.js).
import { nhacBat, nhacDung, nhacTam, TRACKS } from './reel-nhac.js';
export function initReel() {
  document.querySelectorAll('[data-reel]').forEach((root) => {
    const DUR = (+root.dataset.giay || 3) * 1000;
    const dlg = root.querySelector('.reel-dlg'), stage = root.querySelector('.reel-stage');
    const users = [...root.querySelectorAll('.reel-user')], bubs = [...root.querySelectorAll('.reel-bub')];
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let u = 0, k = 0, t0 = 0, left = DUR, raf = 0, paused = false, opener = null, bai = -1;
    stage.style.setProperty('--giay', DUR + 'ms');
    // Mũi tên hàng vòng tròn: chỉ hiện khi còn người ở phía đó
    const row = root.querySelector('.reel-row'), aL = root.querySelector('.reel-arr-l'), aR = root.querySelector('.reel-arr-r');
    const arr = () => { aL.hidden = row.scrollLeft < 8; aR.hidden = row.scrollLeft + row.clientWidth > row.scrollWidth - 8; };
    aL.addEventListener('click', () => row.scrollBy({ left: -row.clientWidth * 0.8, behavior: 'smooth' }));
    aR.addEventListener('click', () => row.scrollBy({ left: row.clientWidth * 0.8, behavior: 'smooth' }));
    row.addEventListener('scroll', arr, { passive: true }); addEventListener('resize', arr); arr();
    // Nhạc: mặc định bật, nhớ lựa chọn tắt/bật; đổi bản khi sang người khác
    // Người bật giảm chuyển động: mặc định tắt nhạc, không tự chuyển ảnh (hiện gợi ý chạm)
    let co = still ? localStorage.getItem('reel-nhac') === '1' : localStorage.getItem('reel-nhac') !== '0';
    if (still) root.querySelector('.reel-tap').hidden = false;
    const snds = [...root.querySelectorAll('.reel-snd')];
    const veSnd = () => snds.forEach((b) => { b.setAttribute('aria-pressed', co); b.setAttribute('aria-label', co ? 'Tắt nhạc' : 'Bật nhạc'); });
    const doiBai = () => { if (!co) return; let n; do n = Math.floor(Math.random() * TRACKS.length); while (n === bai && TRACKS.length > 1); bai = nhacBat(n); };
    snds.forEach((b) => b.addEventListener('click', () => { co = !co; localStorage.setItem('reel-nhac', co ? '1' : '0'); veSnd(); co ? doiBai() : nhacDung(); }));
    veSnd();
    const slides = (n) => [...users[n].querySelectorAll('.reel-slide')];
    const bars = (n) => [...users[n].querySelectorAll('.reel-bars b')];
    const go = (nu, nk) => {
      if (nu < 0) { nu = 0; nk = 0; }
      if (nu >= users.length) return close();
      const doiNguoi = nu !== u || !dlg.dataset.on;
      u = nu; k = nk; left = DUR; paused = false; stage.classList.remove('reel-paused');
      users.forEach((el, n) => { el.hidden = n !== u; });
      slides(u).forEach((sl, n) => { sl.hidden = n !== k; });
      const img = slides(u)[k].querySelector('img'); img.style.animation = 'none'; void img.offsetWidth; img.style.animation = '';
      bars(u).forEach((b, n) => { b.style.transform = n < k || (still && n === k) ? 'none' : 'scaleX(0)'; });
      if (doiNguoi) { dlg.dataset.on = '1'; doiBai(); bubs[u].classList.add('seen'); row.scrollTo({ left: bubs[u].parentElement.offsetLeft - row.clientWidth / 2 + bubs[u].offsetWidth / 2 }); }
      // Tải trước ảnh kế tiếp cho khỏi chớp trắng
      const nx = slides(u)[k + 1] || users[u + 1]?.querySelector('.reel-slide'); nx?.querySelector('img') && (nx.querySelector('img').loading = 'eager');
      t0 = performance.now(); cancelAnimationFrame(raf); if (!still) raf = requestAnimationFrame(tick);
    };
    const next = () => (k + 1 < slides(u).length ? go(u, k + 1) : go(u + 1, 0));
    const prev = () => (k > 0 ? go(u, k - 1) : u > 0 ? go(u - 1, slides(u - 1).length - 1) : go(0, 0));
    const tick = (now) => {
      if (!paused) { const p = 1 - (left - (now - t0)) / DUR; bars(u)[k].style.transform = `scaleX(${Math.min(1, p)})`; if (p >= 1) return next(); }
      raf = requestAnimationFrame(tick);
    };
    const pause = (on) => {
      if (still || on === paused) return;
      const now = performance.now();
      if (on) left -= now - t0; else t0 = now;
      paused = on; stage.classList.toggle('reel-paused', on); if (co) nhacTam(on);
    };
    const close = () => { cancelAnimationFrame(raf); if (dlg.open) dlg.close(); };
    dlg.addEventListener('close', () => { cancelAnimationFrame(raf); nhacDung(); delete dlg.dataset.on; document.documentElement.style.overflow = ''; opener?.focus(); });
    bubs.forEach((b) => b.addEventListener('click', () => {
      opener = b; slides(+b.dataset.i)[0].querySelector('img').loading = 'eager';
      dlg.showModal(); document.documentElement.style.overflow = 'hidden'; go(+b.dataset.i, 0);
    }));
    root.querySelectorAll('.reel-x').forEach((b) => b.addEventListener('click', close));
    root.querySelector('.reel-prev').addEventListener('click', prev);
    root.querySelector('.reel-next').addEventListener('click', next);
    dlg.addEventListener('click', (e) => { if (e.target === dlg) close(); });
    dlg.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') next(); if (e.key === 'ArrowLeft') prev(); if (e.key === ' ') { e.preventDefault(); pause(!paused); } });
    // Chạm: giữ > 250ms là dừng; chạm nhanh 1/3 trái lùi, còn lại tới; vuốt xuống đóng
    let down = 0, y0 = 0, hold = 0;
    stage.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; down = performance.now(); y0 = e.clientY; hold = setTimeout(() => pause(true), 250); });
    stage.addEventListener('pointerup', (e) => {
      if (!down || e.target.closest('button')) return; clearTimeout(hold);
      const quick = performance.now() - down < 250; down = 0;
      if (e.clientY - y0 > 90) return close();
      if (paused) return pause(false);
      if (quick) { const r = stage.getBoundingClientRect(); e.clientX - r.left < r.width / 3 ? prev() : next(); }
    });
    stage.addEventListener('pointercancel', () => { clearTimeout(hold); down = 0; pause(false); });
  });
}
