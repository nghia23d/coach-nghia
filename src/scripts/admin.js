// Trang /admin/: đăng nhập bằng mã quản trị, xem số liệu, danh sách khách, đổi trạng thái/ghi chú/ngày hẹn.
// Dữ liệu khách đến từ form công khai nên chỉ đưa vào trang bằng textContent (không innerHTML) để tránh chèn mã.
const KEY = 'coach-admin-key';
const DEMO = {
  statuses: ['Mới', 'Đã liên hệ', 'Hẹn tư vấn', 'Đang tập', 'Tạm dừng', 'Không phù hợp'],
  report: { lead: { total: 5, d7: 3, d30: 5 }, plan: { total: 42, d7: 11 } },
  leads: [
    { row: 6, time: Date.now() - 2 * 3600e3, name: 'Khách mẫu A', phone: '0900000001', goal: 'Giảm mỡ', mode: 'Kèm 1-1 tại phòng gym', note: 'Làm 8h-17h, đau lưng dưới', status: 'Mới', careNote: '', followup: '' },
    { row: 5, time: Date.now() - 26 * 3600e3, name: 'Khách mẫu B', phone: '0900000002', goal: 'Tăng cơ', mode: 'Coaching online', note: 'Ở Đà Nẵng, tập tại nhà', status: 'Đã liên hệ', careNote: 'Gửi giáo án thử 1 tuần', followup: new Date().toISOString().slice(0, 10) },
    { row: 4, time: Date.now() - 3 * 86400e3, name: 'Khách mẫu C', phone: '0900000003', goal: 'Khỏe lưng, đẹp tư thế', mode: 'Chưa biết, cần tư vấn', note: '', status: 'Hẹn tư vấn', careNote: 'Hẹn thứ 7, 9h sáng', followup: '' },
    { row: 3, time: Date.now() - 9 * 86400e3, name: 'Khách mẫu D', phone: '0900000004', goal: 'Giảm mỡ', mode: 'Kèm 1-1 tại phòng gym', note: '', status: 'Đang tập', careNote: 'Tuần 2, cân trung bình -0,4 kg', followup: '' },
    { row: 2, time: Date.now() - 20 * 86400e3, name: 'Khách mẫu E', phone: '0900000005', goal: 'Khỏe tổng thể', mode: 'Coaching online', note: '', status: 'Tạm dừng', careNote: 'Bận dự án tới cuối tháng', followup: '' },
  ],
};

