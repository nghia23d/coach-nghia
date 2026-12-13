// Ô tìm bài ở /blog/: tìm theo tiêu đề, danh mục, mô tả và các mục (## ...) trong bài, không dấu cũng được.
// Xếp hạng theo chỗ khớp (tiêu đề > danh mục > mô tả > mục trong bài) và tô sáng từ khớp.
// Gõ có dấu thì so có dấu ("mỡ" không khớp "một"), gõ không dấu thì bỏ dấu; luôn khớp từ đầu một tiếng.
export const plain = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();

// Các khoảng [đầu, cuối) trong text gốc khớp với từ khóa (đã bỏ dấu), gộp khoảng chồng nhau
const lower = (s) => s.normalize('NFC').toLowerCase();
const isAcc = (w) => plain(w) !== w;
// Chuỗi đã chuẩn hóa để so: dấu câu thành khoảng trắng, có khoảng trắng đầu để khớp " từ"
const key = (s) => { const k = ` ${s.replace(/[^\p{L}\p{N}]+/gu, ' ')}`; return [plain(k), lower(k)]; };
const has = (k, w) => k[isAcc(w) ? 1 : 0].includes(` ${w}`);
const word = /[\p{L}\p{N}]/u;
export function ranges(text, words) {
  const chars = Array.from(text.normalize('NFC')), map = [], ps = ['', '']; 
  chars.forEach((c, i) => { const lo = c.toLowerCase(); for (const x of plain(c)) { ps[0] += x; map.push(i); } ps[1] += lo.length === 1 ? lo : c; });
  const rs = [];
  for (const w of words) { const s = ps[isAcc(w) ? 1 : 0], m = isAcc(w) ? null : map;
    for (let at = s.indexOf(w); at >= 0; at = s.indexOf(w, at + 1)) if (!at || !word.test(s[at - 1])) rs.push(m ? [m[at], m[at + w.length - 1] + 1] : [at, at + w.length]); }
  rs.sort((a, b) => a[0] - b[0]);
  const out = []; for (const r of rs) { const last = out[out.length - 1]; if (last && r[0] <= last[1]) last[1] = Math.max(last[1], r[1]); else out.push(r); }
  return { chars, out };
}
function marked(tag, text, words, cls) {
  const el = document.createElement(tag); if (cls) el.className = cls;
  const { chars, out } = ranges(text, words); let i = 0;
  for (const [a, b] of out) { if (a > i) el.append(chars.slice(i, a).join('')); const m = document.createElement('mark'); m.textContent = chars.slice(a, b).join(''); el.append(m); i = b; }
  if (i < chars.length) el.append(chars.slice(i).join(''));
  return el;
}

const W = { t: 8, c: 4, d: 3, h: 2 };
// all = true: bài phải chứa mọi từ; false: chứa từ nào tính từ đó (dùng khi không bài nào đủ)
export function score(p, words, all = true) {
  let s = 0, hit = 0;
  for (const w of words) {
    let ws = 0;
    for (const f in W) if (has(p.k[f], w)) ws += W[f];
    if (ws) hit++; else if (all) return 0;
    s += ws;
  }
  // Cả cụm đứng liền nhau ("dau lung") được cộng thêm, để "đau lưng" xếp trên "bắt đầu ... lưng"
  if (words.length > 1) for (const f in W) if (has(p.k[f], words.join(' '))) s += W[f] * 3;
  return hit ? s + hit * 10 : 0;
}

export function initBlogSearch() {
  const q = document.getElementById('bSearch'); if (!q) return;
  const out = document.getElementById('bResults'), base = (document.documentElement.dataset.base || '/').replace(/\/?$/, '/');
  const all = JSON.parse(q.dataset.index).map(([t, id, d, c = '', h = '']) => ({ t, id, d, c, h: h ? h.split('|') : [], k: { t: key(t), d: key(d), c: key(c), h: key(h) } }));
  const links = () => [...out.querySelectorAll('a')];
  const run = () => {
    const words = [...new Set(lower(q.value).split(/[^\p{L}\p{N}]+/u).filter(Boolean))];
    if (!words.length) return (out.hidden = true);
    let hits = all.map((p) => [score(p, words), p]).filter((x) => x[0]), loose = false;
    if (!hits.length && words.length > 1) { hits = all.map((p) => [score(p, words, false), p]).filter((x) => x[0]); loose = true; }
    const total = hits.length; hits = hits.sort((a, b) => b[0] - a[0]).slice(0, 8).map((x) => x[1]);
    const count = Object.assign(document.createElement('li'), { className: 'b-count', textContent: !hits.length ? 'Chưa có bài nào khớp. Thử từ khác, ví dụ: giảm mỡ, đau lưng, creatine.' : loose ? 'Không bài nào khớp đủ các từ, đây là các bài gần nhất:' : total > 8 ? `${total} bài khớp, đây là 8 bài sát nhất:` : `${total} bài khớp` });
    out.replaceChildren(count, ...hits.map((p) => {
      const li = document.createElement('li'), a = document.createElement('a'); a.href = `${base}blog/${p.id}/`;
      a.append(marked('b', p.t, words), marked('span', p.d, words));
      // Từ khóa chỉ có trong các mục của bài thì chỉ ra mục đó
      const only = words.filter((w) => !has(p.k.t, w) && !has(p.k.d, w) && has(p.k.h, w));
      const sec = only.length && p.h.find((x) => only.some((w) => has(key(x), w)));
      if (sec) { const s = marked('small', sec, words, 'b-in'); s.prepend('Trong bài: '); a.append(s); }
      if (p.c) a.append(marked('em', p.c, words, 'b-cat'));
      li.append(a); return li;
    }));
    out.hidden = false;
  };
  q.addEventListener('input', run);
  q.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); links()[0]?.focus(); }
    else if (e.key === 'Enter') { const a = links()[0]; if (a) { e.preventDefault(); location.href = a.href; } }
    else if (e.key === 'Escape') { q.value = ''; out.hidden = true; }
  });
  out.addEventListener('keydown', (e) => {
    const ls = links(), i = ls.indexOf(document.activeElement); if (i < 0) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); ls[i + 1]?.focus(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); (ls[i - 1] || q).focus(); }
    else if (e.key === 'Escape') q.focus();
  });
  const pre = new URLSearchParams(location.search).get('q'); if (pre) { q.value = pre; run(); }
}
