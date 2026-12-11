// Viền sáng chạy theo con trỏ trên thẻ .glow (chỉ máy có chuột).
export function initGlow() {
  if (!matchMedia('(hover:hover)').matches) return;
  document.addEventListener('pointermove', (e) => {
    const c = e.target.closest?.('.glow');
    if (!c) return;
    const r = c.getBoundingClientRect();
    c.style.setProperty('--mx', `${e.clientX - r.left}px`);
    c.style.setProperty('--my', `${e.clientY - r.top}px`);
  }, { passive: true });
}
