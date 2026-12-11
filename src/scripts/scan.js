// "Quét tư thế": nội suy bộ xương giữa tư thế thẳng (A) và gập (B) theo vị trí cuộn trong section #quet-tu-the.
// Toạ độ trong viewBox 400×400, nhìn nghiêng, người ngồi quay sang phải (về phía bàn/màn hình).
const A = { head: [206, 92], ear: [204, 116], c7: [200, 140], sh: [201, 150], t8: [197, 200], l3: [201, 244], hip: [200, 272], knee: [276, 274], ank: [276, 344], toe: [300, 348], elb: [226, 214], wri: [288, 204] };
const B = { head: [252, 126], ear: [241, 140], c7: [216, 160], sh: [224, 170], t8: [190, 206], l3: [196, 250], hip: [214, 276], knee: [290, 280], ank: [286, 344], toe: [310, 348], elb: [242, 226], wri: [292, 212] };
const BONES = [['ear', 'c7'], ['sh', 'elb'], ['elb', 'wri'], ['hip', 'knee'], ['knee', 'ank'], ['ank', 'toe']];
const PTS = ['ear', 'c7', 'sh', 't8', 'l3', 'hip', 'knee', 'ank', 'elb', 'wri'];
// Điểm đau: xuất hiện khi độ gập vượt ngưỡng
const PAIN = [{ at: 'c7', from: 0.35, label: 'CỔ', dx: -34, dy: -6 }, { at: 'sh', from: 0.6, label: 'VAI', dx: 14, dy: 16 }, { at: 'l3', from: 0.75, label: 'LƯNG DƯỚI', dx: -86 }];
// Hansraj 2014: tải lên cột sống cổ theo góc cúi (độ → kg)
const LOAD = [[0, 5], [15, 12], [30, 18], [45, 22], [60, 27]];
const lerp = (a, b, k) => a + (b - a) * k;
const ease = (k) => k * k * (3 - 2 * k);

export function initScan() {
  const sec = document.getElementById('quet-tu-the'); if (!sec) return;
  const $ = (id) => document.getElementById(id), NS = 'http://www.w3.org/2000/svg';
  const mk = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); parent.append(e); return e; };
  const bones = BONES.map(() => mk('line', {}, $('scBones')));
  const pts = PTS.map(() => mk('circle', { r: 4.5 }, $('scPts')));
  const head = mk('circle', { r: 21, class: 'head' }, $('scPts'));
  const pains = PAIN.map((p) => { const g = mk('g', { opacity: 0 }, $('scPain')); return { g, ring: mk('circle', { class: 'ring', r: 8 }, g), dot: mk('circle', { r: 5 }, g), txt: Object.assign(mk('text', {}, g), { textContent: p.label }) }; });
  const stages = [...$('scStages').children], clock = $('scClock');
  stages.forEach((li, i) => li.classList.add(i === 3 ? 'good' : i ? 'bad' : 'x'));
  let last = -1;

  const draw = (bend, healed) => {
    const P = {}; for (const k in A) P[k] = [lerp(A[k][0], B[k][0], bend), lerp(A[k][1], B[k][1], bend)];
    BONES.forEach(([a, b], i) => { bones[i].setAttribute('x1', P[a][0]); bones[i].setAttribute('y1', P[a][1]); bones[i].setAttribute('x2', P[b][0]); bones[i].setAttribute('y2', P[b][1]); });
    PTS.forEach((k, i) => { pts[i].setAttribute('cx', P[k][0]); pts[i].setAttribute('cy', P[k][1]); });
    head.setAttribute('cx', P.head[0]); head.setAttribute('cy', P.head[1]);
    $('scSpine').setAttribute('d', `M${P.c7} Q${P.t8[0] - 6 * (1 - bend) - 10 * bend},${P.t8[1]} ${P.l3} T${P.hip}`);
    const xs = Object.values(P).map((p) => p[0]), ys = Object.values(P).map((p) => p[1]);
    const [x0, x1, y0, y1] = [Math.min(...xs) - 30, Math.max(...xs) + 12, Math.min(...ys) - 30, Math.max(...ys) + 8], c = 14;
    $('scBox').setAttribute('d', `M${x0},${y0 + c}V${y0}H${x0 + c}M${x1 - c},${y0}H${x1}V${y0 + c}M${x1},${y1 - c}V${y1}H${x1 - c}M${x0 + c},${y1}H${x0}V${y1 - c}`);
    // Góc cúi cổ: lệch của đoạn C7→tai so với phương thẳng đứng
    const ang = Math.round((Math.atan2(P.ear[0] - P.c7[0], P.c7[1] - P.ear[1]) * 180) / Math.PI);
    let kg = LOAD[0][1]; for (let i = 1; i < LOAD.length; i++) if (ang >= LOAD[i - 1][0]) kg = lerp(LOAD[i - 1][1], LOAD[i][1], Math.min(1, (ang - LOAD[i - 1][0]) / 15));
    let n = 0;
    PAIN.forEach((p, i) => {
      const on = bend >= p.from || healed, el = pains[i], col = healed ? '#3EE6C3' : '#FF5C7A';
      if (on) n += !healed;
      el.g.setAttribute('opacity', on ? 1 : 0);
      el.g.setAttribute('transform', `translate(${P[p.at][0]},${P[p.at][1]})`);
      el.ring.setAttribute('stroke', col); el.dot.setAttribute('fill', col); el.dot.setAttribute('stroke', 'none');
      el.txt.setAttribute('fill', col); el.txt.setAttribute('x', p.dx ?? 12); el.txt.setAttribute('y', p.dy ?? 4);
      el.txt.textContent = healed ? `${p.label} ✓` : p.label;
    });
    const set = (id, v, bad) => { const e = $(id); e.textContent = v; e.className = bad ? 'bad' : healed ? 'good' : ''; };
    set('scAngle', `${Math.max(0, ang)}°`, ang > 25 && !healed); set('scLoad', `${Math.round(kg)} kg`, kg > 15 && !healed); set('scPainN', healed ? '0' : n, n > 0 && !healed);
  };

  const tick = () => {
    const r = sec.getBoundingClientRect(), k = Math.min(1, Math.max(0, -r.top / (r.height - innerHeight)));
    if (Math.abs(k - last) < 0.001) return; last = k;
    // 0–0.7: 08:30 → 15:30, gập dần; 0.7–1: thẳng lại sau khi tập
    const healed = k > 0.78, bend = k < 0.7 ? ease(k / 0.7) : ease(Math.max(0, 1 - (k - 0.7) / 0.12));
    const mins = 8.5 * 60 + Math.min(1, k / 0.7) * 7 * 60;
    clock.classList.toggle('done', k > 0.74);
    clock.textContent = k > 0.74 ? 'Sau khi tập' : `${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(Math.floor(mins % 60)).padStart(2, '0')}`;
    const s = k < 0.2 ? 0 : k < 0.45 ? 1 : k < 0.74 ? 2 : 3;
    stages.forEach((li, i) => li.classList.toggle('on', i === s));
    draw(bend, healed);
  };
  addEventListener('scroll', () => requestAnimationFrame(tick), { passive: true });
  addEventListener('resize', tick);
  tick();
}
