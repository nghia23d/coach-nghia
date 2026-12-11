// Ô tìm bài ở /blog/: lọc theo tiêu đề và mô tả (không dấu cũng tìm được)
const plain = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
export function initBlogSearch() {
  const q = document.getElementById('bSearch'); if (!q) return;
  const out = document.getElementById('bResults'), base = (document.documentElement.dataset.base || '/').replace(/\/?$/, '/');
  const all = JSON.parse(q.dataset.index).map(([t, id, d]) => ({ t, id, d, k: plain(`${t} ${d}`) }));
  q.addEventListener('input', () => {
    const words = plain(q.value.trim()).split(/\s+/).filter(Boolean);
    if (!words.length) return (out.hidden = true);
    const hits = all.filter((p) => words.every((w) => p.k.includes(w))).slice(0, 8);
    out.replaceChildren(...(hits.length ? hits.map((p) => { const li = document.createElement('li'), a = document.createElement('a'); a.href = `${base}blog/${p.id}/`; const b = document.createElement('b'); b.textContent = p.t; const s = document.createElement('span'); s.textContent = p.d; a.append(b, s); li.append(a); return li; }) : [Object.assign(document.createElement('li'), { textContent: 'Chưa có bài nào khớp. Thử từ khác nhé.' })]));
    out.hidden = false;
  });
}
