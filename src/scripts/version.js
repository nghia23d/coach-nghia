// Mỗi lần mở trang: hỏi version.json (bỏ qua cache). Server có bản build mới hơn thì tải lại 1 lần.
export function initVersion() {
  const cur = document.querySelector('meta[name=build]')?.content; if (!cur) return;
  const base = (document.documentElement.dataset.base || '/').replace(/\/?$/, '/');
  fetch(`${base}version.json?t=${Date.now()}`, { cache: 'no-store' }).then((r) => r.json()).then(({ v }) => {
    const key = `reload-${v}`;
    if (v && v !== cur && !sessionStorage.getItem(key)) { sessionStorage.setItem(key, '1'); location.reload(); }
  }).catch(() => {});
}
