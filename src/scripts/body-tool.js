// Nhân vật trong công cụ phân tích cơ thể: đổi dáng theo từng lần kéo, thanh "Hôm nay → Mục tiêu", dáng mẫu để so. Phần vẽ người ở body-2d.js.
// Ô bắt buộc còn trống thì vẽ theo số gợi ý (30 tuổi, 170 cm, 68 kg) để hình không bao giờ trống.
import { plan, mix, MAU, dangMau } from './body-figure.js';
import { mount2D } from './body-2d.js';
import { bmi } from './calc.js';

const DEF = { age: 30, cm: 170, kg: 68 };
const n1 = (n) => (Math.round(n * 10) / 10).toLocaleString('vi-VN');

export function initBodyFig() {
  const $ = (id) => document.getElementById(id), f = $('calc'), box = $('bfHinh'); if (!f || !box) return;
  const tl = $('bfT'), play = $('bfPlay'), now = $('bfNow'), end = $('bfEnd'), src = $('bfSrc'), title = $('bfTitle'), row = $('bfMau'), card = box.closest('.bf-card');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, bars = [...f.querySelectorAll('.truot')], nv = mount2D(box);
  // Điện thoại: hình dính ở trên lúc kéo số; tới phần chọn mục tiêu thì cả người thu nhỏ còn một nửa, nhường chỗ cho form (CSS: .bd-top.qua). Tới thanh thời gian, hoặc bấm vào nó, thì hiện đủ người vì thanh đó làm hình đổi dáng
  const top = box.closest('.bd-top'), ctl = play.closest('.bf-ctl'), qua = new Map(); let xem = false;
  const xet = () => top.classList.toggle('qua', !!qua.get($('goal-label')) && !qua.get(ctl) && !xem);
  const io = new IntersectionObserver((xs) => { for (const x of xs) qua.set(x.target, x.isIntersecting); xet(); }, { rootMargin: '9999px 0px -48% 0px' }); // đã lên quá giữa màn
  io.observe($('goal-label')); io.observe(ctl);
  for (const e of ['pointerdown', 'focusin']) top.addEventListener(e, ({ target: t }) => { xem = !!t.closest('.bf-ctl,.bf-mau'); xet(); });
  let P, anim, mau = -1; // mau: dáng mẫu đang xem, -1 = dáng của người dùng

  const read = () => {
    const d = { sex: f.sex.value || 'nam', goal: f.goal.value, pace: f.pace.value, act: +f.act.value };
    for (const x of f.querySelectorAll('input[type=number]')) d[x.name] = x.value !== '' && x.checkValidity() ? +x.value : x.required ? DEF[x.name] : 0;
    return d;
  };
  const fill = (b) => b.style.setProperty('--f', (b.value - b.min) / (b.max - b.min));
  const set = (M, G) => nv.set(M, G).catch((e) => console.warn('Không tải được hình', e)); // mất mạng giữa chừng: giữ hình đang hiện, số vẫn tính
  const at = () => {
    const t = +tl.value / 100, M = mix(P.M, P.G, t), w = Math.round(t * P.weeks); fill(tl); nv.at(t);
    const so = [t === 0 ? 'Hôm nay' : t === 1 ? `Mục tiêu${P.weeks ? `, tuần ${P.weeks}` : ''}` : `Tuần ${w}`, `${n1(M.kg)} kg`, `${n1(M.bf)}% mỡ`, `BMI ${n1(bmi(M.kg, M.cm))}`];
    now.innerHTML = so.map((x, i) => (i ? `<span>${x}</span>` : `<b>${x}</b>`)).join(' '); tl.setAttribute('aria-valuetext', so.join(', '));
    $('bfTom').innerHTML = `<span>BMI<b>${n1(bmi(M.kg, M.cm))}</b></span><span>Mỡ<b>${n1(M.bf)}%</b></span>`; // điện thoại: số đổi ngay cạnh hình khi đang kéo
  };
  const chips = () => {
    const sex = f.sex.value || 'nam'; if (row.dataset.sex !== sex) { row.dataset.sex = sex; row.innerHTML = ['Dáng của bạn', ...MAU[sex].flatMap(([, t]) => t || [])].map((t, i) => `<button type="button" data-i="${i - 1}">${t}</button>`).join(''); }
    for (const b of row.children) b.setAttribute('aria-pressed', +b.dataset.i === mau); card.classList.toggle('is-mau', mau >= 0);
  };
  const update = () => {
    mau = -1; chips();
    P = plan(read());
    for (const b of bars) { const k = b.dataset.for; b.value = f.elements[k].value || DEF[k] || P.M.bf; fill(b); }
    f.elements.bf.placeholder = n1(P.M.bf); $('bfClear').hidden = !f.elements.bf.value; $('bfAuto').hidden = !!f.elements.bf.value;
    const an = `${Math.round(P.e.kcal).toLocaleString('vi-VN')} kcal/ngày`; end.textContent = P.weeks ? `Mục tiêu sau ~${P.weeks} tuần, ăn ${an}` : `Ăn ${an}`;
    const trong = [...f.querySelectorAll('input[type=number][required]')].some((x) => x.value === '');
    title.textContent = trong ? 'Hình ví dụ' : 'Dáng của bạn';
    src.textContent = trong ? 'Kéo thanh hoặc gõ số của bạn, hình đổi theo' : { nhap: 'Theo % mỡ bạn nhập', navy: 'Theo số đo thước dây', bmi: 'Ước tính từ BMI, đo vòng eo, cổ để chính xác hơn' }[P.src];
    set(P.M, P.G); at();
  };
  row.addEventListener('click', (e) => {
    const i = e.target.closest('button')?.dataset.i; if (i === undefined || +i === mau) return;
    cancelAnimationFrame(anim); if (+i < 0) return update();
    const { sex, cm } = read(), m = MAU[sex][(mau = +i)], M = dangMau(sex, m, cm); chips();
    title.textContent = `Dáng mẫu: ${m[1]}`; src.textContent = `${n1(cm)} cm, ${n1(M.kg)} kg, ${n1(M.bf)}% mỡ`;
    nv.at(0); set(M);
  });

  for (const b of bars) b.addEventListener('input', () => { f.elements[b.dataset.for].value = b.value; }); // chạy trước listener của form
  f.addEventListener('input', update); f.addEventListener('change', update);
  $('bfClear').addEventListener('click', () => { f.elements.bf.value = ''; f.elements.bf.dispatchEvent(new Event('input', { bubbles: true })); });
  // Vào ô thước dây nào thì hình phóng tới, thước quấn đúng chỗ cần đo
  const o = (e) => (e?.closest?.('.bd-tape') ? e.name : '');
  f.addEventListener('focusin', (e) => { if (o(e.target)) nv.ring(e.target.name); }); f.addEventListener('focusout', (e) => { if (o(e.target) && !o(e.relatedTarget)) nv.ring(''); });
  tl.addEventListener('input', () => { cancelAnimationFrame(anim); at(); });
  // Xem quá trình: kéo thanh từ hôm nay tới mục tiêu trong ~3 giây
  play.addEventListener('click', () => {
    cancelAnimationFrame(anim);
    if (still) { tl.value = 100; return at(); }
    const s = performance.now();
    const step = (t) => { const k = Math.min(1, (t - s) / 3000); tl.value = Math.round(k * 100); at(); if (k < 1) anim = requestAnimationFrame(step); };
    tl.value = 0; anim = requestAnimationFrame(step);
  });
  update();
  addEventListener('pageshow', () => { const m = f.querySelector('.bd-more'); if (m && [...m.querySelectorAll('input')].some((x) => x.value)) m.open = true; update(); }); // F5: trình duyệt điền lại form sau khi script chạy, phải tính lại theo số đã điền
}
