// Trang chủ: chọn vấn đề, mở thêm tin nhắn mẫu.
import { initClips } from './clip.js';
export function initHome() {
  pains();
  const them = document.getElementById('chatThem');
  them?.addEventListener('click', () => { const c = them.closest('.chat'), li = c.querySelector('li:nth-child(3)'); c.classList.add('mo'); li.tabIndex = -1; li.focus({ preventScroll: true }); });
}

function pains() {
  const grid = document.getElementById('painGrid'), out = document.getElementById('painOut');
  if (!grid) return;
  const go = document.getElementById('painGo'), n = document.getElementById('painN'), fix = document.getElementById('painFix'), hd = fix.parentNode, nho = matchMedia('(max-width:900px)');
  initClips(fix);
  // Dòng đầu chọn sẵn làm mẫu: khách bấm dòng khác thì bỏ chọn mẫu, khỏi phải tự gỡ
  let mau = grid.querySelector('.pain'); if (nho.matches) mau.after(fix);
  grid.addEventListener('click', (e) => {
    const b = e.target.closest('.pain'); if (!b) return;
    if (mau && b !== mau) mau.setAttribute('aria-pressed', 'false'); mau = null;
    b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true');
    const chon = [...grid.querySelectorAll('[aria-pressed=true]')], ids = chon.map((x) => x.dataset.id);
    // Động tác của mục vừa bấm; bỏ chọn thì về mục còn lại. Điện thoại: hiện ngay dưới dòng vừa bấm
    const xem = chon.includes(b) ? b : chon.at(-1) || grid.querySelector('.pain');
    fix.querySelectorAll('figure').forEach((f) => { f.hidden = f.dataset.id !== xem.dataset.id; });
    fix.classList.toggle('mo', ids.length > 0);
    if (nho.matches) xem.after(fix); else if (fix.parentNode !== hd) hd.insertBefore(fix, out);
    out.hidden = !ids.length; n.textContent = ids.length > 1 ? `${ids.length} vấn đề đã chọn` : chon[0]?.querySelector('.pain-t').textContent.toLowerCase();
    go.href = go.href.split('?')[0] + (ids.length ? `?van-de=${ids.join(',')}` : '');
  });
}
