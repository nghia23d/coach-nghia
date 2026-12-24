// Header đổi nền khi cuộn, nút menu trên điện thoại.
export function initNav() {
  const hd = document.getElementById('hd'), btn = document.getElementById('burger'), menu = document.getElementById('menu');
  if (!hd) return;
  const solid = () => hd.classList.toggle('solid', scrollY > 20);
  solid(); addEventListener('scroll', solid, { passive: true });
  // Mỗi màn chỉ một nút đặc: khi không còn thấy nút chính nào của trang thì nút trên thanh mới tô đặc
  const thay = new Set(), io = new IntersectionObserver((es) => { for (const e of es) thay[e.isIntersecting ? 'add' : 'delete'](e.target); hd.classList.toggle('vien', thay.size > 0); }, { rootMargin: '-72px 0px 0px' });
  const nut = document.querySelectorAll('main :is(.btn-main,.c-zalo)'); nut.forEach((b) => io.observe(b)); if (!nut.length) hd.classList.remove('vien');
  // Mở menu: khóa cuộn trang bên dưới (html.menu-open), nút đổi thành X; Esc hoặc bấm link thì đóng
  const set = (open) => {
    menu.classList.toggle('open', open); document.documentElement.classList.toggle('menu-open', open);
    btn.setAttribute('aria-expanded', open); btn.setAttribute('aria-label', open ? 'Đóng menu' : 'Mở menu');
  };
  btn?.addEventListener('click', () => set(!menu.classList.contains('open')));
  menu?.addEventListener('click', (e) => e.target.closest('a') && set(false));
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu?.classList.contains('open')) { set(false); btn.focus(); } });
}
