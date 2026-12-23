// Hình người trong công cụ phân tích cơ thể: đổi dáng theo từng lần kéo, thanh "Hôm nay → Mục tiêu", dáng mẫu để so.
// Ô bắt buộc còn trống thì vẽ theo số gợi ý (30 tuổi, 170 cm, 68 kg) để hình không bao giờ trống.
import { plan, bodySVG, mix, measures } from './body-figure.js';
import { bmi } from './calc.js';

const DEF = { age: 30, cm: 170, kg: 68 };
// Dáng mẫu: tên, BMI, % mỡ, tỉ lệ chỉnh thêm vài vòng. Vẽ theo chiều cao và giới tính đang chọn
const MAU = {
  nam: [['Gầy', 17.5, 10], ['Skinny fat', 21, 27, { waist: 1.05 }], ['Cân đối', 22.3, 15], ['V-shape', 25.8, 11, { vai: 1.12, chest: 1.11, waist: 0.9, arm: 1.14, thigh: 1.06, calf: 1.04 }], ['Đô con', 29.5, 15, { vai: 1.1, chest: 1.1, waist: 0.94, arm: 1.17, thigh: 1.07 }], ['Béo phì', 38.5, 40]],
  nu: [['Gầy', 17.5, 19], ['Skinny fat', 21, 34, { waist: 1.08, arm: 1.03 }], ['Cân đối', 20.8, 24], ['Săn chắc', 22, 19, { waist: 0.95 }], ['Đồng hồ cát', 21.5, 25, { waist: 0.89, hip: 1.07, chest: 1.04 }], ['Béo phì', 36, 46]],
};
const n1 = (n) => (Math.round(n * 10) / 10).toLocaleString('vi-VN');

