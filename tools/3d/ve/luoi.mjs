// Xuất lưới của 20 dáng mẫu cho xuat.mjs, ghep.py, nuong.py: node tools/3d/ve/luoi.mjs → .cache/n/<mã>.f32 (mỗi đỉnh: vị trí, pháp tuyến, rồi chỗ trên ảnh x, y, độ sâu, độ nghiêng của từng góc trong KHUNG), <giới>.json, <giới>-f.u16, <giới>-goc.f32, <giới>-uv.f32, <giới>-nhom.u8, <giới>-tay.f32 (cánh tay: 1), <giới>-e.f32 (cách mép vải, cách cạp quần / gấu áo)
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { unpack, body } from '../body-shape.js';
import { MAU, dangMau } from '../../../src/scripts/body-figure.js';
import { KHUNG, chieu, huongMem } from '../body-view.js';
const G = new URL('../', import.meta.url).pathname, RA = new URL('./.cache/n/', import.meta.url).pathname, ghi = (f, a) => writeFileSync(RA + f, Buffer.from(a.buffer, a.byteOffset, a.byteLength)); mkdirSync(RA, { recursive: true });
const SO = 6 + 4 * KHUNG.goc.length;
for (const sex of ['nam', 'nu']) {
  const b = body(unpack(new Uint8Array(gunzipSync(readFileSync(`${G}nguoi-${sex}.bin.gz`))))), { goc, nhom } = b.nen(), n = nhom.length;
  ghi(`${sex}-f.u16`, b.faces); ghi(`${sex}-goc.f32`, goc); ghi(`${sex}-uv.f32`, b.trai(b.get('d.uv'), 2)); ghi(`${sex}-e.f32`, b.trai(new Float32Array(new Uint8Array(readFileSync(`${RA}${sex}-e0.f32`)).buffer), 2)); ghi(`${sex}-nhom.u8`, nhom); ghi(`${sex}-tay.f32`, b.trai(Float32Array.from(b.get('d.tay'), (v) => v / 255), 1)); writeFileSync(`${RA}${sex}.json`, JSON.stringify({ n, nhom: b.nhom, khung: KHUNG }));
  for (const m of MAU[sex]) { const D = b.dung(dangMau(sex, m, KHUNG.cm[sex]), true), mem = { ...D, N: huongMem(D, nhom) }, V = KHUNG.goc.map((_, q) => chieu(mem, q)), o = new Float32Array(n * SO);
    for (let i = 0; i < n; i++) { o.set(D.P.subarray(i * 3, i * 3 + 3), i * SO); o.set(D.N.subarray(i * 3, i * 3 + 3), i * SO + 3); V.forEach((v, q) => o.set([v.u[i * 2], v.u[i * 2 + 1], v.sau[i], v.nghieng[i]], i * SO + 6 + q * 4)); } ghi(`${sex}-${m[0]}.f32`, o); console.log(sex, m[0]); }
}
