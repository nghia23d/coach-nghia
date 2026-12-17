// Story kết quả (components/StoryReel.astro): mở dialog, mỗi người DUR ms, chạm trái/phải để lùi/tới, giữ để dừng, vuốt xuống hoặc Esc để đóng.
import { nhacBat, nhacDung, nhacTam, TRACKS } from './reel-nhac.js';
const DUR = 6500;
export function initReel() {
  document.querySelectorAll('[data-reel]').forEach((root) => {
    const dlg = root.querySelector('.reel-dlg'), stage = root.querySelector('.reel-stage');
    const cards = [...root.querySelectorAll('.reel-card')], bars = [...root.querySelectorAll('.reel-bars i')], bubs = [...root.querySelectorAll('.reel-bub')];
    const who = root.querySelector('.reel-who');
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let i = 0, t0 = 0, left = DUR, raf = 0, paused = false, opener = null, bai = -1;
    // Nhạc: mặc định bật, nhớ lựa chọn tắt/bật; mỗi người một bản ngẫu nhiên khác bản trước
    const snd = root.querySelector('.reel-snd');
    let co = localStorage.getItem('reel-nhac') !== '0';
    const veSnd = () => { snd.setAttribute('aria-pressed', co); snd.setAttribute('aria-label', co ? 'Tắt nhạc' : 'Bật nhạc'); };
    const doiBai = () => { if (!co) return; let n; do n = Math.floor(Math.random() * TRACKS.length); while (n === bai && TRACKS.length > 1); bai = nhacBat(n); };
    snd.addEventListener('click', () => { co = !co; localStorage.setItem('reel-nhac', co ? '1' : '0'); veSnd(); co ? doiBai() : nhacDung(); });
    veSnd();
    stage.style.setProperty('--dur', DUR + 'ms');
    // Mũi tên hàng bong bóng: chỉ hiện khi còn người ở phía đó
    const row = root.querySelector('.reel-row'), aL = root.querySelector('.reel-arr-l'), aR = root.querySelector('.reel-arr-r');
    const arr = () => { aL.hidden = row.scrollLeft < 8; aR.hidden = row.scrollLeft + row.clientWidth > row.scrollWidth - 8; };
    aL.addEventListener('click', () => row.scrollBy({ left: -row.clientWidth * 0.8, behavior: 'smooth' }));
    aR.addEventListener('click', () => row.scrollBy({ left: row.clientWidth * 0.8, behavior: 'smooth' }));
    row.addEventListener('scroll', arr, { passive: true }); addEventListener('resize', arr); arr();
    const show = (n) => {
      if (n < 0) n = 0;
      if (n >= cards.length) return close();
      i = n; left = DUR; paused = false; stage.classList.remove('reel-paused');
      cards.forEach((c, k) => { c.hidden = k !== i; c.classList.remove('go'); });
      void cards[i].offsetWidth; cards[i].classList.add('go');
      bars.forEach((b, k) => { b.classList.toggle('done', k < i); b.firstChild.style.transform = k < i ? 'none' : 'scaleX(0)'; });
      doiBai(); bubs[i].classList.add('seen'); row.scrollTo({ left: bubs[i].parentElement.offsetLeft - row.clientWidth / 2 + bubs[i].offsetWidth / 2 });
      who.textContent = `${i + 1}/${cards.length}`;
      cards[i + 1]?.querySelectorAll('img').forEach((im) => { im.loading = 'eager'; });
      t0 = performance.now(); cancelAnimationFrame(raf); if (!still) raf = requestAnimationFrame(tick);
    };
    const tick = (now) => {
      if (!paused) { const p = 1 - (left - (now - t0)) / DUR; bars[i].firstChild.style.transform = `scaleX(${Math.min(1, p)})`; if (p >= 1) return show(i + 1); }
      raf = requestAnimationFrame(tick);
    };
    const pause = (on) => {
      if (still || on === paused) return;
      const now = performance.now();
      if (on) left -= now - t0; else t0 = now;
      paused = on; stage.classList.toggle('reel-paused', on); if (co) nhacTam(on);
    };
    const close = () => { cancelAnimationFrame(raf); if (dlg.open) dlg.close(); };
    dlg.addEventListener('close', () => { cancelAnimationFrame(raf); nhacDung(); document.documentElement.style.overflow = ''; opener?.focus(); });
    bubs.forEach((b) => b.addEventListener('click', () => { opener = b; cards.forEach((c) => c.querySelectorAll('img').forEach((im) => { if (c.dataset.i == b.dataset.i) im.loading = 'eager'; })); dlg.showModal(); document.documentElement.style.overflow = 'hidden'; show(+b.dataset.i); }));
    root.querySelector('.reel-x').addEventListener('click', close);
    root.querySelector('.reel-prev').addEventListener('click', () => show(i - 1));
    root.querySelector('.reel-next').addEventListener('click', () => show(i + 1));
    dlg.addEventListener('click', (e) => { if (e.target === dlg) close(); });
    dlg.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') show(i + 1); if (e.key === 'ArrowLeft') show(i - 1); if (e.key === ' ') { e.preventDefault(); pause(!paused); } });
    // Chạm: giữ > 250ms là dừng; chạm nhanh nửa trái lùi, nửa phải tới; vuốt xuống đóng
    let down = 0, y0 = 0, hold = 0;
    stage.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; down = performance.now(); y0 = e.clientY; hold = setTimeout(() => pause(true), 250); });
    stage.addEventListener('pointerup', (e) => {
      if (!down || e.target.closest('button')) return; clearTimeout(hold);
      const quick = performance.now() - down < 250; down = 0;
      if (e.clientY - y0 > 90) return close();
      if (paused) return pause(false);
      if (quick) { const r = stage.getBoundingClientRect(); show(e.clientX - r.left < r.width / 3 ? i - 1 : i + 1); }
    });
    stage.addEventListener('pointercancel', () => { clearTimeout(hold); down = 0; pause(false); });
  });
}
