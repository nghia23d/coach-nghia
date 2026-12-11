// Trang BMI và TDEE: tính ngay khi nhập.
import { bmi, bmiClass, targets } from './calc.js';
export function initCalc() {
  const f = document.getElementById('calc'); if (!f) return;
  const out = document.getElementById('calcOut');
  const run = () => {
    if (![...f.querySelectorAll('input[required]')].every((x) => x.checkValidity())) return;
    const d = Object.fromEntries(new FormData(f)); ['age', 'cm', 'kg', 'sessions', 'waist'].forEach((k) => d[k] !== undefined && (d[k] = +d[k]));
    if (f.dataset.tool === 'bmi') {
      const b = bmi(d.kg, d.cm), [c, k] = bmiClass(b), r = d.waist ? d.waist / d.cm : 0;
      out.innerHTML = `<div class="go-stats"><div><span>BMI</span><b>${b.toFixed(1)}</b><i class="${k}">${c}</i></div>
        ${r ? `<div><span>Eo / chiều cao</span><b>${r.toFixed(2)}</b><i class="${r < 0.5 ? 'ok' : r < 0.6 ? 'warn' : 'bad'}">${r < 0.5 ? 'Ổn' : r < 0.6 ? 'Nên giảm vòng eo' : 'Nguy cơ cao'}</i></div>` : ''}
        <div><span>Cân nặng ứng với BMI 18,5–22,9</span><b>${Math.round(18.5 * (d.cm / 100) ** 2)}–${Math.round(22.9 * (d.cm / 100) ** 2)} kg</b><i>chuẩn châu Á</i></div></div>`;
    } else {
      const t = targets(d);
      out.innerHTML = `<div class="go-stats"><div><span>BMR</span><b>${t.bmr}</b><i>kcal khi nằm nghỉ</i></div><div><span>TDEE</span><b>${t.tdee}</b><i>kcal mỗi ngày</i></div>
        <div><span>Mục tiêu</span><b>${t.kcal}</b><i>kcal</i></div><div><span>Đạm · Béo · Tinh bột</span><b>${t.protein} · ${t.fat} · ${t.carb} g</b><i>mỗi ngày</i></div></div>`;
    }
    out.hidden = false;
  };
  f.addEventListener('input', run); f.addEventListener('submit', (e) => { e.preventDefault(); run(); });
}
