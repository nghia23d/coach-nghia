// Máy quay lúc dựng khung cho AI vẽ và phép chiếu ảnh vẽ lên lưới. Các bước trong tools/3d/ve/ dùng chung nên luôn khớp nhau. Web chỉ chép lại phép chiếu cho thước chiều cao: chieu() trong src/scripts/body-2d.js.
import { PerspectiveCamera, Vector3, MathUtils } from 'three';

// Khung hình w × h, ảnh vẽ cắt ra từ (x, y) cao H, ảnh lưu chỉ giữ cột X0 … X0 + RONG. Mỗi dáng sáu ảnh quanh người: goc là người xoay bao nhiêu ở từng ảnh, duoi là đuôi tên file
export const KHUNG = {
  w: 1164, h: 1745, x: 70, y: [53, 35, 35, 35, 35, 35], H: 1536, X0: 190, RONG: 624, cm: { nam: 172, nu: 160 },
  goc: [0.35, 0.35 + Math.PI, -Math.PI / 2, Math.PI / 2, -0.75, 0.98],
  duoi: ['', '-sau', '-ben', '-phai', '-cheo', '-cheophai'], // trước, sau lưng, ngang quay mặt sang trái, sang phải, chếch sang trái, sang phải
};
export const datMay = (c, H, ar) => { const need = (H * 1.215) / (2 * Math.tan((c.fov * Math.PI) / 360)), z = Math.max(need, (need / ar) * 0.62); c.aspect = ar; c.position.set(0, H * 0.55, z); c.lookAt(0, H * 0.462, 0); c.updateProjectionMatrix(); c.updateMatrixWorld(); return z; };
// Đầu ngoái về phía người xem. 0.15: đầu đã quay sẵn chừng đó trong theDung(); người quay lưng đi thì thôi ngoái. w: giữa góc trước và góc ngang thì ngoái ít lại để mặt quay đều qua góc chếch
export const goDau = (rot) => { const g = Math.atan2(Math.sin(rot - 0.15), Math.cos(rot - 0.15)), w = 1 - (g < 0 ? 0.75 : 0.7) * Math.sin(Math.PI * Math.min(1, Math.max(0, g < 0 ? -g / 1.72 : (g - 0.2) / 1.22))) ** 2; return -g * Math.exp(-1.2 * g * g) * w; };
export const vungCo = (H, [y, z]) => [y - 0.06 * H, y - 0.008 * H, z]; // cổ từ độ cao nào tới độ cao nào thì ngoái dần, quanh trục z nào

// Hướng da để tính ảnh nào nhìn thẳng chỗ đó nhất. Trên đầu thì lấy hướng tròn đều quanh sọ: theo da thật thì mí mắt, cánh mũi, khoé miệng mỗi chỗ lấy một ảnh, mặt thành chắp vá. loai: nhóm của đỉnh (trên 3 là tóc)
export function huongMem({ P, N, M, co }, loai) {
  const o = N.slice(), k = M.cm / 172, v = new Vector3();
  for (let i = 0; i < loai.length; i++) { const y = P[i * 3 + 1], t = MathUtils.smoothstep(y, co[0] - 0.01, co[0] + 0.03); if (!t) continue; const toc = loai[i] > 3; v.set(P[i * 3], (y - co[0] - 0.12 * k) * (toc ? 1 : 0.35), P[i * 3 + 2] - co[1] - 0.015).normalize(); const r = toc ? 0.5 : 0.12; v.set(v.x + N[i * 3] * r, v.y + N[i * 3 + 1] * r, v.z + N[i * 3 + 2] * r).normalize(); for (let c = 0; c < 3; c++) o[i * 3 + c] += (v.getComponent(c) - N[i * 3 + c]) * t; }
  return o;
}

// Chỗ của từng đỉnh trên ảnh q của dáng D = { P, N, M, co }: u = (x, y) trong ảnh 0–1, sau = độ sâu (m, nhỏ là gần), nghieng = mặt da quay về máy quay tới đâu (1 là đối diện)
export function chieu({ P, N, M, co }, q) {
  const H = M.cm / 100, cam = new PerspectiveCamera(20, 1, 0.5, 30), n = P.length / 3, u = new Float32Array(n * 2), sau = new Float32Array(n), nghieng = new Float32Array(n), v = new Vector3(), m = new Vector3(), [y0, y1, cz] = vungCo(H, co), a0 = goDau(KHUNG.goc[q]);
  const c = Math.cos(KHUNG.goc[q]), s = Math.sin(KHUNG.goc[q]); datMay(cam, H, KHUNG.w / KHUNG.h);
  for (let i = 0; i < n; i++) {
    const a = a0 * MathUtils.smoothstep(P[i * 3 + 1], y0, y1), c1 = Math.cos(a), s1 = Math.sin(a), xoay = (x, y, z, o, e) => { const X = x * c1 + z * s1, Z = o + z * c1 - x * s1; e.set(X * c + Z * s, y, Z * c - X * s); };
    xoay(P[i * 3], P[i * 3 + 1], P[i * 3 + 2] - cz, cz, v); xoay(N[i * 3], N[i * 3 + 1], N[i * 3 + 2], 0, m); sau[i] = -v.z; nghieng[i] = m.dot(cam.position.clone().sub(v).normalize()); v.project(cam);
    u[i * 2] = (((v.x + 1) / 2) * KHUNG.w - KHUNG.x - KHUNG.X0) / KHUNG.RONG; u[i * 2 + 1] = (((1 - v.y) / 2) * KHUNG.h - KHUNG.y[q]) / KHUNG.H;
  }
  return { u, sau, nghieng };
}

// Bảng độ sâu của một ảnh vẽ: mỗi ô giữ độ sâu (m) của chỗ gần máy quay nhất. Shader so độ sâu của điểm đang tô với bảng này (như bóng đổ trong game) để biết ảnh có thấy điểm đó không: hông sau cánh tay, đùi sau bàn tay…
export const BANG = [208, 512];
export function doSau({ u, sau }, F) {
  const [W, H] = BANG, z = new Float32Array(W * H).fill(99);
  for (let f = 0; f < F.length; f += 3) {
    const [a, b, c] = [F[f], F[f + 1], F[f + 2]], ax = u[a * 2] * W - 0.5, ay = u[a * 2 + 1] * H - 0.5, bx = u[b * 2] * W - 0.5, by = u[b * 2 + 1] * H - 0.5, cx = u[c * 2] * W - 0.5, cy = u[c * 2 + 1] * H - 0.5, d = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy); if (Math.abs(d) < 1e-6) continue;
    for (let y = Math.max(0, Math.ceil(Math.min(ay, by, cy))); y <= Math.min(H - 1, Math.max(ay, by, cy)); y++) for (let x = Math.max(0, Math.ceil(Math.min(ax, bx, cx))); x <= Math.min(W - 1, Math.max(ax, bx, cx)); x++) {
      const p = ((by - cy) * (x - cx) + (cx - bx) * (y - cy)) / d, q = ((cy - ay) * (x - cx) + (ax - cx) * (y - cy)) / d, r = 1 - p - q; if (p < -1e-4 || q < -1e-4 || r < -1e-4) continue;
      const s = sau[a] * p + sau[b] * q + sau[c] * r, i = y * W + x; if (s < z[i]) z[i] = s;
    }
  }
  return z;
}
