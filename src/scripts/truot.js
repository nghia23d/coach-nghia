// Thanh kéo trên điện thoại: Safari iPhone chỉ nhận khi nắm đúng cái núm, chạm vào thanh thì không ăn.
// Ở đây chạm đâu núm chạy tới đó, kéo từ chỗ nào cũng được. Vuốt dọc là cuộn trang (touch-action ở base.css) và số giữ nguyên. Chuột, bàn phím để trình duyệt lo.
export function initTruot() {
  let r = null, x0 = 0, y0 = 0, v0 = '', keo = false; // thanh đang chạm; chỗ đặt ngón tay và số lúc đó
  const thanh = () => { const b = r.getBoundingClientRect(), w = parseFloat(getComputedStyle(r).getPropertyValue('--w')) || 28, lo = +r.min || 0; return { x: b.left + w / 2, dai: b.width - w, w, lo, khoang: +(r.max || 100) - lo }; }; // --w: bề ngang cái núm
  const dat = (v) => { const cu = r.value; r.value = v; if (r.value !== cu) r.dispatchEvent(new Event('input', { bubbles: true })); }; // trình duyệt tự làm tròn theo step
  const toi = (x) => { const t = thanh(); dat(t.lo + Math.min(1, Math.max(0, (x - t.x) / t.dai)) * t.khoang); };
  const trungNum = () => { const t = thanh(); return Math.abs(x0 - t.x - ((v0 - t.lo) / t.khoang) * t.dai) <= t.w / 2; };

  document.addEventListener('pointerdown', (e) => { if (!e.isPrimary) return; r = e.pointerType !== 'mouse' && e.target.matches?.('input[type=range]') ? e.target : null; v0 = r?.value; x0 = e.clientX; y0 = e.clientY; keo = false; });
  document.addEventListener('pointermove', (e) => { if (!r || !e.isPrimary) return; const dx = Math.abs(e.clientX - x0); keo ||= dx > 6 && dx > Math.abs(e.clientY - y0); if (keo) toi(e.clientX); });
  document.addEventListener('pointerup', (e) => { if (!r || !e.isPrimary) return; if (keo || !trungNum()) { toi(e.clientX); r.dispatchEvent(new Event('change', { bubbles: true })); } r = null; }); // trúng núm mà không kéo: để yên, trình duyệt tự nhích
  document.addEventListener('pointercancel', (e) => { if (!r || !e.isPrimary) return; dat(v0); r = null; });
}
