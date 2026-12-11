// Hiệu ứng "wow" nhẹ, không thư viện: chữ hero bay lên từng từ, đếm số, thẻ nghiêng theo chuột,
// nút chính hút theo chuột, thanh tiến độ cuộn. Tắt hết khi máy bật giảm chuyển động.
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mouse = matchMedia('(hover:hover) and (pointer:fine)').matches;

export function initFx() {
  if (calm) return;
  splitWords(); counters(); progress();
  if (mouse) { tilt(); magnet(); }
}

// Tách tiêu đề [data-split] thành từng từ (giữ nguyên thẻ con như .hl) để CSS cho bay lên lần lượt
function splitWords() {
  document.querySelectorAll('[data-split]').forEach((h) => {
    let i = 0;
    const wrap = (node) => [...node.childNodes].forEach((n) => {
      if (n.nodeType === 3) {
        const f = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach((w) => {
          if (!w.trim()) return f.append(w);
          const s = document.createElement('span'); s.className = 'w'; s.style.setProperty('--i', i++);
          s.innerHTML = '<span></span>'; s.firstChild.textContent = w; f.append(s);
        });
        n.replaceWith(f);
      } else if (n.nodeType === 1) wrap(n);
    });
    wrap(h); h.classList.add('split');
  });
}

// <b data-count="10">10+</b>: đếm từ 0 tới số khi cuộn tới
function counters() {
  const els = document.querySelectorAll('[data-count]'); if (!els.length) return;
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return; io.unobserve(e.target);
    const el = e.target, to = +el.dataset.count, tail = el.textContent.replace(/^[\d.,]+/, ''), t0 = performance.now();
    const step = (t) => { const k = Math.min(1, (t - t0) / 1400), v = Math.round(to * (1 - (1 - k) ** 3)); el.textContent = v + tail; if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }), { threshold: 0.6 });
  els.forEach((e) => io.observe(e));
}

function progress() {
  const bar = document.getElementById('scrollBar'); if (!bar) return;
  const upd = () => (bar.style.transform = `scaleX(${scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight)})`);
  addEventListener('scroll', upd, { passive: true }); upd();
}

// Thẻ .tilt nghiêng nhẹ theo vị trí chuột
function tilt() {
  document.querySelectorAll('.tilt').forEach((c) => {
    c.addEventListener('pointermove', (e) => {
      const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      c.style.transform = `perspective(900px) rotateX(${(-y * 6).toFixed(2)}deg) rotateY(${(x * 8).toFixed(2)}deg) translateY(-4px)`;
    });
    c.addEventListener('pointerleave', () => (c.style.transform = ''));
  });
}

// Nút chính hơi "hút" theo chuột
function magnet() {
  document.querySelectorAll('.btn-main').forEach((b) => {
    b.addEventListener('pointermove', (e) => {
      const r = b.getBoundingClientRect();
      b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.18}px,${(e.clientY - r.top - r.height / 2) * 0.3}px)`;
    });
    b.addEventListener('pointerleave', () => (b.style.transform = ''));
  });
}