export function initAdmin() {
  const root = document.getElementById('adm'); if (!root) return;
  const $ = (id) => document.getElementById(id), ep = root.dataset.endpoint;
  let data = null, filter = 'all', demo = false;
  const show = (id) => ['admLogin', 'admSetup', 'admMain'].forEach((x) => ($(x).hidden = x !== id));
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const today = () => new Date().toISOString().slice(0, 10);
  const isDue = (l) => l.followup && l.followup <= today() && !['Không phù hợp', 'Tạm dừng'].includes(l.status);

  async function load() {
    if (demo) { data = structuredClone(DEMO); return render(); }
    const key = localStorage.getItem(KEY); if (!key) return show('admLogin');
    $('admUpd').textContent = 'Đang tải…';
    try {
      const r = await fetch(`${ep}?admin=1&key=${encodeURIComponent(key)}&t=${Date.now()}`).then((x) => x.json());
      if (!r.ok) { localStorage.removeItem(KEY); $('admErr').textContent = r.error || 'Không vào được.'; return show('admLogin'); }
      data = r; render();
    } catch { $('admUpd').textContent = 'Lỗi mạng, bấm Tải lại.'; }
  }

  function render() {
    show('admMain'); $('admAct').hidden = false; $('admDemoNote').hidden = !demo;
    $('admUpd').textContent = `Cập nhật ${new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}`;
    const L = data.leads, due = L.filter(isDue).length, R = data.report;
    const stats = [['Khách mới 7 ngày', R.lead.d7], ['Khách 30 ngày', R.lead.d30], ['Tổng khách', R.lead.total], ['Đang tập', L.filter((l) => l.status === 'Đang tập').length], ['Cần gọi hôm nay', due, due ? 'hot' : ''], ['Lượt tạo giáo án', R.plan.total]];
    $('admStats').replaceChildren(...stats.map(([k, v, c]) => { const d = el('div', c); d.append(el('span', '', k), el('b', '', String(v))); return d; }));
    const opts = [['all', 'Tất cả', L.length], ['due', 'Cần gọi', due], ...data.statuses.map((s) => [s, s, L.filter((l) => l.status === s).length])];
    $('admFilter').replaceChildren(...opts.map(([v, t, n]) => { const b = el('button', '', t); b.type = 'button'; b.setAttribute('aria-pressed', filter === v); b.append(el('i', '', ` ${n}`)); b.onclick = () => { filter = v; render(); }; return b; }));
    list();
  }

  function list() {
    const q = $('admQ').value.trim().toLowerCase();
    const rows = data.leads.filter((l) => (filter === 'all' || (filter === 'due' ? isDue(l) : l.status === filter)) && (!q || [l.name, l.phone, l.note, l.careNote, l.goal].join(' ').toLowerCase().includes(q)));
    if (!rows.length) return $('admList').replaceChildren(el('p', 'adm-empty', 'Không có khách nào ở mục này.'));
    $('admList').replaceChildren(...rows.map(card));
  }

  function card(l) {
    const c = el('article', `lead${isDue(l) ? ' due' : ''}`);
    const info = el('div'), h = el('h3', '', l.name);
    const slug = { 'Mới': 's-moi', 'Đang tập': 's-tap' }[l.status] || '';
    h.append(el('span', `st ${slug}`, l.status));
    if (isDue(l)) h.append(el('span', 'due-tag', 'Cần gọi'));
    info.append(h, el('p', 'meta', `${l.phone} · ${l.goal} · ${l.mode} · ${new Date(l.time).toLocaleDateString('vi-VN')}`));
    if (l.note) info.append(el('p', 'note', `“${l.note}”`));
    const care = el('div', 'lead-care');
    const st = el('select'); st.setAttribute('aria-label', 'Trạng thái');
    data.statuses.forEach((s) => { const o = el('option', '', s); o.selected = s === l.status; st.append(o); });
    const fu = el('input'); fu.type = 'date'; fu.value = l.followup || ''; fu.setAttribute('aria-label', 'Hẹn liên hệ lại');
    const note = el('textarea'); note.value = l.careNote || ''; note.placeholder = 'Ghi chú chăm sóc: đã nói gì, hẹn gì…'; note.setAttribute('aria-label', 'Ghi chú chăm sóc');
    const row = el('div', 'row'); row.append(st, fu); care.append(row, note);
    const btns = el('div', 'lead-btns'), tel = l.phone.replace(/\D/g, '');
    const call = el('a', '', 'Gọi'); call.href = `tel:${tel}`;
    const zalo = el('a', '', 'Zalo'); zalo.href = `https://zalo.me/${tel}`; zalo.target = '_blank'; zalo.rel = 'noopener';
    const save = el('button', 'save', 'Lưu'); save.type = 'button';
    save.onclick = async () => {
      save.disabled = true; save.textContent = 'Đang lưu…';
      const upd = { status: st.value, careNote: note.value.slice(0, 1000), followup: fu.value };
      const ok = demo || (await fetch(ep, { method: 'POST', body: new URLSearchParams({ action: 'update', key: localStorage.getItem(KEY), row: l.row, ...upd }) }).then((r) => r.json()).then((r) => r.ok).catch(() => false));
      if (ok) { Object.assign(l, upd); render(); } else { save.disabled = false; save.textContent = 'Lỗi, thử lại'; }
    };
    btns.append(call, zalo, save);
    c.append(info, care, btns);
    return c;
  }

  $('admLogin').addEventListener('submit', (e) => { e.preventDefault(); localStorage.setItem(KEY, e.target.key.value.trim()); e.target.reset(); load(); });
  $('admOut').onclick = () => { localStorage.removeItem(KEY); demo = false; $('admAct').hidden = true; show(ep ? 'admLogin' : 'admSetup'); };
  $('admReload').onclick = load;
  $('admDemo').onclick = () => { demo = true; load(); };
  $('admQ').addEventListener('input', list);
  if (!ep) show('admSetup'); else load();
}
