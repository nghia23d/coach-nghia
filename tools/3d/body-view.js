// Máy quay lúc dựng khung cho AI vẽ và phép chiếu ảnh vẽ lên lưới. Các bước trong tools/3d/ve/ dùng chung nên luôn khớp nhau. Web chỉ chép lại phép chiếu cho thước chiều cao: chieu() trong src/scripts/body-2d.js.
import { PerspectiveCamera, Vector3 } from 'three';

// Khung hình w × h, ảnh vẽ cắt ra từ (x, y) cao H, ảnh lưu chỉ giữ cột X0 … X0 + RONG. Mỗi dáng sáu ảnh quanh người: goc là người xoay bao nhiêu ở từng ảnh, duoi là đuôi tên file
export const KHUNG = {
  w: 1164, h: 1745, x: 70, y: [53, 21, 28, 28, 33, 33], H: 1536, X0: 190, RONG: 624, cm: { nam: 172, nu: 160 },
  goc: [0, Math.PI, -Math.PI / 2, Math.PI / 2, -Math.PI / 4, Math.PI / 4],
  duoi: ['', '-sau', '-ben', '-phai', '-cheo', '-cheophai'], // trước, sau lưng, ngang quay mặt sang trái, sang phải, chếch sang trái, sang phải
  chan: [22, 1040, 1330], // ảnh web nhìn ngang: cẳng chân dời ra trước 22 điểm ảnh, tăng dần từ gối (hàng 1040) tới giữa cẳng chân (hàng 1330). Khung gốc cẳng chân lùi sau đùi, nhìn như ưỡn gối
};
export const datMay = (c, H, ar) => { const need = (H * 1.215) / (2 * Math.tan((c.fov * Math.PI) / 360)), z = Math.max(need, (need / ar) * 0.62); c.aspect = ar; c.position.set(0, H * 0.55, z); c.lookAt(0, H * 0.462, 0); c.updateProjectionMatrix(); c.updateMatrixWorld(); return z; };
export const vungCo = (H, [y, z]) => [y - 0.06 * H, y - 0.008 * H, z]; // cổ từ độ cao nào tới độ cao nào, trục cổ ở z nào

// Chỗ của từng đỉnh trên ảnh q của dáng D = { P, N, M, co }: u = (x, y) trong ảnh 0–1, sau = độ sâu (m, nhỏ là gần), nghieng = mặt da quay về máy quay tới đâu (1 là đối diện)
export function chieu({ P, N, M }, q) {
  const H = M.cm / 100, cam = new PerspectiveCamera(20, 1, 0.5, 30), n = P.length / 3, u = new Float32Array(n * 2), sau = new Float32Array(n), nghieng = new Float32Array(n), v = new Vector3(), m = new Vector3();
  const c = Math.cos(KHUNG.goc[q]), s = Math.sin(KHUNG.goc[q]); datMay(cam, H, KHUNG.w / KHUNG.h);
  for (let i = 0; i < n; i++) {
    const xoay = (x, y, z, e) => e.set(x * c + z * s, y, z * c - x * s);
    xoay(P[i * 3], P[i * 3 + 1], P[i * 3 + 2], v); xoay(N[i * 3], N[i * 3 + 1], N[i * 3 + 2], m); sau[i] = -v.z; nghieng[i] = m.dot(cam.position.clone().sub(v).normalize()); v.project(cam);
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
