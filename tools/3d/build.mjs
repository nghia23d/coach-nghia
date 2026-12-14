// Dựng mô hình người 3D cho công cụ phân tích cơ thể: node tools/3d/build.mjs
// Nguồn: MakeHuman (mô hình gốc + target, CC0 1.0, xem tools/3d/LICENSE-MakeHuman.txt). Tự tải vào tools/3d/.cache.
// Ra: public/assets/3d/body.bin.gz (nén gzip, trình duyệt giải bằng DecompressionStream) + public/assets/3d/body.json (mô tả).
// Chỉ giữ nhóm "body" (bỏ răng, mắt, khớp, lưới phụ). Vị trí và target là số nguyên 16 bit (1/1000 dm), target dạng thưa (chỉ số đỉnh + độ lệch);
// mỗi mảng tách byte thấp/byte cao để gzip nén tốt hơn, trình duyệt ghép lại khi đọc.
import { mkdirSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

const SRC = 'https://raw.githubusercontent.com/makehumancommunity/makehuman/master/makehuman';
const CACHE = 'tools/3d/.cache', OUT = 'public/assets/3d', Q = 1000; // 1/1000 dm = 0,1 mm
const TARGETS = [
  ...['female', 'male'].map((g) => `macrodetails/asian-${g}-young`),
  ...['female', 'male'].flatMap((g) => ['min', 'average', 'max'].flatMap((m) => ['min', 'average', 'max'].map((w) => `macrodetails/universal-${g}-young-${m}muscle-${w}weight`))),
  ...['waist', 'hips', 'bust', 'neck', 'upperarm', 'thigh', 'calf'].flatMap((k) => ['decr', 'incr'].map((x) => `measure/measure-${k}-circ-${x}`)),
  'stomach/stomach-pregnant-decr', 'stomach/stomach-pregnant-incr',
];
mkdirSync(CACHE, { recursive: true }); mkdirSync(OUT, { recursive: true });
const get = async (path) => {
  const f = `${CACHE}/${path.replace(/\//g, '__')}`;
  if (!existsSync(f)) { const r = await fetch(`${SRC}/${path}`); if (!r.ok) throw new Error(`${path}: ${r.status}`); writeFileSync(f, Buffer.from(await r.arrayBuffer())); }
  return readFileSync(f, 'utf8');
};

// Lưới gốc: giữ mặt thuộc nhóm body, đánh lại chỉ số đỉnh
const obj = await get('data/3dobjs/base.obj');
const V = [], tris = []; let group = '';
for (const line of obj.split('\n')) {
  if (line.startsWith('v ')) V.push(line.slice(2).trim().split(/\s+/).map(Number));
  else if (line.startsWith('g ')) group = line.slice(2).trim();
  else if (line.startsWith('f ') && group === 'body') {
    const f = line.slice(2).trim().split(/\s+/).map((t) => +t.split('/')[0] - 1);
    for (let i = 1; i < f.length - 1; i++) tris.push(f[0], f[i], f[i + 1]);
  }
}
const map = new Map(), keep = [];
for (const i of tris) if (!map.has(i)) { map.set(i, keep.length); keep.push(i); }
const n = keep.length; if (n > 65535) throw new Error('quá nhiều đỉnh cho Uint16');
const pos = new Int16Array(n * 3); keep.forEach((o, i) => V[o].forEach((c, a) => (pos[i * 3 + a] = Math.round(c * Q))));
const idx = Uint16Array.from(tris, (i) => map.get(i));

// Vòng đo (chu vi) từ plugin đo của MakeHuman: dùng để chỉnh target vòng eo, mông… theo số đo cm
const py = await get('plugins/0_modeling_a_measurement.py');
const rings = {};
for (const m of py.matchAll(/Measures\['measure\/measure-([a-z]+)-circ-decr\|incr'\]\s*=\s*\[([\d,\s]+)\]/g)) {
  const r = m[2].split(',').map((s) => map.get(+s.trim()));
  if (r.every((x) => x !== undefined)) rings[m[1]] = r;
}

// Target: "chỉ_số dx dy dz", bỏ dòng chú thích
const parts = [pos.buffer, idx.buffer], meta = { n, tris: idx.length / 3, q: Q, targets: [], rings, license: 'MakeHuman assets, CC0 1.0' };
let off = pos.byteLength + idx.byteLength;
for (const t of TARGETS) {
  const rows = (await get(`data/targets/${t}.target`)).split('\n').filter((l) => l && !l.startsWith('#')).map((l) => l.trim().split(/\s+/).map(Number)).filter((r) => map.has(r[0]) && Math.hypot(r[1], r[2], r[3]) > 0.001); // bỏ lệch < 0,1 mm
  const ti = Uint16Array.from(rows, (r) => map.get(r[0])), td = new Int16Array(rows.length * 3);
  rows.forEach((r, k) => { for (let a = 0; a < 3; a++) td[k * 3 + a] = Math.max(-32767, Math.min(32767, Math.round(r[a + 1] * Q))); });
  meta.targets.push({ name: t.split('/')[1], k: rows.length, off });
  parts.push(ti.buffer, td.buffer); off += ti.byteLength + td.byteLength;
}
const shuf = (ab) => { const b = new Uint8Array(ab), h = b.length / 2, o = new Uint8Array(b.length); for (let i = 0; i < h; i++) { o[i] = b[i * 2]; o[h + i] = b[i * 2 + 1]; } return o; };
const bin = Buffer.concat(parts.map((b) => Buffer.from(shuf(b))));
writeFileSync(`${OUT}/body.bin.gz`, gzipSync(bin, { level: 9 }));
writeFileSync(`${OUT}/body.json`, JSON.stringify(meta));
console.log(`${n} đỉnh, ${meta.tris} tam giác, ${meta.targets.length} target, vòng đo: ${Object.keys(rings).join(', ')}; ${(bin.length / 1024).toFixed(0)} KB → gzip ${(gzipSync(bin, { level: 9 }).length / 1024).toFixed(0)} KB`);
