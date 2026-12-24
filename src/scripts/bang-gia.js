// Bảng giá: chọn gói, kéo số buổi/tuần và số tháng cam kết → giá đổi ngay.
import { G, vnd, gon, tinh } from '../data/gia.js';
export function initBangGia() {
  const box = document.getElementById('bgCalc');
  if (!box) return;
  const K = G.kem11, $ = (id) => document.getElementById(id);
  const rB = $('rBuoi'), rT = $('rThang');
  const ve = () => {
    const buoi = K.buoiTuan[+rB.value], thang = +rT.value, r = tinh(buoi, thang);
    rB.style.setProperty('--p', rB.value / rB.max);
    rT.style.setProperty('--p', (thang - 1) / (rT.max - 1));
    rB.setAttribute('aria-valuetext', `${buoi} buổi mỗi tuần`);
    rT.setAttribute('aria-valuetext', `${thang} tháng`);
    $('oBuoi').textContent = `${buoi} buổi`;
    $('oThang').textContent = `${thang} tháng`;
    $('oThang2').textContent = thang;
    $('oMoc').textContent = r.moc.ten;
    $('oGia').textContent = gon(r.giaThang);
    $('oGiaBuoi').textContent = vnd(r.giaBuoi);
    $('oSo').textContent = r.soBuoi;
    $('oTong').textContent = gon(r.tong);
    $('oSave').textContent = gon(r.tietKiem);
    $('oSave').parentElement.hidden = !r.tietKiem;
    const ck = $('oCk'); ck.dataset.co = thang >= 3 ? '1' : '0';
    ck.lastElementChild.textContent = thang >= 3 ? 'Có cam kết kết quả sau 3 tháng' : 'Dưới 3 tháng chưa có cam kết kết quả';
  };
  const muc = () => {
    const i = box.querySelector('input[name=muc]:checked')?.value || '0';
    document.querySelectorAll('#bgPlans .bg-plan').forEach((a) => (a.hidden = a.dataset.i !== i));
    return K.mucTieu[+i];
  };
  box.querySelectorAll('input[name=muc]').forEach((g) => g.addEventListener('change', () => {
    const m = muc();
    rB.value = Math.max(0, K.buoiTuan.indexOf(m.buoi));
    rT.value = m.thang;
    ve();
  }));
  // Điện thoại: bảng tự tính đóng sẵn (CSS ẩn theo .dong), mở khi bấm nút, bấm một thẻ gói hoặc vào thẳng #kem-1-1
  const khu = $('kem-1-1'), nutMo = $('bgMo'), moTinh = () => { khu.classList.remove('dong'); nutMo.setAttribute('aria-expanded', 'true'); };
  if (location.hash !== '#kem-1-1') khu.classList.add('dong');
  nutMo.addEventListener('click', () => { moTinh(); box.querySelector('input:checked')?.focus({ preventScroll: true }); });
  // Nút "Xem chi tiết gói" ở ba thẻ đầu trang: chọn sẵn gói trong máy tính giá rồi cuộn xuống
  document.querySelectorAll('[data-chon]').forEach((a) => a.addEventListener('click', () => {
    moTinh();
    const r = box.querySelector(`input[name=muc][value="${a.dataset.chon}"]`);
    if (r) { r.checked = true; r.dispatchEvent(new Event('change')); }
  }));
  // Điện thoại: chỉ hiện phần 1-1 hoặc online (CSS theo body[data-phan], màn rộng không đổi gì). Liên kết trong trang tới phần đang ẩn thì mở phần đó
  const chia = $('bgChia'), PHAN = { '#online': 'online', '#goi': 'kem', '#kem-1-1': 'kem', '#cam-ket': 'kem' };
  const mo = (h) => { if (!PHAN[h]) return; document.body.dataset.phan = PHAN[h]; for (const a of chia.querySelectorAll('a')) a.setAttribute('aria-current', PHAN[a.hash] === PHAN[h]); };
  mo(PHAN[location.hash] ? location.hash : '#goi');
  const toi = () => { mo(location.hash || '#goi'); if (PHAN[location.hash] === 'online') $('online').scrollIntoView(); };
  toi(); addEventListener('hashchange', toi);
  document.addEventListener('click', (e) => { const h = e.target.closest('a[href^="#"]')?.hash; if (h) mo(h); }, true);
  rB.addEventListener('input', ve);
  rT.addEventListener('input', ve);
  // Trình duyệt (nhất là Safari) có thể trả lại vị trí thanh kéo cũ sau khi script đã vẽ (F5, quay lại trang): vẽ lại theo giá trị thật
  const dongBo = () => { muc(); ve(); };
  dongBo(); addEventListener('load', dongBo); addEventListener('pageshow', dongBo);
}
