// Header đổi nền khi cuộn, nút menu trên điện thoại.
export function initNav() {
  const hd = document.getElementById('hd'), btn = document.getElementById('burger'), menu = document.getElementById('menu');
  if (!hd) return;
  const solid = () => hd.classList.toggle('solid', scrollY > 20);
  solid(); addEventListener('scroll', solid, { passive: true });
  // Mở menu: khóa cuộn trang bên dưới (html.menu-open), nút đổi thành X; Esc hoặc bấm link thì đóng
  const set = (open) => {
    menu.classList.toggle('open', open); document.documentElement.classList.toggle('menu-open', open);
    btn.setAttribute('aria-expanded', open); btn.setAttribute('aria-label', open ? 'Đóng menu' : 'Mở menu');
  };
  btn?.addEventListener('click', () => set(!menu.classList.contains('open')));
  menu?.addEventListener('click', (e) => e.target.closest('a') && set(false));
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu?.classList.contains('open')) { set(false); btn.focus(); } });
}
