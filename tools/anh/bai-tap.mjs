// Tải ảnh động tác cho công cụ giáo án: node tools/anh/bai-tap.mjs → public/assets/bai-tap/<id>.webp
// Nguồn: free-exercise-db (Unlicense). Lấy ảnh tư thế bắt đầu (0.jpg), thu nhỏ 360px.
import { mkdirSync, existsSync } from 'node:fs';
import sharp from 'sharp';
import { EX, FIX } from '../../src/data/giao-an.js';
const ids = new Set([...Object.values(EX).flat(), ...Object.values(FIX).flat()].map((e) => e.img));
mkdirSync('public/assets/bai-tap', { recursive: true });
let n = 0;
for (const id of ids) {
  const out = `public/assets/bai-tap/${id}.webp`;
  if (existsSync(out)) continue;
  const r = await fetch(`https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/${id}/0.jpg`);
  if (!r.ok) { console.log(`✗ ${id}: ${r.status}`); process.exitCode = 1; continue; }
  await sharp(Buffer.from(await r.arrayBuffer())).resize(360).webp({ quality: 72 }).toFile(out); n++;
}
console.log(`Tải ${n} ảnh, tổng ${ids.size} bài tập.`);
