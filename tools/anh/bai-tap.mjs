// Ảnh và clip động tác cho công cụ giáo án + thư viện bài tập: npm run bai-tap
// → public/assets/bai-tap/<id>.webp (ảnh tĩnh, dùng khi in PDF và làm poster)
// → public/assets/bai-tap/dong/<id>.mp4 (clip lặp, không tiếng, ~2–6 giây)
// Nguồn (đều miễn phí bản quyền):
// - free-exercise-db (Unlicense): ảnh 0.jpg + 1.jpg, ghép thành clip chuyển động mượt.
// - gymatlas-media (CC0 1.0): video thật cho các bài trùng khớp (bảng VIDEO bên dưới). Ghim theo tag v1.1.0.
// Cần ffmpeg. Dựng lại mọi clip ghép từ hai ảnh: npm run bai-tap -- --lam-lai. Bài mới: thêm vào src/data/giao-an.js là script tự tải; có video CC0 khớp thì thêm vào VIDEO.
import { mkdirSync, existsSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import sharp from 'sharp';
import { EX, FIX } from '../../src/data/giao-an.js';
const VIDEO = {
  Barbell_Squat: 'barbell-back-squat', Leg_Press: 'leg-press', Barbell_Hip_Thrust: 'barbell-hip-thrust',
  Dumbbell_Bench_Press: 'dumbbell-bench-press', Standing_Military_Press: 'military-press', 'Wide-Grip_Lat_Pulldown': 'lat-pull-down',
  Pullups: 'wide-grip-pull-up', Bent_Over_Barbell_Row: 'bent-over-row', Seated_Cable_Rows: 'seated-cable-row',
  Seated_Leg_Curl: 'seated-leg-curl', Side_Lateral_Raise: 'dumbbell-lateral-raise', Standing_Calf_Raises: 'standing-machine-calf-raise',
};
// Video gốc có cảnh cắt góc máy: chỉ lấy đoạn rõ nhất [bắt đầu, kết thúc] (giây). Video khác lấy 6 giây đầu.
const CUT = { Barbell_Squat: [0, 2.9], Leg_Press: [4.05, 8], Standing_Calf_Raises: [1, 4.95] };
const GA = 'https://cdn.jsdelivr.net/gh/mytoandeptrai/gymatlas-media@v1.1.0/media/video/';
const FDB = 'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/';
const ids = new Set([...Object.values(EX).flat(), ...Object.values(FIX).flat()].map((e) => e.img));
const CACHE = 'tools/anh/.cache/bai-tap';
for (const d of ['public/assets/bai-tap/dong', CACHE]) mkdirSync(d, { recursive: true });
const get = async (url, file) => {
  if (existsSync(file)) return file;
  const r = await fetch(url); if (!r.ok) throw new Error(`${r.status} ${url}`);
  writeFileSync(file, Buffer.from(await r.arrayBuffer())); return file;
};
const ff = (args) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...args]);
const H264 = ['-an', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-profile:v', 'main', '-movflags', '+faststart'];
let n = 0, v = 0;
for (const id of ids) {
  try {
    const f0 = await get(`${FDB}${id}/0.jpg`, `${CACHE}/${id}-0.jpg`);
    const still = `public/assets/bai-tap/${id}.webp`;
    if (!existsSync(still)) { await sharp(f0).resize(360).webp({ quality: 72 }).toFile(still); n++; }
    const clip = `public/assets/bai-tap/dong/${id}.mp4`;
    if (existsSync(clip) && (VIDEO[id] || !process.argv.includes('--lam-lai'))) continue;
    if (VIDEO[id]) {
      const src = await get(`${GA}${VIDEO[id]}.mp4`, `${CACHE}/${id}.mp4`);
      const [a, z] = CUT[id] || [0, 6];
      ff(['-ss', String(a), '-i', src, '-t', String(z - a), '-vf', 'scale=480:-2,fps=24', '-crf', '30', ...H264, clip]);
    } else {
      // Ghép 2 tư thế, cắt thẳng: chuyển mờ dù chỉ 2 khung hình vẫn có lúc nhìn ra hai người chồng nhau. Quay về tư thế đầu để lặp không giật.
      const f1 = await get(`${FDB}${id}/1.jpg`, `${CACHE}/${id}-1.jpg`);
      const sc = 'scale=480:320:force_original_aspect_ratio=increase,crop=480:320,setsar=1,fps=24,format=yuv420p';
      ff(['-loop', '1', '-t', '1', '-i', f0, '-loop', '1', '-t', '1.4', '-i', f1, '-loop', '1', '-t', '0.6', '-i', f0,
        '-filter_complex', `[0]${sc}[a];[1]${sc}[b];[2]${sc}[c];[a][b][c]concat=n=3:v=1`, '-crf', '28', ...H264, clip]);
    }
    v++;
  } catch (e) { console.log(`✗ ${id}: ${e.message}`); process.exitCode = 1; }
}
console.log(`Ảnh mới ${n}, clip mới ${v}, tổng ${ids.size} bài tập.`);