export function initBodyFig() {
  const $ = (id) => document.getElementById(id), f = $('calc'), box = $('bfFig'); if (!f || !box) return;
  const tl = $('bfT'), gh = $('bfGhost'), play = $('bfPlay'), now = $('bfNow'), end = $('bfEnd'), src = $('bfSrc'), title = $('bfTitle'), d3 = $('bf3d'), row = $('bfMau'), card = box.closest('.bf-card');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, t0 = performance.now(), bars = [...f.querySelectorAll('.truot')];
  let P, cur, raf, anim, v3 = null, mau = -1; // mau: dáng mẫu đang xem, -1 = dáng của người dùng

  const read = () => {
    const d = { sex: f.sex.value || 'nam', goal: f.goal.value, pace: f.pace.value, act: +f.act.value };
    for (const x of f.querySelectorAll('input[type=number]')) d[x.name] = x.value !== '' && x.checkValidity() ? +x.value : x.required ? DEF[x.name] : 0;
    return d;
  };
  const fill = (b) => b.style.setProperty('--f', (b.value - b.min) / (b.max - b.min));
  // Hình 2D (máy không chạy được 3D). Vạch quét chạy liên tục dù hình được vẽ lại (lệch pha theo thời gian)
  const draw = (M) => {
    box.innerHTML = bodySVG(M, gh.checked && mau < 0 ? P.G : null);
    const sw = box.querySelector('.bf-sweep');
    if (sw) { sw.style.setProperty('--h', M.cm + 22); sw.style.animationDelay = `-${((performance.now() - t0) % 4200) / 1000}s`; }
  };
  const go = (to, tween) => {
    if (v3) return;
    cancelAnimationFrame(raf);
    if (still || !tween || !cur) { cur = to; return draw(to); }
    const from = cur, s = performance.now();
    const step = (t) => {
      const k = Math.min(1, (t - s) / 480), e = 1 - (1 - k) ** 3;
      cur = { ...mix(from, to, e), real: to.real, nu: to.nu }; draw(cur);
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  };
  const set = (M, G) => v3?.set(M, G).catch(() => { v3 = null; card.classList.remove('is-3d'); d3.hidden = true; box.hidden = false; draw(M); }); // tải hỏng giữa chừng: về hình 2D
  const at = (tween) => {
    // Số đo thật chỉ đúng cho hôm nay, các tuần sau là dự đoán (hiện dấu ~)
    const t = +tl.value / 100, M = { ...mix(P.M, P.G, t), real: t ? {} : P.M.real, nu: P.M.nu }, w = Math.round(t * P.weeks);
    fill(tl); if (!tween) v3?.at(t); // kéo thanh: đổi ngay; nhập số: set() tự chuyển mượt
    go(M, tween);
    const so = [t === 0 ? 'Hôm nay' : t === 1 ? `Mục tiêu${P.weeks ? `, tuần ${P.weeks}` : ''}` : `Tuần ${w}`, `${n1(M.kg)} kg`, `${n1(M.bf)}% mỡ`, `BMI ${n1(bmi(M.kg, M.cm))}`];
    now.innerHTML = so.map((x, i) => (i ? `<span>${x}</span>` : `<b>${x}</b>`)).join(' '); tl.setAttribute('aria-valuetext', so.join(', '));
  };
  const chips = () => {
    const sex = f.sex.value || 'nam'; if (row.dataset.sex !== sex) { row.dataset.sex = sex; row.innerHTML = ['Dáng của bạn', ...MAU[sex].map(([t]) => t)].map((t, i) => `<button type="button" data-i="${i - 1}">${t}</button>`).join(''); }
    for (const b of row.children) b.setAttribute('aria-pressed', +b.dataset.i === mau); card.classList.toggle('is-mau', mau >= 0);
  };
  const update = () => {
    const back = mau >= 0; mau = -1; chips();
    P = plan(read());
    for (const b of bars) { const k = b.dataset.for; b.value = f.elements[k].value || DEF[k] || P.M.bf; fill(b); }
    f.elements.bf.placeholder = Math.round(P.M.bf); $('bfClear').hidden = !f.elements.bf.value; $('bfAuto').hidden = !!f.elements.bf.value;
    const an = `${Math.round(P.e.kcal).toLocaleString('vi-VN')} kcal/ngày`; end.textContent = P.weeks ? `Mục tiêu sau ~${P.weeks} tuần, ăn ${an}` : `Ăn ${an}`;
    const trong = [...f.querySelectorAll('input[type=number][required]')].some((x) => x.value === '');
    title.textContent = trong ? 'Hình ví dụ' : 'Dáng của bạn';
    src.textContent = trong ? 'Kéo thanh hoặc gõ số của bạn, hình đổi theo' : { nhap: 'Theo % mỡ bạn nhập', navy: 'Theo số đo thước dây', bmi: 'Ước tính từ BMI, đo vòng eo, cổ để chính xác hơn' }[P.src];
    if (back) v3?.at(+tl.value / 100);
    set(P.M, P.G); at(true);
  };
  row.addEventListener('click', (e) => {
    const i = e.target.closest('button')?.dataset.i; if (i === undefined || +i === mau) return;
    cancelAnimationFrame(anim); if (+i < 0) return update();
    const { sex, cm } = read(), [t, b, bf, x] = MAU[sex][(mau = +i)], d = { sex, cm, kg: b * (cm / 100) ** 2, bf }; let M = measures(d);
    if (x) M = measures({ ...d, ...Object.fromEntries(Object.entries(x).map(([k, v]) => [k, M[k] * v])) });
    M.real = {}; chips();
    title.textContent = `Dáng mẫu: ${t}`; src.textContent = `${n1(cm)} cm, ${n1(d.kg)} kg, ${bf}% mỡ`;
    v3?.at(0); set(M); go(M, true);
  });

  for (const b of bars) b.addEventListener('input', () => { f.elements[b.dataset.for].value = b.value; }); // chạy trước listener của form
  f.addEventListener('input', update); f.addEventListener('change', update);
  $('bfClear').addEventListener('click', () => { f.elements.bf.value = ''; f.elements.bf.dispatchEvent(new Event('input', { bubbles: true })); });
  // Vào ô thước dây nào thì hình phóng tới, thước quấn đúng chỗ cần đo
  const o = (e) => (e?.closest?.('.bd-tape') ? e.name : '');
  f.addEventListener('focusin', (e) => { if (o(e.target)) v3?.ring(e.target.name); }); f.addEventListener('focusout', (e) => { if (o(e.target) && !o(e.relatedTarget)) v3?.ring(''); });
  tl.addEventListener('input', () => { cancelAnimationFrame(anim); at(false); });
  gh.addEventListener('change', () => draw(cur));
  // Xem quá trình: kéo thanh từ hôm nay tới mục tiêu trong ~3 giây
  play.addEventListener('click', () => {
    cancelAnimationFrame(anim);
    if (still) { tl.value = 100; return at(false); }
    const s = performance.now();
    const step = (t) => { const k = Math.min(1, (t - s) / 3000); tl.value = Math.round(k * 100); at(false); if (k < 1) anim = requestAnimationFrame(step); };
    tl.value = 0; anim = requestAnimationFrame(step);
  });
  update();
  addEventListener('pageshow', () => { const m = f.querySelector('.bd-more'); if (m && [...m.querySelectorAll('input')].some((x) => x.value)) m.open = true; update(); }); // F5: trình duyệt điền lại form sau khi script chạy, phải tính lại theo số đã điền
  // 3D khi máy chạy được (WebGL2, giải nén gzip, không bật tiết kiệm dữ liệu); không thì giữ hình 2D
  const gl = (() => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } })();
  if (gl && 'DecompressionStream' in window && !navigator.connection?.saveData) {
    card.classList.add('is-load'); // khung chờ thay cho hình 2D, tránh cảnh hiện 2D rồi giật sang 3D
    import('./body-3d.js').then((m) => m.mount3D(d3)).then((api) => api.set(P.M, P.G).then(() => {
      v3 = api; cancelAnimationFrame(raf); box.hidden = true; d3.hidden = false; card.classList.add('is-3d'); update(); at(false);
    })).catch((e) => console.warn('Không dựng được hình 3D, dùng hình 2D', e)).finally(() => card.classList.remove('is-load'));
  }
}
