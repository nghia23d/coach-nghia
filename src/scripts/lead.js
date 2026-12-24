// Form liên hệ: có sheetEndpoint thì gửi vào Google Sheet, không thì chép nội dung và mở Zalo.
// Kèm hàm logPlan: ghi lượt tạo giáo án (không thông tin cá nhân).
// Zalo và địa chỉ Google Sheet đọc từ <html data-zalo data-endpoint> (Base.astro), không import config.mjs:
// file JS không bị khóa bằng mật khẩu, import vào là lộ số điện thoại.
const SITE = { zalo: document.documentElement.dataset.zalo, sheetEndpoint: document.documentElement.dataset.endpoint };

export function initLead() {
  const form = document.getElementById('lead'); if (!form) return;
  const err = document.getElementById('leadErr'), ok = document.getElementById('leadOk');
  const goal = new URLSearchParams(location.search).get('muc-tieu'); if (goal && form.goal) form.goal.value = goal;
  // Chỉ ghi những ý khách đã chọn
  const soan = (f, phone) => {
    const y = [...(f.phone ? [['Tên', f.name.value.trim()], ['SĐT', phone]] : []), ['Mục tiêu', f.goal.value], ['Hình thức', f.mode.value], ['Ghi chú', f.note.value.trim()]].filter(([, v]) => v);
    return y.length ? `Chào Nghĩa, mình muốn được tư vấn:${y.map(([k, v]) => `\n- ${k}: ${v}`).join('')}` : 'Chào Nghĩa, mình ngồi văn phòng cả ngày, muốn hỏi lịch tập.';
  };
  // "?&body=" chạy được trên cả iPhone lẫn Android
  document.getElementById('leadSms')?.addEventListener('click', (e) => { e.currentTarget.href = `sms:${form.dataset.sms}?&body=${encodeURIComponent(soan(form.elements))}`; });
  const xem = document.getElementById('leadXem'), hien = () => { xem.textContent = soan(form.elements); }; if (xem) { hien(); form.addEventListener('input', hien); }
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const f = form.elements, phone = f.phone?.value.replace(/[\s.\-()]/g, ''); // chưa có Google Sheet thì form không hỏi tên, số: Zalo đã có sẵn
    const bad = !f.phone ? [] : [['name', f.name.value.trim().length >= 2], ['phone', /^(0|\+?84)\d{9}$/.test(phone)]].filter(([k, v]) => (f[k].setAttribute('aria-invalid', !v), !v));
    if (bad.length) { err.textContent = bad[0][0] === 'phone' ? 'Số điện thoại chưa đúng: đủ 10 số, bắt đầu bằng 0.' : 'Điền họ tên giúp mình.'; f[bad[0][0]].focus(); return; }
    err.textContent = '';
    const msg = soan(f, phone);
    if (SITE.sheetEndpoint) {
      const btn = form.querySelector('[type=submit]'); btn.disabled = true;
      const data = new URLSearchParams(new FormData(form)); data.set('phone', phone); data.set('page', location.pathname);
      // Apps Script không trả CORS nên gửi no-cors; chỉ lỗi mạng mới tính là thất bại
      fetch(SITE.sheetEndpoint, { method: 'POST', mode: 'no-cors', body: data })
        .then(() => { form.reset(); ok.textContent = '✓ Đã nhận. Nghĩa sẽ gọi hoặc nhắn Zalo cho bạn trong ngày.'; }, () => { err.textContent = 'Chưa gửi được. Bấm nút Zalo bên cạnh để nhắn trực tiếp.'; })
        .finally(() => (btn.disabled = false));
      return;
    }
    // Một lần bấm: chép xong thì mở Zalo luôn. Lời dặn và nút vẫn nằm lại ở đây, phòng khi trình duyệt chặn mở tab hoặc khách quay lại
    const nut = Object.assign(document.createElement('a'), { href: SITE.zalo, target: '_blank', rel: 'noopener', className: 'btn btn-main', textContent: 'Mở lại Zalo' });
    (navigator.clipboard?.writeText(msg) || Promise.reject()).then(() => {
      const cach = matchMedia('(hover:hover) and (pointer:fine)').matches ? `bấm vào ô chat, nhấn ${/Mac/.test(navigator.platform) ? '⌘V' : 'Ctrl+V'}` : 'nhấn giữ ô chat, chọn Dán';
      ok.replaceChildren(`Đã chép tin ở trên. Trong Zalo, ${cach} rồi bấm Gửi.`, nut);
      const w = window.open(SITE.zalo, '_blank'); if (w) w.opener = null; else { nut.textContent = 'Mở Zalo để dán'; nut.focus(); }
    }, () => { nut.textContent = 'Mở Zalo'; ok.replaceChildren('Trình duyệt không cho chép tự động: chép giúp mình tin ở trên rồi gửi qua Zalo.', nut); });
  });
}

export function logPlan(d) {
  if (!SITE.sheetEndpoint) return;
  const data = new URLSearchParams({ type: 'giao-an', goal: d.goal, sex: d.sex, age: d.age, sessions: d.sessions, minutes: d.minutes, months: d.months, place: d.place, issues: d.issues.join(',') });
  fetch(SITE.sheetEndpoint, { method: 'POST', mode: 'no-cors', body: data }).catch(() => {});
}
