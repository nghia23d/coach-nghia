// Máy quay lúc dựng khung cho AI vẽ và phép chiếu ảnh vẽ lên lưới. Web (body-3d.js) và đồ nghề nướng da (tools/3d/ve/) dùng chung nên hai bên luôn khớp nhau.
import { PerspectiveCamera, Vector3, MathUtils } from 'three';

// Khung hình w × h, ảnh vẽ cắt ra từ (x, y) cao H, ảnh lưu chỉ giữ cột X0 … X0 + RONG. Mỗi dáng bốn ảnh: trước, sau lưng, ngang quay mặt sang trái, sang phải; goc: người xoay bao nhiêu ở từng ảnh
export const KHUNG = { w: 1164, h: 1745, x: 70, y: [53, 35, 35, 35], H: 1536, X0: 190, RONG: 624, goc: [0.35, 0.35 + Math.PI, -Math.PI / 2, Math.PI / 2], cm: { nam: 172, nu: 160 } };
export const datMay = (c, H, ar) => { const need = (H * 1.215) / (2 * Math.tan((c.fov * Math.PI) / 360)), z = Math.max(need, (need / ar) * 0.62); c.aspect = ar; c.position.set(0, H * 0.55, z); c.lookAt(0, H * 0.462, 0); c.updateProjectionMatrix(); c.updateMatrixWorld(); return z; };
export const goDau = (rot) => { const g = Math.atan2(Math.sin(rot - 0.15), Math.cos(rot - 0.15)); return -g * Math.exp(-1.2 * g * g); }; // đầu ngoái về phía người xem. 0.15: đầu đã quay sẵn chừng đó trong theDung(); người quay lưng đi thì thôi ngoái
export const vungCo = (H, [y, z]) => [y - 0.06 * H, y - 0.008 * H, z]; // cổ từ độ cao nào tới độ cao nào thì ngoái dần, quanh trục z nào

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
