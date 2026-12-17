// Nhạc nền cho story kết quả: tự tạo bằng Web Audio (trống, bass, hợp âm, giai điệu), 14 bản khác nhau về tempo, giọng, vòng hợp âm, kiểu trống.
// Không dùng file nhạc nên không dính bản quyền, không tốn dung lượng tải. Mỗi người trong story nhận một bản ngẫu nhiên.
const SC = { maj: [0, 2, 4, 5, 7, 9, 11], min: [0, 2, 3, 5, 7, 8, 10] };
// bpm, nốt gốc (MIDI), thang âm, vòng hợp âm (bậc trong thang, mỗi ô 1 ô nhịp), kiểu trống, kiểu giai điệu, âm sắc giai điệu
export const TRACKS = [
  [122, 57, 'min', [0, 5, 2, 6], 'house', 'arp', 'triangle'],
  [96, 60, 'maj', [0, 4, 5, 3], 'pop', 'mel', 'square'],
  [140, 55, 'min', [0, 0, 5, 6], 'trap', 'mel', 'triangle'],
  [88, 62, 'min', [0, 3, 6, 4], 'boom', 'arp', 'sine'],
  [126, 59, 'min', [5, 3, 0, 4], 'house', 'mel', 'square'],
  [110, 64, 'maj', [0, 5, 3, 4], 'pop', 'arp', 'triangle'],
  [132, 53, 'min', [0, 6, 5, 6], 'house', 'arp', 'sawtooth'],
  [92, 58, 'maj', [3, 4, 2, 5], 'boom', 'mel', 'triangle'],
  [145, 56, 'min', [0, 3, 4, 3], 'trap', 'arp', 'square'],
  [118, 61, 'maj', [0, 3, 5, 4], 'pop', 'mel', 'sine'],
  [124, 63, 'min', [0, 2, 5, 4], 'house', 'mel', 'triangle'],
  [100, 57, 'maj', [5, 3, 0, 4], 'boom', 'arp', 'square'],
  [136, 60, 'min', [0, 5, 3, 4], 'trap', 'mel', 'sawtooth'],
  [114, 55, 'maj', [0, 4, 5, 3], 'pop', 'arp', 'triangle'],
];
const DRUM = {
  house: { k: [0, 4, 8, 12], s: [4, 12], h: [2, 6, 10, 14], hs: [1, 3, 5, 7, 9, 11, 13, 15], b: [2, 6, 10, 14] },
  pop: { k: [0, 7, 8], s: [4, 12], h: [0, 2, 4, 6, 8, 10, 12, 14], hs: [], b: [0, 7, 8, 11] },
  boom: { k: [0, 7, 10], s: [4, 12], h: [0, 2, 4, 6, 8, 10, 12, 14], hs: [15], b: [0, 7, 10] },
  trap: { k: [0, 6, 11], s: [8], h: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15], hs: [], b: [0, 6, 11] },
};
const hz = (n) => 440 * 2 ** ((n - 69) / 12);
let ctx, out, noise, bus, timer, step = 0, next = 0, tr, mel, ngu;

function voice(type, f, t, dur, vol, cut) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.value = f;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  let n = o;
  if (cut) { const fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = cut; o.connect(fl); n = fl; }
  n.connect(g); g.connect(bus); o.start(t); o.stop(t + dur + 0.05);
}
function hit(t, f, q, vol, dur, type = 'bandpass') {
  const s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noise; fl.type = type; fl.frequency.value = f; fl.Q.value = q;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(fl); fl.connect(g); g.connect(bus); s.start(t); s.stop(t + dur + 0.02);
}
function kick(t) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
  g.gain.setValueAtTime(0.9, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.32);
  o.connect(g); g.connect(bus); o.start(t); o.stop(t + 0.35);
}
const chord = (deg) => [0, 2, 4].map((k) => { const d = deg + k; return tr.root + SC[tr.sc][d % 7] + 12 * Math.floor(d / 7); });

function play(i, t) {
  const s = i % 16, bar = Math.floor(i / 16) % tr.prog.length, d = DRUM[tr.drum], sp = 60 / tr.bpm / 4, c = chord(tr.prog[bar]);
  if (d.k.includes(s)) kick(t);
  if (d.s.includes(s)) { hit(t, 1800, 0.8, 0.45, 0.16); voice('triangle', 190, t, 0.08, 0.15); }
  if (d.h.includes(s)) hit(t, 8000, 1, tr.drum === 'trap' ? 0.06 : 0.11, 0.04, 'highpass');
  if (d.hs.includes(s)) hit(t, 9000, 1, 0.04, 0.03, 'highpass');
  if (d.b.includes(s)) voice('sawtooth', hz(c[0] - 24), t, sp * (tr.drum === 'house' ? 1.6 : 2.6), 0.22, 520);
  if (s === 0) c.forEach((n) => { voice('sawtooth', hz(n), t, sp * 15, 0.035, 1100); voice('sawtooth', hz(n) * 1.006, t, sp * 15, 0.03, 1100); });
  if (tr.lead === 'arp' && s % 2 === 0) voice(tr.tone, hz(c[(s / 2) % 3] + 12), t, sp * 1.5, 0.05);
  if (tr.lead === 'mel' && mel[i % 32] != null) voice(tr.tone, hz(tr.root + 12 + mel[i % 32]), t, sp * 2.2, 0.055);
}
function loop() {
  while (next < ctx.currentTime + 0.12) { play(step, next); next += 60 / tr.bpm / 4; step++; }
}
/** Bật bản số n (ngẫu nhiên nếu bỏ trống). Gọi trong sự kiện bấm của người dùng thì trình duyệt mới cho phát. */
export function nhacBat(n = Math.floor(Math.random() * TRACKS.length)) {
  ctx ??= new (window.AudioContext || window.webkitAudioContext)();
  if (!out) {
    const cp = ctx.createDynamicsCompressor(); out = ctx.createGain(); out.gain.value = 0.55; out.connect(cp); cp.connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const a = noise.getChannelData(0); for (let k = 0; k < a.length; k++) a[k] = Math.random() * 2 - 1;
  }
  clearTimeout(ngu); ctx.resume();
  if (bus) { const old = bus; old.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.12); setTimeout(() => old.disconnect(), 800); }
  bus = ctx.createGain(); bus.gain.setValueAtTime(0.0001, ctx.currentTime); bus.gain.exponentialRampToValueAtTime(1, ctx.currentTime + 0.4); bus.connect(out);
  const [bpm, root, sc, prog, drum, lead, tone] = TRACKS[n % TRACKS.length];
  tr = { bpm, root, sc, prog, drum, lead, tone };
  // Giai điệu 2 ô nhịp: chọn ngẫu nhiên nốt trong thang, chừa khoảng lặng cho đỡ dày
  const S = SC[sc]; mel = Array.from({ length: 32 }, (_, k) => (k % 2 === 0 && Math.random() < 0.6 ? S[Math.floor(Math.random() * 5)] + (Math.random() < 0.2 ? 12 : 0) : null));
  step = 0; next = ctx.currentTime + 0.05;
  clearInterval(timer); timer = setInterval(loop, 25);
  return n;
}
export function nhacDung() { clearInterval(timer); timer = 0; if (bus) bus.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.1); ngu = setTimeout(() => ctx?.suspend(), 400); }
export function nhacTam(on) { if (!ctx || !timer) return; on ? ctx.suspend() : ctx.resume(); }
