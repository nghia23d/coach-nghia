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
  const d3 = document.getElementById('bf3d'), meas = document.getElementById('bfMeas'), card = box.closest('.bf-card');
  let P, cur, raf, anim, v3 = null;
  // Số đo vòng dưới hình 3D (hình 2D đã ghi trên hình)
  const chips = (M) => { meas.textContent = [['Ngực', 'chest'], ['Eo', 'waist'], ['Mông', 'hip'], ['Đùi', 'thigh']].map(([t, k]) => `${t} ${M.real[k] ? '' : '~'}${Math.round(M[k])}`).join(' · ') + ' cm'; };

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
    if (v3) return chips(to);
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
    if (v3 && !tween) v3.at(t); // kéo thanh: đổi ngay; nhập số: set() đã chuyển mượt
    go(M, tween);
    now.textContent = `${t === 0 ? 'Hôm nay' : t === 1 ? `Mục tiêu${P.weeks ? ` · tuần ${P.weeks}` : ''}` : `Tuần ${w}`} · ${n1(M.kg)} kg · ${n1(M.bf)}% mỡ`;
    tl.setAttribute('aria-valuetext', now.textContent);
  };
  const update = () => {
    P = plan(read());
    end.textContent = P.weeks ? `Mục tiêu · ~${P.weeks} tuần` : 'Mục tiêu';
    const trong = [...f.querySelectorAll('input[type=number][required]')].some((x) => x.value === '');
    document.getElementById('bfTitle').textContent = trong ? 'Hình ví dụ' : 'Dáng của bạn';
    src.textContent = trong ? `${DEF.cm} cm, ${DEF.kg} kg, ${DEF.age} tuổi. Nhập số của bạn, hình đổi theo` : { nhap: 'Theo % mỡ bạn nhập', navy: 'Theo số đo thước dây', bmi: 'Ước tính từ BMI, đo vòng eo, cổ để chính xác hơn' }[P.src];
    if (v3) v3.set(P.M, P.G, read().age);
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
  addEventListener('pageshow', () => { const m = f.querySelector('.bd-more'); if (m && [...m.querySelectorAll('input')].some((x) => x.value)) m.open = true; update(); }); // F5: trình duyệt điền lại form sau khi script chạy, phải tính lại theo số đã điền
  // 3D khi máy chạy được (WebGL2, giải nén gzip, không bật tiết kiệm dữ liệu); không thì giữ hình 2D
  const gl = (() => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } })();
  if (gl && 'DecompressionStream' in window && !navigator.connection?.saveData) {
    card.classList.add('is-load'); // khung chờ thay cho hình 2D, tránh cảnh hiện 2D rồi giật sang 3D
    import('./body-3d.js').then((m) => m.mount3D(d3)).then((api) => {
      v3 = api; card.classList.remove('is-load'); cancelAnimationFrame(raf); box.hidden = true; d3.hidden = false; meas.hidden = false; card.querySelector('.bf-hint3d').hidden = false; card.classList.add('is-3d');
      v3.set(P.M, P.G, read().age); at(false);
    }).catch(() => card.classList.remove('is-load'));
  }
}
