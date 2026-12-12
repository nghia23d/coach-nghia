// Bảng giá: chọn mục tiêu, kéo số buổi/tuần và số tháng cam kết → giá đổi ngay, tô ô tương ứng trong bảng.
import { G, vnd, gon, tinh } from '../data/gia.js';
export function initBangGia() {
  const box = document.getElementById('bgCalc');
  if (!box) return;
  const K = G.kem11, $ = (id) => document.getElementById(id);
  const rB = $('rBuoi'), rT = $('rThang');
  const cells = document.querySelectorAll('#bgTbl td');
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
    const row = K.moc.indexOf(r.moc), col = +rB.value;
    cells.forEach((td) => td.classList.toggle('on', +td.dataset.r === row && +td.dataset.c === col));
  };
  box.querySelectorAll('input[name=muc]').forEach((g) => g.addEventListener('change', () => {
    const m = K.mucTieu[+g.value];
    rB.value = Math.max(0, K.buoiTuan.indexOf(m.buoi));
    rT.value = m.thang;
    $('oMuc').textContent = m.ten.toLowerCase();
    const ul = $('oFocus'), mau = ul.querySelector('li');
    ul.replaceChildren(...m.trongTam.map((x) => { const li = mau.cloneNode(true); li.lastChild.textContent = x; return li; }));
    ve();
  }));
  rB.addEventListener('input', ve);
  rT.addEventListener('input', ve);
  ve();
}
