// Header đổi nền khi cuộn, nút menu trên điện thoại.
export function initNav() {
  const hd = document.getElementById('hd'), btn = document.getElementById('burger'), menu = document.getElementById('menu');
  if (!hd) return;
  const solid = () => hd.classList.toggle('solid', scrollY > 20);
  solid(); addEventListener('scroll', solid, { passive: true });
  btn?.addEventListener('click', () => {
    const open = menu.classList.toggle('open');
    btn.setAttribute('aria-expanded', open);
    btn.setAttribute('aria-label', open ? 'Đóng menu' : 'Mở menu');
  });
  menu?.addEventListener('click', (e) => e.target.closest('a') && menu.classList.remove('open'));
}
