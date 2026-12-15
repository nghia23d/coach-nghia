// Dựng mô hình người 3D cho công cụ phân tích cơ thể: node tools/3d/build.mjs
// Nguồn: MakeHuman (mô hình gốc + target, CC0 1.0, xem tools/3d/LICENSE-MakeHuman.txt). Tự tải vào tools/3d/.cache.
// Ra: public/assets/3d/body.bin.gz (nén gzip, trình duyệt giải bằng DecompressionStream) + public/assets/3d/body.json (mô tả).
// Giữ da và nhãn cầu (bỏ răng, khớp, lưới phụ); thêm tóc, lông mày, lông mi dạng lưới bám theo da và ảnh da thật (gói CC0 của MakeHuman). Vị trí và target là số nguyên 16 bit (1/1000 dm), target dạng thưa (chỉ số đỉnh + độ lệch);
// mỗi mảng tách byte thấp/byte cao để gzip nén tốt hơn, trình duyệt ghép lại khi đọc.
import { mkdirSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { execSync } from 'node:child_process';
import sharp from 'sharp';

const SRC = 'https://raw.githubusercontent.com/makehumancommunity/makehuman/master/makehuman';
const CACHE = 'tools/3d/.cache', OUT = 'public/assets/3d', Q = 1000; // 1/1000 dm = 0,1 mm
const TARGETS = [
  ...['female', 'male'].map((g) => `macrodetails/asian-${g}-young`),
  ...['female', 'male'].flatMap((g) => ['min', 'average', 'max'].flatMap((m) => ['min', 'average', 'max'].map((w) => `macrodetails/universal-${g}-young-${m}muscle-${w}weight`))),
  ...['waist', 'hips', 'bust', 'neck', 'upperarm', 'thigh', 'calf'].flatMap((k) => ['decr', 'incr'].map((x) => `measure/measure-${k}-circ-${x}`)),
  'stomach/stomach-pregnant-decr', 'stomach/stomach-pregnant-incr',
  // mỡ ở mặt và cổ (nọng cằm, má), mông
  'neck/neck-double-incr', 'head/head-fat-incr', 'cheek/l-cheek-volume-incr', 'cheek/r-cheek-volume-incr', 'buttocks/buttocks-volume-incr',
  // khối cơ từng vùng (ngực, lưng xô, vai, bắp tay, đùi, dáng chữ V): để dáng mục tiêu tăng cơ đổi rõ
  'torso/torso-muscle-pectoral-incr', 'torso/torso-muscle-dorsi-incr', 'torso/torso-vshape-incr',
  ...['l', 'r'].flatMap((c) => ['upperarm-shoulder-muscle', 'upperarm-muscle', 'upperleg-muscle'].map((k) => `armslegs/${c}-${k}-incr`)),
];
// Nhóm lưới giữ lại: 0 da, 1 nhãn cầu (lưới phụ của MakeHuman, cũng biến dạng theo target)
const GROUPS = { body: 0, 'helper-l-eye': 1, 'helper-r-eye': 1 };
mkdirSync(CACHE, { recursive: true }); mkdirSync(OUT, { recursive: true });
const get = async (path) => {
  const f = `${CACHE}/${path.replace(/\//g, '__')}`;
  if (!existsSync(f)) { const r = await fetch(`${SRC}/${path}`); if (!r.ok) throw new Error(`${path}: ${r.status}`); writeFileSync(f, Buffer.from(await r.arrayBuffer())); }
  return readFileSync(f, 'utf8');
};

// Gói tài nguyên CC0 (ảnh da, tóc, lông mày, lông mi): tải 1 lần ~280 MB, chỉ giải nén phần cần rồi xoá file zip
const PACK = `${CACHE}/pack`, PACK_URL = 'http://files.makehumancommunity.org/asset_packs/makehuman_system_assets/makehuman_system_assets_cc0.zip';
const PROXIES = { 'toc-nam': 'hair/short04/short04', 'toc-nu': 'hair/ponytail01/ponytail01', may: 'eyebrows/eyebrow001/eyebrow001', mi: 'eyelashes/eyelashes01/eyelashes01', 'do-nu': 'clothes/female_sportsuit01/female_sportsuit01' };
if (!existsSync(`${PACK}/skins/middleage_asian_male`)) {
  mkdirSync(PACK, { recursive: true });
  execSync(`curl -sL -o a.zip ${PACK_URL} && unzip -qo a.zip 'skins/young_asian_*' 'skins/old_asian_*' 'skins/middleage_asian_*' ${Object.values(PROXIES).map((p) => `'${p.split('/').slice(0, 2).join('/')}/*'`).join(' ')} && rm a.zip`, { cwd: PACK, stdio: 'inherit' });
}

// Lưới gốc: giữ các nhóm trong GROUPS. Đỉnh nằm trên đường nối UV được tách theo cặp (đỉnh, uv);
// canon[i] = đỉnh đầu tiên cùng vị trí (để tính pháp tuyến liền mạch). Thứ tự: da [0,nb), mắt [nb,nm), đỉnh "ma" [nm,n) chỉ để neo tóc.
const obj = await get('data/3dobjs/base.obj');
const V = [], VT = [], byG = [[], []]; let group = '';
for (const line of obj.split('\n')) {
  if (line.startsWith('v ')) V.push(line.slice(2).trim().split(/\s+/).map(Number));
  else if (line.startsWith('vt ')) VT.push(line.slice(3).trim().split(/\s+/).map(Number));
  else if (line.startsWith('g ')) group = line.slice(2).trim();
  else if (line.startsWith('f ') && group in GROUPS) {
    const f = line.slice(2).trim().split(/\s+/).map((t) => t.split('/').slice(0, 2).map((x) => +x - 1).join('/'));
    for (let i = 1; i < f.length - 1; i++) byG[GROUPS[group]].push(f[0], f[i], f[i + 1]);
  }
}
const key = new Map(), keep = [], uvOf = [], all = new Map(); // all: đỉnh gốc → mọi đỉnh mới
const put = (o, t) => { const i = keep.length; keep.push(o); uvOf.push(t); if (!all.has(o)) all.set(o, []); all.get(o).push(i); return i; };
const idx = [];
byG.forEach((t) => { for (const k of t) { if (!key.has(k)) { const [o, vt] = k.split('/').map(Number); key.set(k, put(o, vt)); } idx.push(key.get(k)); } if (t === byG[0]) byG.nb = keep.length; });
const nb = byG.nb, nm = keep.length;

// Lưới bám da (.mhclo): mỗi đỉnh = tổ hợp 3 đỉnh gốc + độ lệch, độ lệch co giãn theo kích thước đầu (x/y/z_scale)
const W = 20000, proxies = [];
for (const [name, path] of Object.entries(PROXIES)) {
  const clo = readFileSync(`${PACK}/${path}.mhclo`, 'utf8').split('\n'), o = readFileSync(`${PACK}/${path}.obj`, 'utf8').split('\n');
  const sc = {}; for (const l of clo) { const m = l.match(/^([xyz])_scale\s+(\d+)\s+(\d+)\s+([\d.]+)/); if (m) sc[m[1]] = [+m[2], +m[3], +m[4]]; }
  const rows = clo.slice(clo.findIndex((l) => l.startsWith('verts')) + 1).map((l) => l.trim().split(/\s+/).map(Number)).filter((r) => (r.length === 9 || r.length === 1) && r.every(Number.isFinite)).map((r) => (r.length === 1 ? [r[0], r[0], r[0], 1, 0, 0, 0, 0, 0] : r));
  const pv = [], pt = [], pf = [], pk = new Map(), pidx = [];
  for (const l of o) {
    if (l.startsWith('v ')) pv.push(1); else if (l.startsWith('vt ')) pt.push(l.slice(3).trim().split(/\s+/).map(Number));
    else if (l.startsWith('f ')) { const f = l.slice(2).trim().split(/\s+/).map((t) => t.split('/').slice(0, 2).map((x) => +x - 1).join('/')); for (let i = 1; i < f.length - 1; i++) pidx.push(f[0], f[i], f[i + 1]); }
  }
  if (rows.length < pv.length) throw new Error(`${name}: ${rows.length} dòng mhclo, ${pv.length} đỉnh`); // sau phần đỉnh còn mục delete_verts, bỏ qua
  for (const k of pidx) if (!pk.has(k)) { pk.set(k, pf.length); pf.push(k.split('/').map(Number)); }
  // delete_verts: đỉnh da nằm dưới quần áo, ẩn đi để da không lòi qua vải ("a - b" là khoảng)
  const del = []; const dv = clo.findIndex((l) => l.startsWith('delete_verts'));
  if (dv >= 0) { const tk = clo.slice(dv + 1).join(' ').trim().split(/\s+/); for (let i = 0; i < tk.length; i++) { if (tk[i + 1] === '-') { for (let v = +tk[i]; v <= +tk[i + 2]; v++) del.push(v); i += 2; } else if (tk[i] !== '') del.push(+tk[i]); } }
  proxies.push({ name, sc, del, rows: pf.map(([v]) => rows[v]), uv: pf.map(([, t]) => pt[t]), idx: pidx.map((k) => pk.get(k)) });
}
// Đỉnh gốc mà tóc/lông mày bám vào nhưng không thuộc da hay mắt: giữ vị trí và target, không có tam giác
const need = new Set(proxies.flatMap((p) => [...p.rows.flatMap((r) => r.slice(0, 3)), ...Object.values(p.sc).flatMap((s) => s.slice(0, 2))]));
for (const o of need) if (!all.has(o)) put(o, -1);
const n = keep.length; if (n > 65535) throw new Error('quá nhiều đỉnh cho Uint16');
const one = (o) => all.get(o)[0];
const pos = new Int16Array(n * 3); keep.forEach((o, i) => V[o].forEach((c, a) => (pos[i * 3 + a] = Math.round(c * Q))));
const uv = new Uint16Array(nm * 2); for (let i = 0; i < nm; i++) { const t = VT[uvOf[i]] || [0, 0]; uv[i * 2] = Math.round(t[0] * 65535); uv[i * 2 + 1] = Math.round(t[1] * 65535); }
const canon = Uint16Array.from({ length: nm }, (_, i) => one(keep[i]));

// Vòng đo (chu vi) từ plugin đo của MakeHuman: dùng để chỉnh target vòng eo, mông… theo số đo cm
const py = await get('plugins/0_modeling_a_measurement.py');
const rings = {};
for (const m of py.matchAll(/Measures\['measure\/measure-([a-z]+)-circ-decr\|incr'\]\s*=\s*\[([\d,\s]+)\]/g)) {
  const r = m[2].split(',').map((s) => all.get(+s.trim())?.[0]);
  if (r.every((x) => x !== undefined)) rings[m[1]] = r;
}

const parts = [], meta = { n, nb, nm, tris: idx.length / 3, q: Q, w: W, targets: [], proxies: [], rings, license: 'MakeHuman assets, CC0 1.0' };
let off = 0; const push = (arr) => { const o = off; parts.push(arr.buffer); off += arr.byteLength; return o; };
push(pos); push(Uint16Array.from(idx)); meta.uv = push(uv); meta.canon = push(canon);
// Target: "chỉ_số dx dy dz", bỏ dòng chú thích; đỉnh tách đôi nhận cùng độ lệch
// Target tuổi (tuoi-male, tuoi-female) = (asian-old − asian-young) + (universal-old − universal-young, cơ và mỡ trung bình): cộng thêm theo tuổi lên dáng trẻ
const raw = async (t) => (await get(`data/targets/${t}.target`)).split('\n').filter((l) => l && !l.startsWith('#')).map((l) => l.trim().split(/\s+/).map(Number));
const AGE = ['male', 'female'].map((g) => ({ name: `tuoi-${g}`, sum: [[1, `macrodetails/asian-${g}-old`], [-1, `macrodetails/asian-${g}-young`], [1, `macrodetails/universal-${g}-old-averagemuscle-averageweight`], [-1, `macrodetails/universal-${g}-young-averagemuscle-averageweight`]] }));
for (const t of [...TARGETS, ...AGE]) {
  let src; // thân chỉ già một nửa, đầu và cổ đủ (chuyển mềm quanh chân cổ, y ≈ 5,5–6,3 dm); nọng và cổ (y ≈ 5,85–6,75) giảm thêm tới 55% (nam) / 18% (nữ) để không dồn khối; riêng nam, phần nhô ra trước dưới cằm giảm thêm 96%, má trước (y ≈ 6,4–7,3) bớt phồng 26%, quanh miệng (y ≈ 6,8–7,15) bớt nhô thêm 8%
  if (t.sum) { const m = new Map(); for (const [k, path] of t.sum) for (const r of await raw(path)) { const d = m.get(r[0]) || [r[0], 0, 0, 0]; d[1] += k * r[1]; d[2] += k * r[2]; d[3] += k * r[3]; m.set(r[0], d); } src = [...m.values()].map((d) => { const y = V[d[0]][1], k = (0.5 + 0.5 * Math.min(1, Math.max(0, (y - 5.5) / 0.8))) * (1 - (t.name === 'tuoi-male' ? 0.55 : 0.18) * Math.max(0, 1 - Math.abs(y - 6.3) / 0.45)); const fz = t.name === 'tuoi-male' && V[d[0]][2] > 0.3 ? 1 - 0.96 * Math.max(0, 1 - Math.abs(y - 6.3) / 0.55) : 1; const ma = t.name === 'tuoi-male' && V[d[0]][2] > 0.3 ? 1 - 0.26 * Math.max(0, 1 - Math.abs(y - 6.8) / 0.55) : 1; const mi = t.name === 'tuoi-male' && V[d[0]][2] > 0.3 ? 1 - 0.08 * Math.max(0, 1 - Math.abs(y - 6.97) / 0.22) : 1; return [d[0], d[1] * k * ma, d[2] * k, d[3] * k * fz * ma * mi]; }); } else src = await raw(t);
  const rows = src.filter((r) => all.has(r[0]) && Math.hypot(r[1], r[2], r[3]) > 0.001) // bỏ lệch < 0,1 mm
    .flatMap((r) => all.get(r[0]).map((i) => [i, r[1], r[2], r[3]]));
  const ti = Uint16Array.from(rows, (r) => r[0]), td = new Int16Array(rows.length * 3);
  rows.forEach((r, k) => { for (let a = 0; a < 3; a++) td[k * 3 + a] = Math.max(-32767, Math.min(32767, Math.round(r[a + 1] * Q))); });
  meta.targets.push({ name: t.name || t.split('/')[1], k: rows.length, off: push(ti) }); push(td);
}
for (const p of proxies) {
  const nv = p.rows.length, i16 = (f) => Int16Array.from(p.rows.flatMap(f), (x) => Math.max(-32767, Math.min(32767, Math.round(x * W))));
  const m = { name: p.name, nv, tris: p.idx.length / 3, sc: Object.fromEntries(Object.entries(p.sc).map(([k, s]) => [k, [one(s[0]), one(s[1]), s[2]]])) };
  if (p.del.length) m.del = p.del.flatMap((o) => all.get(o) || []);
  m.off = push(Uint16Array.from(p.rows.flatMap((r) => r.slice(0, 3).map(one)))); push(i16((r) => r.slice(3, 6))); push(i16((r) => r.slice(6, 9)));
  push(Uint16Array.from(p.uv.flat(), (x) => Math.round(Math.max(0, Math.min(1, x)) * 65535))); push(Uint16Array.from(p.idx));
  meta.proxies.push(m);
}
const shuf = (ab) => { const b = new Uint8Array(ab), h = b.length / 2, o = new Uint8Array(b.length); for (let i = 0; i < h; i++) { o[i] = b[i * 2]; o[h + i] = b[i * 2 + 1]; } return o; };
const bin = Buffer.concat(parts.map((b) => Buffer.from(shuf(b))));
writeFileSync(`${OUT}/body.bin.gz`, gzipSync(bin, { level: 9 }));
writeFileSync(`${OUT}/body.json`, JSON.stringify(meta));

// Ảnh: da 1024 px (webp), tóc/lông mày/lông mi giữ kênh trong suốt
const img = (src, dst, size, q = 78) => sharp(`${PACK}/${src}`).resize(size, size).webp({ quality: q, alphaQuality: 80 }).toFile(`${OUT}/${dst}.webp`);
await Promise.all([
  img('skins/young_asian_male/young_lightskinned_male_diffuse3.png', 'da-nam', 1024, 90), img('skins/young_asian_female/young_lightskinned_female_diffuse3.png', 'da-nu', 1024, 90),
  img('hair/short04/short04_diffuse.png', 'toc-nam', 1024, 70), img('hair/ponytail01/ponytail01_diffuse.png', 'toc-nu', 1024, 70),
  img('eyebrows/eyebrow001/eyebrow001.png', 'may', 256), img('eyelashes/eyelashes01/eyelashes01.png', 'mi', 256),
  sharp(`${PACK}/clothes/female_sportsuit01/female_sportsuit01_ao.png`).resize(1024, 1024).webp({ quality: 80 }).toFile(`${OUT}/do-nu.webp`), // chỉ lấy bóng nếp vải, màu đặt trong shader
]);
// Da tuổi trung niên (-trung) và lớn tuổi (-gia), chỉ tải khi cần: cân màu về tông da trẻ cùng giới (ảnh gốc ngả cam), giữ nguyên nếp da
for (const [g, sex] of [['nam', 'male'], ['nu', 'female']]) for (const [ten, old] of [['trung', `skins/middleage_asian_${sex}/middleage_lightskinned_${sex}_diffuse2.png`], ['gia', `skins/old_asian_${sex}/old_lightskinned_${sex}_diffuse2.png`]]) {
  const mean = async (f) => (await sharp(`${PACK}/${f}`).resize(256, 256).removeAlpha().stats()).channels.map((c) => c.mean), [o, y] = [await mean(old), await mean(`skins/young_asian_${sex}/young_lightskinned_${sex}_diffuse3.png`)];
  await sharp(`${PACK}/${old}`).resize(1024, 1024).removeAlpha().linear(o.map((v, k) => 1 + 0.9 * (y[k] / v - 1)), [0, 0, 0]).modulate({ saturation: 0.94 }).webp({ quality: 88 }).toFile(`${OUT}/da-${g}-${ten}.webp`);
}
console.log(`${n} đỉnh (da ${nb}, mắt ${nm - nb}, neo ${n - nm}), ${meta.tris} tam giác, ${meta.targets.length} target, lưới bám: ${proxies.map((p) => `${p.name} ${p.rows.length}`).join(', ')}; ${(bin.length / 1024).toFixed(0)} KB → gzip ${(gzipSync(bin, { level: 9 }).length / 1024).toFixed(0)} KB`);
