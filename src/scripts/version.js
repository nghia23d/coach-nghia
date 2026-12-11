// Luôn dùng bản mới nhất: hỏi version.json (bỏ qua cache) khi mở trang, khi quay lại tab và mỗi 5 phút.
// Có bản mới: tự tải lại; nếu khách đang điền form/giáo án thì hiện thông báo để họ tự bấm (không mất dữ liệu).
export function initVersion() {
  const cur = document.querySelector('meta[name=build]')?.content; if (!cur) return;
  const base = (document.documentElement.dataset.base || '/').replace(/\/?$/, '/');
  const busy = () => {
    const ga = document.getElementById('ga'), out = document.getElementById('gaOut');
    const typing = [...document.querySelectorAll('input:not([type=hidden]):not([type=radio]):not([type=checkbox]):not([type=search]),textarea')].some((i) => i.value && i.offsetParent);
    return typing || (out && !out.hidden) || (ga && ga.querySelector('.ga-step:not([hidden])') !== ga.querySelector('.ga-step'));
  };
  const toast = () => {
    if (document.getElementById('newVer')) return;
    const t = document.createElement('div'); t.id = 'newVer'; t.className = 'new-ver'; t.setAttribute('role', 'status');
    const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Tải lại'; b.onclick = () => location.reload();
    t.append('Có bản mới của trang. ', b); document.body.append(t);
  };
  const check = () => fetch(`${base}version.json?t=${Date.now()}`, { cache: 'no-store' }).then((r) => r.json()).then(({ v }) => {
    if (!v || v === cur) return;
    const key = `reload-${v}`;
    if (busy() || sessionStorage.getItem(key)) return toast();
    sessionStorage.setItem(key, '1'); location.reload();
  }).catch(() => {});
  check();
  document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && check());
  setInterval(() => document.visibilityState === 'visible' && check(), 5 * 60 * 1000);
}
