// Hình người trong công cụ phân tích cơ thể: vẽ lại mượt mỗi khi nhập, thanh kéo "Hôm nay → Mục tiêu".
// Ô bắt buộc còn trống thì vẽ theo số gợi ý (30 tuổi, 170 cm, 68 kg) để hình không bao giờ trống.
import { plan, bodySVG, mix } from './body-figure.js';

const DEF = { age: 30, cm: 170, kg: 68 };
const n1 = (n) => (Math.round(n * 10) / 10).toLocaleString('vi-VN');

export function initBodyFig() {
  const f = document.getElementById('calc'), box = document.getElementById('bfFig'); if (!f || !box) return;
  const tl = document.getElementById('bfT'), gh = document.getElementById('bfGhost'), play = document.getElementById('bfPlay');
  const now = document.getElementById('bfNow'), end = document.getElementById('bfEnd'), src = document.getElementById('bfSrc');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, t0 = performance.now();
  let P, cur, raf, anim;

  const read = () => {
    const d = { sex: f.sex.value || 'nam', goal: f.goal.value, pace: f.pace.value, act: +f.act.value };
    for (const x of f.querySelectorAll('input[type=number]')) d[x.name] = x.value !== '' && x.checkValidity() ? +x.value : x.required ? DEF[x.name] : 0;
    return d;
  };
  // Vạch quét chạy liên tục dù hình được vẽ lại (lệch pha theo thời gian)
  const draw = (M) => {
    box.innerHTML = bodySVG(M, gh.checked ? P.G : null);
    const sw = box.querySelector('.bf-sweep');
    if (sw) { sw.style.setProperty('--h', M.cm + 22); sw.style.animationDelay = `-${((performance.now() - t0) % 4200) / 1000}s`; }
  };
  const go = (to, tween) => {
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
  const at = (tween) => {
    // Số đo thật chỉ đúng cho hôm nay, các tuần sau là dự đoán (hiện dấu ~)
    const t = +tl.value / 100, M = { ...mix(P.M, P.G, t), real: t ? {} : P.M.real, nu: P.M.nu }, w = Math.round(t * P.weeks);
    go(M, tween);
    now.textContent = `${t === 0 ? 'Hôm nay' : t === 1 ? `Mục tiêu · tuần ${P.weeks}` : `Tuần ${w}`} · ${n1(M.kg)} kg · ${n1(M.bf)}% mỡ`;
    tl.setAttribute('aria-valuetext', now.textContent);
  };
  const update = () => {
    P = plan(read());
    end.textContent = `Mục tiêu · ~${P.weeks} tuần`;
    src.textContent = { nhap: 'Theo % mỡ bạn nhập', navy: 'Theo số đo thước dây', bmi: 'Ước tính từ BMI, đo vòng eo, cổ để chính xác hơn' }[P.src];
    at(true);
  };

  f.addEventListener('input', update); f.addEventListener('change', update);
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
}
