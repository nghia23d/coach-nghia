// Công thức dùng chung cho các công cụ. Nguồn: Mifflin-St Jeor 1990 (BMR); WHO 2004 ngưỡng BMI châu Á;
// ISSN 2017 (đạm 1,4–2,0 g/kg) và Morton 2018 (~1,6 g/kg) cho mức đạm.
export const bmi = (kg, cm) => kg / (cm / 100) ** 2;
export const bmiClass = (b) => (b < 18.5 ? ['Thiếu cân', 'warn'] : b < 23 ? ['Bình thường', 'ok'] : b < 25 ? ['Thừa cân', 'warn'] : b < 30 ? ['Béo phì độ I (chuẩn châu Á)', 'warn'] : ['Béo phì độ II', 'warn']);
export const bmr = ({ sex, kg, cm, age }) => 10 * kg + 6.25 * cm - 5 * age + (sex === 'nu' ? -161 : 5);
// Hệ số vận động: công việc + số buổi tập
export const activity = (job, sessions) => Math.min(1.9, ({ ngoi: 1.2, vua: 1.35, nang: 1.5 }[job] || 1.2) + (sessions >= 4 ? 0.25 : sessions >= 2 ? 0.175 : 0));
export function targets({ sex, kg, cm, age, job, sessions, goal }) {
  const base = bmr({ sex, kg, cm, age }), tdee = base * activity(job, sessions);
  const factor = { giam: 0.8, tang: bmi(kg, cm) >= 23 ? 1.05 : 1.1 }[goal] ?? 1; // BMI ≥ 23: chỉ dư 5% để tăng cơ, hạn chế tăng mỡ
  const floor = sex === 'nu' ? 1200 : 1500;
  const kcal = Math.round(Math.max(floor, tdee * factor) / 10) * 10;
  // Người BMI ≥ 25: tính đạm theo cân nặng ứng với BMI 24 để không quá cao
  const refKg = bmi(kg, cm) >= 25 ? 24 * (cm / 100) ** 2 : kg;
  const protein = Math.round(refKg * ({ giam: 2, tang: 1.8 }[goal] ?? 1.6));
  const fat = Math.round((kcal * 0.27) / 9);
  const carb = Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4));
  return { bmr: Math.round(base), tdee: Math.round(tdee), kcal, protein, fat, carb, water: Math.round(Math.min(3.2, Math.max(1.6, kg * 0.033)) * 10) / 10 };
}
// TDEE và calo mục tiêu (công cụ phân tích cơ thể). Có % mỡ đo được thì BMR theo Katch-McArdle, không thì Mifflin-St Jeor.
export function energy(d) {
  const lbm = d.bf ? d.kg * (1 - d.bf / 100) : 0;
  const base = lbm ? 370 + 21.6 * lbm : bmr(d);
  const act = +d.act || 1.2, td = base * act, pace = { nhe: 0.1, vua: 0.2, nhanh: 0.25 }[d.pace] || 0.2;
  const factor = { giam: 1 - pace, giu: 1, tang: 1.1, recomp: 0.95 }[d.goal] ?? 1;
  const floor = Math.max(d.sex === 'nu' ? 1200 : 1500, base);
  let kcal = td * factor; const low = d.goal === 'giam' && kcal < floor; if (low) kcal = floor > td ? td : floor;
  return { lbm, bmr: base, act, td, pace, kcal, low, floor };
}
