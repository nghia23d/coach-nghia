// Dáng người 3D theo số đo: đọc gói (nguoi-*.bin.gz) rồi giải bộ hệ số dáng sao cho các vòng trên người đúng số cm.
// Mỗi người = dáng gốc + tổng (hệ số × trường dáng). Các trường dáng học từ người thật (Meta MHR) nên chỗ không đo vẫn tự nhiên; dựng gói ở tools/3d/.
// Thuần tính toán, không đụng three.js: tools/kiem-tra-dang.mjs chạy lại bằng Node để đo vòng trên người đã dựng.
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const VONG = ['neck', 'chest', 'arm', 'waist', 'hip', 'thigh', 'calf']; // vòng phải đúng số; cẳng tay, bề ngang vai, dưới ngực, eo thứ hai chỉ cần gần đúng

// Gói: 4 byte độ dài + JSON + các mảng; mỗi cột lưu hiệu số với dòng trước, số 16 bit tách byte thấp rồi byte cao (nén tốt hơn)
export function unpack(buf) {
  const n = new DataView(buf.buffer, buf.byteOffset).getUint32(0, true), meta = JSON.parse(new TextDecoder().decode(buf.subarray(4, 4 + n))), o0 = 4 + n;
  const get = (name) => {
    const [o, kind, ds, rows, cols] = meta.mang[name], len = rows * cols, w = kind !== 'u8', out = ds ? new Float32Array(len) : w ? new Uint16Array(len) : new Uint8Array(len);
    for (let c = 0, k = o0 + o; c < cols; c++) { let v = 0; for (let r = 0; r < rows; r++, k++) { v = (v + (w ? buf[k] | (buf[k + len] << 8) : buf[k])) & 0xffff; out[r * cols + c] = ds ? ((v << 16) >> 16) / ds : v; } }
    return out;
  };
  return { meta, get, has: (k) => k in meta.mang };
}

// Vòng thước dây: chiếu vòng lên mặt phẳng của nó rồi lấy bao lồi (thước căng qua chỗ lõm). P: đỉnh ×3, đơn vị m → chỉ số các đỉnh thước chạm, theo thứ tự quanh vòng, và pháp tuyến mặt phẳng
export function hull(P, from = 0, n = P.length / 3) {
  let nx = 0, ny = 0, nz = 0, cx = 0, cy = 0, cz = 0;
  for (let i = 0; i < n; i++) { const a = (from + i) * 3, b = (from + ((i + 1) % n)) * 3; nx += (P[a + 1] - P[b + 1]) * (P[a + 2] + P[b + 2]); ny += (P[a + 2] - P[b + 2]) * (P[a] + P[b]); nz += (P[a] - P[b]) * (P[a + 1] + P[b + 1]); cx += P[a]; cy += P[a + 1]; cz += P[a + 2]; }
  let l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; cx /= n; cy /= n; cz /= n;
  let ux = Math.abs(nx) < 0.9 ? 1 : 0, uy = ux ? 0 : 1, uz = 0; const d = ux * nx + uy * ny; ux -= nx * d; uy -= ny * d; uz -= nz * d; l = Math.hypot(ux, uy, uz); ux /= l; uy /= l; uz /= l;
  const vx = ny * uz - nz * uy, vy = nz * ux - nx * uz, vz = nx * uy - ny * ux, Q = [];
  for (let i = 0; i < n; i++) { const a = (from + i) * 3, x = P[a] - cx, y = P[a + 1] - cy, z = P[a + 2] - cz; Q.push([x * ux + y * uy + z * uz, x * vx + y * vy + z * vz, from + i]); }
  Q.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const side = (L) => { const H = []; for (const p of L) { while (H.length > 1 && (H.at(-1)[0] - H.at(-2)[0]) * (p[1] - H.at(-2)[1]) - (H.at(-1)[1] - H.at(-2)[1]) * (p[0] - H.at(-2)[0]) <= 0) H.pop(); H.push(p); } return H; };
  return { pts: [...side(Q).slice(0, -1), ...side(Q.reverse()).slice(0, -1)], n: [nx, ny, nz], c: [cx, cy, cz] };
}
export function tape(P, from, n) { const { pts } = hull(P, from, n); return pts.reduce((s, a, i) => { const b = pts[(i + 1) % pts.length]; return s + Math.hypot(a[0] - b[0], a[1] - b[1]); }, 0); }

// Những nét không đo bằng thước. Độ rõ cơ chỉ hiện khi vừa ít mỡ vừa có cơ: khoi = khối cơ phồng thật trên hình, van = khe giữa các khối cơ rõ tới đâu (0–1), xuong = xương đòn lộ tới đâu (0–1). mat: mặt đầy thêm, bung: bụng nhô (cm). gu, gia: lưng hơi còng, nét mặt theo tuổi
export function net({ nu, bf, FFMI, FMI, age = 30 }) {
  const gay = clamp(((nu ? 32 : 25) - bf) / 7, 0, 1), ro = nu ? gay : clamp((22.5 - bf) / 5.5, 0, 1), nac = clamp((FFMI - (nu ? 14 : 18)) / (nu ? 3.2 : 4.5), 0, 1), co = clamp(((nu ? 25 : 18.5) - bf) / 9, 0, 1) * Math.max(0.2, nac), gia = clamp((age - 45) / 30, 0, 1.15);
  return { khoi: Math.max(-0.5, (nu ? 0.45 : 0.9) * co + (0.1 + (nu ? 0 : 0.3 * nac)) * gay - 0.6 * clamp((bf - (nu ? 28 : 21)) / 15, 0, 1) - 0.5 * gia), van: (0.12 + (0.05 + 0.45 * nac) * ro + 0.4 * co) * (1 - 0.4 * gia) + 0.1 * gia * gay, xuong: clamp(((nu ? 11 : 9) - FMI) / 5, 0, 1), mat: clamp((FFMI + FMI - 23.5) / 8, -0.35, 1.75) * (nu ? 0.75 : 1), bung: (nu ? 5.5 : 11) * clamp((FMI - (nu ? 8 : 5)) / 9, 0, nu ? 1.2 : 1) + 2.2 * gia, gu: 3.7 * clamp((age - 35) / 40, 0, 1.1) - 2.4, gia };
}

const HUONG = 72, U = Array.from({ length: HUONG }, (_, i) => [Math.cos((i * 2 * Math.PI) / HUONG), Math.sin((i * 2 * Math.PI) / HUONG)]);
// Giải A·x = b (A đối xứng, xác định dương) bằng Cholesky, ghi đè A và b
function cholesky(A, b, n) {
  for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) { let s = A[i * n + j]; for (let k = 0; k < j; k++) s -= A[i * n + k] * A[j * n + k]; A[i * n + j] = i === j ? Math.sqrt(s) : s / A[j * n + j]; }
  for (let i = 0; i < n; i++) { let s = b[i]; for (let k = 0; k < i; k++) s -= A[i * n + k] * b[k]; b[i] = s / A[i * n + i]; }
  for (let i = n - 1; i >= 0; i--) { let s = b[i]; for (let k = i + 1; k < n; k++) s -= A[k * n + i] * b[k]; b[i] = s / A[i * n + i]; }
  return b;
}

export function body(pack) {
  const { meta, get } = pack, K = meta.K, goc = get('v.goc'), dang = get('v.dang'), n = goc.length / 3, r0 = get('r.goc'), rB = get('r.dang');
  const cong = (P0, B, x) => { const P = new Float32Array(P0.length); for (let v = 0, o = 0; v < P.length; v += 3) { let a = P0[v], b = P0[v + 1], c = P0[v + 2]; for (let k = 0; k < K; k++, o += 3) { a += x[k] * B[o]; b += x[k] * B[o + 1]; c += x[k] * B[o + 2]; } P[v] = a; P[v + 1] = b; P[v + 2] = c; } return P; };

  // Các vòng chiếu sẵn lên mặt phẳng đo. Chu vi thước dây = trung bình bề rộng theo mọi hướng × π (công thức Cauchy) nên có đạo hàm theo từng hệ số
  const phang = {}; for (const k in meta.vong) { const [a, len, bas] = meta.vong[k]; if (!bas) continue; const P = new Float32Array(len * 2), D = new Float32Array(len * K * 2), q = (S, o, e) => S[o] * bas[e] + S[o + 1] * bas[e + 1] + S[o + 2] * bas[e + 2];
    for (let i = 0; i < len; i++) { P[i * 2] = q(r0, (a + i) * 3, 0); P[i * 2 + 1] = q(r0, (a + i) * 3, 3); for (let j = 0; j < K; j++) { const o = ((a + i) * K + j) * 3; D[(i * K + j) * 2] = q(rB, o, 0); D[(i * K + j) * 2 + 1] = q(rB, o, 3); } } phang[k] = { len, P, D }; }
  function chuVi(k, x, G) {
    const { len, P, D } = phang[k], Q = P.slice(); for (let i = 0, o = 0; i < len; i++) for (let j = 0; j < K; j++, o += 2) { Q[i * 2] += x[j] * D[o]; Q[i * 2 + 1] += x[j] * D[o + 1]; }
    let s = 0; G.fill(0); for (const [c, d] of U) { let hi = -1e9, at = 0; for (let i = 0; i < len; i++) { const h = Q[i * 2] * c + Q[i * 2 + 1] * d; if (h > hi) { hi = h; at = i; } } s += hi; for (let j = 0, o = at * K * 2; j < K; j++, o += 2) G[j] += D[o] * c + D[o + 1] * d; }
    const w = (2 * Math.PI) / HUONG; for (let j = 0; j < K; j++) G[j] *= w; return s * w;
  }
  function day(k, x, G) { // bề dày trước sau của vòng nằm ngang, như đo bằng thước kẹp
    const { len, P, D } = phang[k]; let lo = 1e9, hi = -1e9, a = 0, b = 0; for (let i = 0; i < len; i++) { let v = P[i * 2 + 1]; for (let j = 0, o = i * K * 2 + 1; j < K; j++, o += 2) v += x[j] * D[o]; if (v > hi) { hi = v; a = i; } if (v < lo) { lo = v; b = i; } }
    for (let j = 0; j < K; j++) G[j] = D[(a * K + j) * 2 + 1] - D[(b * K + j) * 2 + 1]; return hi - lo;
  }
  const [caoA] = meta.vong.cao, [vaiA, vaiN] = meta.vong.vai;
  function thang(k, x, G) { // chiều cao: đỉnh đầu tới gót; bề ngang vai: hai lần chỗ rộng nhất
    if (k === 'cao') { const a = caoA * 3, B = caoA * K * 3 + 1; let s = r0[a + 1] - r0[a + 4]; for (let j = 0; j < K; j++) { G[j] = rB[B + j * 3] - rB[B + (K + j) * 3]; s += x[j] * G[j]; } return s; }
    let hi = -1e9, at = 0; for (let i = vaiA; i < vaiA + vaiN; i++) { let v = r0[i * 3]; for (let j = 0; j < K; j++) v += x[j] * rB[(i * K + j) * 3]; if (v > hi) { hi = v; at = i; } } for (let j = 0; j < K; j++) G[j] = 2 * rB[(at * K + j) * 3]; return 2 * hi;
  }

  // Bình phương nhỏ nhất: đúng số đo, và gần người trung bình nhất ở những chỗ không đo
  function solve(M, game) {
    const e = net(M), mu = new Float64Array(K), T = { cao: M.cm, vai: M.vai, forearm: M.cangTay }, g = new Float64Array(K), G = new Float64Array(K), A = new Float64Array(K * K);
    meta.xs.forEach((v, i) => { mu[24 + i] = (v * (M.cm - meta.H)) / 10; }); mu[meta.net] = e.khoi; mu[meta.beo] = e.mat * (game && e.mat > 0 ? 0.6 + 1.1 * em(M.bf - (M.nu ? 8 : 0), 20, 33) : 1); for (const k of ['bung', 'gu', 'gia']) mu[meta[k]] = e[k]; mu[meta.gu] -= 0.5 * Math.max(0, e.gu + 1); /* người lớn tuổi: đứng thẳng lưng hơn thống kê */
    for (const k of VONG) T[k] = M[k]; if (M.nu) { T.eothat = M.waist; delete T.waist; } else T.waist *= 1 - 4.2e-5 * e.bung ** 2; // eo nữ đo ở chỗ nhỏ nhất, eo nam đo ngang rốn. Bụng xệ kéo phía trước vòng eo xuống: vòng nằm nghiêng nên dài hơn hình chiếu ngang một chút
    for (const k in meta.hs) { const h = meta.hs[k]; T[k] = Math.exp(h[0] + h[1] * Math.log(M.chest) + h[2] * Math.log(M.waist) + h[3] * Math.log(M.hip)); }
    const S = {}; for (const k in meta.sau) { const [m, a, b, c, d, e2 = 0] = meta.sau[k], L = Math.log(T[k] / m); S[k] = Math.exp(a + b * L + c * L * L + d * Math.log(M.cm / 170) + e2 * Math.log(M.waist / (M.nu ? 82 : 90))) * (k === 'waist' ? 1 + 0.026 * e.bung : 1); } // bề dày ngực, bụng, mông thường gặp ở vòng đó (ANSUR II), người béo bụng nhô thêm
    let x = mu.slice(), tot = x, it = Infinity;
    for (let lan = 0; lan < 20; lan++) {
      let lech = 0; A.fill(0); for (let i = 0; i < K; i++) { const p = 1 / meta.ps[i] ** 2; A[i * K + i] = p; g[i] = mu[i] * p; lech += p * (x[i] - mu[i]) ** 2; }
      for (const [k, dich, do_, sai] of [...Object.keys(T).map((k) => [k, T[k], phang[k] ? chuVi : thang, meta.sai[k]]), ...Object.keys(S).map((k) => [k, S[k], day, k === 'chest' ? 0.2 : 0.5])]) { const v = do_(k, x, G), w = 1 / sai ** 2; let r = dich - v; lech += w * r * r; for (let i = 0; i < K; i++) r += G[i] * x[i]; for (let i = 0; i < K; i++) { const a = w * G[i]; g[i] += a * r; for (let j = 0; j <= i; j++) A[i * K + j] += a * G[j]; } }
      if (lech > it) { x = x.map((v, i) => (v + tot[i]) / 2); continue; } // số đo chỏi nhau (đùi to hơn mông…): bước quá đà thì lùi nửa bước
      it = lech; tot = x; x = cholesky(A, g.slice(), K); let d = 0; for (let i = 0; i < K; i++) d = Math.max(d, Math.abs(x[i] - tot[i])); if (d < 2e-3) break;
    }
    return { x: tot, van: e.van, xuong: e.xuong, gia: e.gia };
  }

  const noi = get('d.han'), F0 = get('f'), nv = noi.length, tam = chia();
  // Chia đôi các cạnh dài của da và vải để viền người mượt: chỉ tính một lần, trên dáng gốc
  function chia() {
    const m = new Map(), key = (a, b) => (a < b ? a * 65536 + b : b * 65536 + a), dem = new Map(), het = meta.nhom[1][0] + meta.nhom[1][1]; for (let i = 0; i < het; i += 3) for (let j = 0; j < 3; j++) { const k = key(noi[F0[i + j]], noi[F0[i + ((j + 1) % 3)]]); dem.set(k, (dem.get(k) || 0) + 1); }
    const doi = [], g = (a, b) => { const k = key(a, b); let r = m.get(k); if (r === undefined) { const p = noi[a] * 3, q = noi[b] * 3, d = Math.hypot(goc[p] - goc[q], goc[p + 1] - goc[q + 1], goc[p + 2] - goc[q + 2]); r = -1; if (d > 1.3 && dem.get(key(noi[a], noi[b])) > 1) { r = nv + doi.length / 2; doi.push(a, b); } m.set(k, r); } return r; };
    const F = [], nhom = []; for (const [a, len] of meta.nhom) { const s = F.length; for (let i = a; i < a + len; i += 3) { let [x, y, z] = [F0[i], F0[i + 1], F0[i + 2]]; if (i >= het) { F.push(x, y, z); continue; } let p = g(x, y), q = g(y, z), r = g(z, x); const k = (p >= 0) + (q >= 0) + (r >= 0);
      if (!k) { F.push(x, y, z); continue; } if (k === 3) { F.push(x, p, r, p, y, q, r, q, z, p, q, r); continue; }
      while (!(p >= 0 && (k === 1 || q >= 0))) [x, y, z, p, q, r] = [y, z, x, q, r, p];
      if (k === 1) F.push(x, p, z, p, y, z); else F.push(p, y, q, x, p, q, x, q, z); } nhom.push([s, F.length - s]); }
    return { doi: Uint16Array.from(doi), F: Uint16Array.from(F), nhom, n: nv + doi.length / 2 };
  }
  // Trải một thuộc tính (cỡ s) của đỉnh gốc sang mọi đỉnh sau khi chia
  const trai = (a, s) => { const { doi, n: N } = tam, o = new a.constructor(N * s); o.set(a); for (let i = 0; i < doi.length; i += 2) for (let c = 0; c < s; c++) o[(nv + i / 2) * s + c] = (a[doi[i] * s + c] + a[doi[i + 1] * s + c]) / 2; return o; };

  // Khép chân cho tới khi hai đùi ép vào nhau (lún mỗi bên 1 cm, sát đũng 4 cm, khuất bên trong) hoặc hai bàn chân cách nhau 10 cm: đẩy ngang từng lát cắt nên vòng đùi, vòng bắp chân giữ nguyên. da: độ dời theo chiều cao, bắt đầu êm từ đũng quần; sát đũng tính như đã dời 25 cm, không thì kéo cân nặng tới lúc hai đùi chạm nhau là bàn chân nhảy
  const da = (h) => (h > 0.5 ? 0 : h > 0.38 ? (0.5 - h) ** 2 / 0.24 : 0.44 - h) * meta.H, cao = (P, i) => P[i * 3 + 1] / meta.H;
  const chanGiua = [0.09, 0.27, 0.39].map((h0) => Array.from({ length: n }, (_, i) => i).filter((i) => Math.abs(cao(goc, i) - h0) < 0.015 && goc[i * 3] > 0 && goc[i * 3] < 19));
  function khepChan(V, R, ban = 5, ho = 0) { // ban: mép trong bàn chân cách đường giữa mấy cm; ho: hai đùi phải cách đường giữa ít nhất mấy cm (đùi quá to thì đứng rộng chân ra), 0 là cứ để đùi chạm nhau
    let k = 0.075; for (let i = 0; i < n; i++) { const h = cao(goc, i); if (h < 0.43 && h > 0.03 && !canh[i] && goc[i * 3] > 0) k = Math.min(k, (V[i * 3] - (h < 0.1 ? ban : -1 - 30 * clamp(h - 0.3, 0, 0.1))) / Math.max(da(h), 25)); } k = Math.max(k, 0);
    const dich = (f) => { for (const [P, G] of [[V, goc], [R, r0]]) for (let i = 0; i < P.length / 3; i++) { const h = cao(G, i), x = G[i * 3]; if (h < 0.5 && (P === R || canh[i] < 0.1)) P[i * 3] -= Math.sign(x) * Math.min(1, Math.abs(x) / 1.5) * f(h); } }; dich((h) => k * da(h));
    if (ho) { let g = 99; for (let i = 0; i < n; i++) { const h = cao(goc, i); if (h > 0.38 && h < 0.43 && canh[i] < 0.1 && goc[i * 3] > 0) g = Math.min(g, V[i * 3]); } const lun = clamp(ho - g, 0, 4); if (lun) for (const [P, G] of [[V, goc], [R, r0]]) for (let i = 0; i < P.length / 3; i++) { const h = cao(G, i), x = G[i * 3]; if (h < 0.56 && (P === R || canh[i] < 0.1)) P[i * 3] += Math.sign(x) * Math.min(1, Math.abs(x) / (0.01 + 1.5 * em(h, 0.43, 0.47))) * lun * (1 - em(h, 0.42, 0.55)) * (1.4 - 0.4 * em(h, 0.1, 0.38)); } }
    // Người béo: gối bị đẩy ra ngoài thành chân chữ O, trong khi đùi béo thật thì gối chụm vào. Đo gối lệch khỏi đường thẳng cổ chân – đùi rồi dời từng lát về
    const [co, goi, dui] = chanGiua.map((L) => { let a = 99, b = -99; for (const i of L) { a = Math.min(a, V[i * 3]); b = Math.max(b, V[i * 3]); } return (a + b) / 2; }), cong_ = Math.max(0, goi - (co * 0.4 + dui * 0.6) - 0.3); dich((h) => cong_ * em(h, 0.07, 0.25) * (1 - em(h, 0.29, 0.42)));
  }
  const em = (h, a, b) => { const t = clamp((h - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  // Đứng thẳng, hai bên cân nhau. Đừng thêm thế đứng dồn chân, nghiêng vai: nhìn thẳng thấy vẹo, người xem chê "méo". Cổ chân của lưới gốc thắt quá nhỏ: phóng đều từng lát quanh giữa ống chân, chỗ không đo nên số đo giữ nguyên
  function coChan(P, day) {
    for (const d of [1, -1]) {
      const L = [...Array(24)].map(() => [99, -99, 99, -99]), lat = (h) => Math.min(23, Math.max(0, Math.floor(h * 100))); for (let i = 0; i < n; i++) if (goc[i * 3] * d > 0 && cao(goc, i) < 0.24 && !canh[i]) { const l = L[lat(cao(goc, i))]; for (const [c, o] of [[0, 0], [2, 2]]) { l[o] = Math.min(l[o], P[i * 3 + c]); l[o + 1] = Math.max(l[o + 1], P[i * 3 + c]); } }
      for (let i = 0; i < n; i++) { const h = cao(goc, i); if (goc[i * 3] * d <= 0 || h > 0.215 || canh[i]) continue; const f = h * 100 - 0.5, a = lat(f / 100), b = lat(f / 100 + 0.01), t = clamp(f - a, 0, 1), g = [0, 2].map((o) => { const m = (l) => (l[o] + l[o + 1]) / 2; return m(L[a]) + (m(L[b]) - m(L[a])) * t; }), k = day * em(h, 0.03, 0.055) * (1 - em(h, 0.1, 0.21)); P[i * 3] += (P[i * 3] - g[0]) * k; P[i * 3 + 2] += (P[i * 3 + 2] - g[1]) * k * 0.4; }
    }
  }
  // Cân hai bên: hai nửa lưới gốc lệch nhau tới 6 mm, đứng thẳng nhìn vào thấy bên cao bên thấp. Soi gương từng đỉnh da, vải qua bên kia, tìm chỗ gần nhất cùng loại (tay với tay, sườn với sườn) rồi lấy trung bình hai bên
  let guong; function canDoi(V) {
    if (!guong) { guong = []; for (const [tu, len] of meta.nhom.slice(0, 2)) {
      const o = new Map(), O = 4, k = (x, y, z) => (Math.floor(x / O) + 99) * 1e6 + (Math.floor(y / O) + 99) * 1e3 + Math.floor(z / O) + 99, co = new Set(), T = []; for (let i = tu; i < tu + len; i += 3) { const t = [0, 1, 2].map((j) => noi[F0[i + j]]); t.forEach((v) => co.add(v)); T.push(t);
        const [lo, hi] = [Math.min, Math.max].map((f) => [0, 1, 2].map((c) => f(...t.map((v) => goc[v * 3 + c])))); for (let x = Math.floor(lo[0] / O); x <= hi[0] / O; x++) for (let y = Math.floor(lo[1] / O); y <= hi[1] / O; y++) for (let z = Math.floor(lo[2] / O); z <= hi[2] / O; z++) { const q = k(x * O, y * O, z * O); (o.get(q) || o.set(q, []).get(q)).push(t); } }
      for (const i of co) { const p = [-goc[i * 3], goc[i * 3 + 1], goc[i * 3 + 2]]; let gan = 1e9, giu; for (const dx of [-O, 0, O]) for (const dy of [-O, 0, O]) for (const dz of [-O, 0, O]) for (const t of o.get(k(p[0] + dx, p[1] + dy, p[2] + dz)) || []) { const w = ganNhat(p, t), d = [0, 1, 2].reduce((s, c) => s + (p[c] - t.reduce((e, v, j) => e + w[j] * goc[v * 3 + c], 0)) ** 2, 40 * (canh[i] - t.reduce((e, v, j) => e + w[j] * canh[v], 0)) ** 2); if (d < gan) { gan = d; giu = [i, ...t, ...w]; } } if (giu) guong.push(giu); }
    } }
    for (let lan = 0; lan < 2; lan++) { const S = V.slice(); for (const [i, a, b, c, u, v, w] of guong) for (let k = 0; k < 3; k++) { const m = u * S[a * 3 + k] + v * S[b * 3 + k] + w * S[c * 3 + k]; V[i * 3 + k] = (S[i * 3 + k] + (k ? m : -m)) / 2; } }
  }
  function ganNhat(p, t) { // trọng số của điểm gần p nhất trên tam giác t
    const [A, B, C] = t.map((v) => goc.subarray(v * 3, v * 3 + 3)), tru = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], nhan = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], ab = tru(B, A), ac = tru(C, A), ap = tru(p, A), d1 = nhan(ab, ap), d2 = nhan(ac, ap); if (d1 <= 0 && d2 <= 0) return [1, 0, 0];
    const bp = tru(p, B), d3 = nhan(ab, bp), d4 = nhan(ac, bp); if (d3 >= 0 && d4 <= d3) return [0, 1, 0]; const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) { const v = d1 / (d1 - d3); return [1 - v, v, 0]; }
    const cp = tru(p, C), d5 = nhan(ab, cp), d6 = nhan(ac, cp); if (d6 >= 0 && d5 <= d6) return [0, 0, 1]; const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) { const w = d2 / (d2 - d6); return [1 - w, 0, w]; }
    const va = d3 * d6 - d5 * d4; if (va <= 0 && d4 >= d3 && d5 >= d6) { const w = (d4 - d3) / (d4 - d3 + d5 - d6); return [0, 1 - w, w]; } const s = va + vb + vc; return [va / s, vb / s, vc / s];
  }
  // Tỉ lệ kiểu nhân vật game: vai ngang hơn (lưới gốc xuôi 27 độ như khoác áo choàng), chân dài ra 4 %, tổng chiều cao giữ nguyên. Chỉ dời theo chiều cao nên bề ngang, bề dày chỗ nào giữ nguyên chỗ đó. Chỉ dùng khi dựng hình (dung), lúc kiểm số đo thì không
  function tiLe(V, R, vai) {
    for (const [P, G] of [[V, goc], [R, r0]]) for (let i = 0; i < P.length / 3; i++) P[i * 3 + 1] += vai * em(cao(G, i), 0.66, 0.79) * em(Math.abs(G[i * 3]), 5, 17); // mỏm vai nâng lên vai cm, hết dần ở cổ và ở khuỷu tay
    const a = caoA * 3, day_ = R[a + 4], H = R[a + 1] - day_, N = 400, y = new Float64Array(N * 1.4 + 1); for (let i = 0; i < y.length - 1; i++) y[i + 1] = y[i] + (1 + 0.04 * (1 - em((i + 0.5) / N, 0.44, 0.52))) / N;
    for (const P of [V, R]) for (let i = 1; i < P.length; i += 3) { const f = clamp((P[i] - day_) / H, 0, 1.39) * N, j = Math.floor(f); P[i] = day_ + ((y[j] + (y[j + 1] - y[j]) * (f - j)) / y[N]) * H; }
  }
  // Ngón tay cong vào lòng bàn tay như lúc thả lỏng, ngón út cong nhiều hơn ngón trỏ, ngón cái ép về phía ngón trỏ. Lưới gốc duỗi thẳng năm ngón nên nhìn như bàn tay ma-nơ-canh
  const NGON = { khop: 0.452, cong: 0.08, cai: 0.2 }; let ngon;
  function congNgon(V) {
    const y0 = NGON.khop * meta.H;
    if (!ngon) { // các mảng lưới rời nhau phía dưới khớp ngón: mảng gần đùi nhất là ngón cái
      const cha = new Map(), tim = (i) => { while (cha.get(i) !== i) i = cha.get(i); return i; }, trong = (i) => canh[i] > 0.9 && goc[i * 3 + 1] < y0; for (let i = 0; i < F0.length; i += 3) { const t = [0, 1, 2].map((j) => noi[F0[i + j]]); if (!t.every(trong)) continue; for (const v of t) if (!cha.has(v)) cha.set(v, v); for (const v of t) cha.set(tim(v), tim(t[0])); }
      const M = new Map(); for (const i of cha.keys()) { const r = tim(i); (M.get(r) || M.set(r, []).get(r)).push(i); } ngon = [1, -1].map((d) => { const L = [...M.values()].filter((l) => goc[l[0] * 3] * d > 0 && l.length > 8), tb = (l) => l.reduce((s, i) => s + goc[i * 3] * d, 0) / l.length, cai = L.reduce((a, l) => (tb(l) < tb(a) ? l : a)); return { d, cai: new Set(cai), day: Math.min(...L.flat().map((i) => goc[i * 3 + 1])), z: [Math.min(...L.flat().map((i) => goc[i * 3 + 2])), Math.max(...L.filter((l) => l !== cai).flat().map((i) => goc[i * 3 + 2]))] }; });
    }
    for (const { d, cai, day, z: [z0, z1] } of ngon) {
      const L = [...canh.keys()].filter((i) => canh[i] > 0.5 && goc[i * 3] * d > 0 && goc[i * 3 + 1] < y0 + 6), K = L.filter((i) => Math.abs(goc[i * 3 + 1] - y0) < 1.2 && !cai.has(i) && goc[i * 3 + 2] < z1), x0 = K.reduce((s, i) => s + V[i * 3], 0) / K.length, yk = K.reduce((s, i) => s + V[i * 3 + 1], 0) / K.length, dai = y0 - day;
      const C = L.filter((i) => cai.has(i)).reduce((a, i) => (goc[i * 3 + 1] > goc[a * 3 + 1] ? i : a), [...cai][0]), gc = [V[C * 3] + d * 1.2, V[C * 3 + 1] + 3.5];
      for (const i of L) {
        const o = i * 3, wc = cai.has(i) ? 1 : em((goc[o] * -d + Math.abs(goc[C * 3])) / 2, -0.6, 0.4) * em(y0 + 6 - goc[o + 1], 0, 5) * (goc[o + 1] >= y0 ? 1 : 0);
        if (wc) { const a = d * NGON.cai * wc, x = V[o] - gc[0], y = V[o + 1] - gc[1]; V[o] = gc[0] + x * Math.cos(a) - y * Math.sin(a); V[o + 1] = gc[1] + x * Math.sin(a) + y * Math.cos(a); }
        if (cai.has(i) || goc[o + 1] >= y0) continue;
        const s = yk - V[o + 1], c = (V[o] - x0) * d, t = NGON.cong * (1.18 - 0.36 * clamp((goc[o + 2] - z0) / (z1 - z0), 0, 1)); let X = 0, Y = 0, a = 0; const N = 12, b = s / N; for (let j = 0; j < N; j++) { a = t * em(((j + 0.5) * b) / dai, -0.12, 0.95); X += Math.sin(a) * b; Y += Math.cos(a) * b; } a = t * em(s / dai, -0.12, 0.95);
        V[o] = x0 - d * X + d * c * Math.cos(a); V[o + 1] = yk - Y - c * Math.sin(a);
      }
    }
  }
  // Nhìn ngang: thắt lưng của lưới gốc lõm tới 8 cm, ngực người có cơ thì nhọn ở mép dưới. Đẩy thắt lưng ra sau cho còn lõm VONGLUNG cm (vòng eo dày lên, hẹp lại, chu vi giữ nguyên), đắp phần ngực trên cho tròn. Chỉ dùng khi dựng hình
  const VONGLUNG = [4.8, 6.2];
  function lungNguc(V, R, nu, van) {
    const lat = (lo, hi) => { let s = 0, m = 0; const L = []; for (let i = 0; i < n; i++) { const h = cao(goc, i), x = Math.abs(goc[i * 3]); if (h > lo && h < hi && canh[i] < 0.1 && x > 4 && x < 11 && goc[i * 3 + 2] < -4) L.push(V[i * 3 + 2]); } L.sort((a, b) => a - b); for (const z of L.slice(0, Math.max(3, L.length >> 2))) { s += z; m++; } return s / m; };
    const E = Math.max(0, lat(0.62, 0.65) - (lat(0.74, 0.78) + lat(0.49, 0.53)) / 2 - VONGLUNG[+nu]), [a, len] = meta.vong[nu ? 'eothat' : 'waist'], eo = R.slice(a * 3, (a + len) * 3), c0 = tape(eo); let lo = 99, hi = -99; for (let i = 2; i < eo.length; i += 3) { lo = Math.min(lo, eo[i]); hi = Math.max(hi, eo[i]); }
    const zc = (lo + hi) / 2, kz = 1 + (0.8 * E) / (hi - lo); let k0 = 0.7, k1 = 1; for (let l = 0; l < 20; l++) { const k = (k0 + k1) / 2, Q = eo.slice(); for (let i = 0; i < Q.length; i += 3) { Q[i] *= k; Q[i + 2] = zc + (Q[i + 2] - zc) * kz; } if (tape(Q) > c0) k1 = k; else k0 = k; }
    const kx = (k0 + k1) / 2, c = nu ? 0 : 1.2 * clamp((van - 0.3) / 0.4, 0, 1), lam = (P, G, i, w) => { const h = cao(G, i), o = i * 3, t = w * em(h, 0.5, 0.6) * (1 - em(h, 0.645, 0.75)), x = Math.abs(G[o]); P[o] *= 1 + (kx - 1) * t; P[o + 2] = P[o + 2] + ((P[o + 2] - zc) * (kz - 1) - 0.6 * E) * t; if (c && G[o + 2] > 0) P[o + 2] += c * w * (1 - em(x, 8, 18)) * (em(h, 0.735, 0.8) * (1 - em(h, 0.8, 0.88)) - 0.6 * em(h, 0.7, 0.738) * (1 - em(h, 0.738, 0.78))); };
    for (let i = 0; i < n; i++) if (canh[i] < 1) lam(V, goc, i, 1 - canh[i]); for (const k of ['chest', 'under', 'eothat', 'waist', 'hip']) { const [b, l] = meta.vong[k]; for (let i = b; i < b + l; i++) lam(R, r0, i, 1); }
  }
  // Quần tập của nam: ống xoè nhẹ, dài thêm một chút cho ra quần đùi thể thao chứ không phải đồ lót. Chỉ dời vải nên thân người giữ nguyên số đo
  const QUAN = { xoe: 1.7, dai: 2.5 }, vaiQuan = new Set(); { const [a, l] = meta.nhom[1]; for (let i = a; i < a + l; i++) { const v = noi[F0[i]]; if (cao(goc, v) < 0.6) vaiQuan.add(v); } }
  function quanRong(V, R, xoe = QUAN.xoe) {
    for (const d of [1, -1]) {
      const I = [...vaiQuan].filter((i) => goc[i * 3] * d > 0), Q = (i) => Math.floor(goc[i * 3 + 1] / 3), L = {}; for (const i of I) { const l = (L[Q(i)] ||= [99, -99, 99, -99]); for (const [c, o] of [[0, 0], [2, 2]]) { l[o] = Math.min(l[o], V[i * 3 + c]); l[o + 1] = Math.max(l[o + 1], V[i * 3 + c]); } }
      const no = (P, o, h, l) => { const t = 1 - em(h, 0.392, 0.51), x = (P[o] - (l[0] + l[1]) / 2) * d / ((l[1] - l[0]) / 2), z = (P[o + 2] - (l[2] + l[3]) / 2) / ((l[3] - l[2]) / 2), r = Math.hypot(x, z) || 1; P[o] += d * (x / r) * xoe * t * (x > 0 ? 1 : 0.35 * (1 - em(h, 0.42, 0.45))); P[o + 2] += (z / r) * xoe * t; P[o + 1] -= QUAN.dai * t * t; };
      for (const i of I) no(V, i * 3, cao(goc, i), L[Q(i)]);
      const [a, len] = meta.vong.thigh; if (r0[a * 3] * d > 0) { const l = [99, -99, 99, -99]; for (let i = a; i < a + len; i++) for (const [c, o] of [[0, 0], [2, 2]]) { l[o] = Math.min(l[o], R[i * 3 + c]); l[o + 1] = Math.max(l[o + 1], R[i * 3 + c]); } for (let i = a; i < a + len; i++) { const y = R[i * 3 + 1]; no(R, i * 3, cao(r0, i), l); R[i * 3 + 1] = y; } }
    }
  }
  // Tay buông thả lỏng: bắp tay lùi nhẹ ra sau, khuỷu gập, cẳng tay đưa ra trước và xoay sấp một chút nên bàn tay nằm trước đùi. Tay thẳng đơ thì nhìn như ma-nơ-canh. Chỉ dùng khi dựng hình, xoay cứng nên số đo không đổi
  const TAY = { lui: 0.09, gap: 0.24, sap: 0.22, trong: 0.03, ban: 0.17, khuyu: 0.655, co: 0.52 }; // rad; ban: bàn tay xoay ra ngoài cho ngón chỉ thẳng xuống đất, không thì tay lượn chữ S; khuyu, co: khuỷu và cổ tay ở mấy phần chiều cao
  function buongTay(V, R) {
    const yk = TAY.khuyu * meta.H, yc = TAY.co * meta.H;
    for (const { d, khop } of ben) {
      const L = [...canh.keys()].filter((i) => canh[i] > 0.5 && goc[i * 3] * d > 0), tam3 = (I) => [0, 1, 2].map((c) => { let a = 1e9, b = -1e9; for (const i of I) { a = Math.min(a, V[i * 3 + c]); b = Math.max(b, V[i * 3 + c]); } return (a + b) / 2; });
      const K = tam3(L.filter((i) => Math.abs(goc[i * 3 + 1] - yk) < 3)), C = tam3(L.filter((i) => Math.abs(goc[i * 3 + 1] - yc) < 3)), S = tam3(khop), t = [0, 1, 2].map((c) => C[c] - K[c]), l = Math.hypot(...t), u = t.map((v) => v / l);
      const quay = (P, o, [, cy, cz], a) => { const y = P[o + 1] - cy, z = P[o + 2] - cz, c = Math.cos(a), s = Math.sin(a); P[o + 1] = cy + y * c + z * s; P[o + 2] = cz + z * c - y * s; };
      const vao = (P, o, [cx, cy], a) => { const x = P[o] - cx, y = P[o + 1] - cy, c = Math.cos(a), s = Math.sin(a); P[o] = cx + x * c - y * s; P[o + 1] = cy + x * s + y * c; };
      const van = (P, o, a) => { const v = [0, 1, 2].map((c) => P[o + c] - K[c]), c = Math.cos(a), s = Math.sin(a), k = (1 - c) * (u[0] * v[0] + u[1] * v[1] + u[2] * v[2]); for (let j = 0; j < 3; j++) { const m = (j + 1) % 3, n_ = (j + 2) % 3; P[o + j] = K[j] + v[j] * c + (u[m] * v[n_] - u[n_] * v[m]) * s + u[j] * k; } };
      const lam = (P, o, y, w) => { vao(P, o, C, d * TAY.ban * (1 - em(y, yc - 4, yc + 3))); van(P, o, d * TAY.sap * (1 - em(y, yc, yk))); const g = 1 - em(y, yk - 4, yk + 4); quay(P, o, K, TAY.gap * g); vao(P, o, K, -d * TAY.trong * g); quay(P, o, S, -TAY.lui * w); };
      for (const i of L) lam(V, i * 3, goc[i * 3 + 1], 1); for (let i = 0; i < n; i++) if (canh[i] && canh[i] <= 0.5 && goc[i * 3] * d > 0) quay(V, i * 3, S, -TAY.lui * canh[i]);
      for (const k of ['arm', 'forearm']) { const [a, len] = meta.vong[k]; if (r0[a * 3] * d > 0) for (let i = a; i < a + len; i++) if (k === 'arm') quay(R, i * 3, S, -TAY.lui); else lam(R, i * 3, yk - 5, 1); }
    }
  }
  // Khép tay: xoay mỗi cánh tay quanh khớp vai tới khi cách hông, đùi chừng 1 cm (người béo thì có khi phải dang thêm). Xoay cứng sau khi đã giải đúng vòng nên số đo không đổi.
  // Thân coi như chồng lát bầu dục, đỉnh nào thuộc lát nào chia sẵn trên dáng gốc: kéo thanh cân nặng thì góc đổi liên tục, tay không giật
  const canh = new Float32Array(n), ct = get('d.tay'); noi.forEach((w, i) => { canh[w] = ct[i] / 255; });
  const ben = [1, -1].map((d) => { const loc = (f) => [...canh.keys()].filter((i) => goc[i * 3] * d > 0 && f(canh[i], goc[i * 3 + 1])), khop = loc((w) => w > 0.35 && w < 0.65), jy = khop.reduce((s, i) => s + goc[i * 3 + 1], 0) / khop.length, lat = []; for (let y = 0.3 * meta.H; y < 0.78 * meta.H; y += 3) lat.push(loc((w, h) => w < 0.1 && h >= y && h < y + 3)); return { d, khop, lat, tay: loc((w, h) => w > 0.9 && h < jy - 16) }; });
  function khep(V, R, ho) { // ho: nhìn thẳng vào thấy bàn tay hở khỏi quần thêm mấy cm, đừng để dính vào đùi (0: chỉ dựng để đo)
    for (const { d, khop, lat, tay } of ben) {
      let jx = 0, jy = 0, g = 0.13; for (const i of khop) { jx += V[i * 3] / khop.length; jy += V[i * 3 + 1] / khop.length; }
      const T = lat.map((L) => { let y = 0, x = 0, a = 99, b = -99; for (const i of L) { const z = V[i * 3 + 2]; y += V[i * 3 + 1] / L.length; x = Math.max(x, V[i * 3] * d); a = Math.min(a, z); b = Math.max(b, z); } return [y, x, (a + b) / 2, (b - a) / 2]; });
      for (const i of tay) { const y = V[i * 3 + 1]; let j = 1; while (j < T.length - 1 && T[j][0] < y) j++; const t = clamp((y - T[j - 1][0]) / (T[j][0] - T[j - 1][0]), 0, 1), [, x, c, r] = T[j].map((v, k) => T[j - 1][k] + (v - T[j - 1][k]) * t), duoi = ho ? em(jy - y, 30, 46) : 0, u = Math.abs((V[i * 3 + 2] - c) / r) * (1 - duoi); if (u < 1) g = Math.min(g, (V[i * 3] * d - x * (1 - u ** 2.4) ** 0.42 - 1 - ho * duoi) / (jy - y)); }
      g = Math.max(g, ho ? -0.2 : -0.06); const c = Math.cos(g) - 1, q = Math.sin(g) * d, xoay = (P, o, w) => { const x = P[o] - jx, y = P[o + 1] - jy; P[o] += w * (c * x + q * y); P[o + 1] += w * (c * y - q * x); };
      for (let i = 0; i < n; i++) if (canh[i] && goc[i * 3] * d > 0) xoay(V, i * 3, canh[i]);
      for (const k of ['arm', 'forearm']) { const [a, len] = meta.vong[k]; if (r0[a * 3] * d > 0) for (let i = a; i < a + len; i++) xoay(R, i * 3, 1); }
    }
  }

  // Mép dưới ngực nhìn ngang bị nhọn: lấy độ nhô trung bình quanh đó (2 cm), chỉ dời theo chiều trước sau
  let nguc; function tronNguc(V) {
    nguc ||= [...canh.keys()].filter((i) => canh[i] < 0.02 && goc[i * 3 + 2] > 0 && Math.abs(goc[i * 3]) < 19 && Math.abs(cao(goc, i) - 0.745) < 0.075).map((i) => { const h = cao(goc, i), x = Math.abs(goc[i * 3]); return [i * 3, 0.9 * em(h, 0.7, 0.73) * (1 - em(h, 0.755, 0.79)) * em(x, 3, 8) * (1 - em(x, 13, 18))]; });
    const Z = nguc.map(([o, w]) => { if (w < 0.01) return V[o + 2]; let s = 0, m = 0; for (const [q] of nguc) { const d = (V[o] - V[q]) ** 2 + (V[o + 1] - V[q + 1]) ** 2; if (d < 40) { const g = Math.exp(-d / 8); s += g * V[q + 2]; m += g; } } return V[o + 2] + w * (s / m - V[o + 2]); }); nguc.forEach(([o], k) => { V[o + 2] = Z[k]; });
  }
  // Làm mượt một vùng lưới. W: [đỉnh, trọng số 0–1]; phong: mỗi lượt trả lại thể tích (Taubin) nên chỉ mất gợn nhỏ, vòng đo không teo
  let ke_; const ke = (i) => { if (!ke_) { ke_ = new Map(); for (const [a, l] of meta.nhom.slice(0, 2)) for (let j = a; j < a + l; j += 3) { const t = [0, 1, 2].map((c) => noi[F0[j + c]]); for (const p of t) for (const q of t) if (p !== q) (ke_.get(p) || ke_.set(p, new Set()).get(p)).add(q); } for (const [k, v] of ke_) ke_.set(k, [...v]); } return ke_.get(i) || []; };
  function muot(V, W, lan, phong) {
    for (let l = 0; l < lan; l++) for (const k of phong ? [0.55, -0.58] : [0.6]) { const S = W.map(([i, w]) => { const L = ke(i), r = [0, 0, 0]; for (const j of L) for (let c = 0; c < 3; c++) r[c] += V[j * 3 + c]; return r.map((v, c) => V[i * 3 + c] + k * w * (v / L.length - V[i * 3 + c])); }); W.forEach(([i], m) => { for (let c = 0; c < 3; c++) V[i * 3 + c] = S[m][c]; }); }
  }
  const chon = (f) => [...canh.keys()].map((i) => [i, ke(i).length ? f(cao(goc, i), Math.abs(goc[i * 3]), goc[i * 3 + 2], canh[i], i) : 0]).filter(([, w]) => w > 0.01);
  // Dạng tay ra thì chỗ da nối tay với sườn bị kéo thành gai dưới nách: là phẳng riêng mấy đỉnh đó và hai vòng quanh nó
  let nach; function minNach(V) {
    if (!nach) { const W = new Map(chon((h, x, z, c, i) => +(c > 0.02 && c < 0.985 && h > 0.69 && h < 0.785 && !vaiQuan.has(i)))); for (const w of [0.6, 0.25]) for (const i of [...W.keys()]) for (const j of ke(i)) if (!W.has(j) && Math.abs(goc[j * 3]) > 14.5) W.set(j, w); /* không lan vào ngực */ nach = [...W]; }
    muot(V, nach, 14);
  }
  // Người có cơ: lưới gốc dồn cơ xô thành một cục rồi thụt gấp vào eo. Đo bề ngang, độ nhô ra sau của thân theo từng lát rồi co mỗi lát về một đường liền từ nách xuống thắt lưng (k: 0–1). Co đều cả lát nên lưới không gãy nếp; sau đó lau gợn vụn ở lưng và tay
  let xo, gon; function lamXo(V, k) {
    if (!k) return; k = Math.min(1, 1.7 * k); const A = 0.59, B = 0.765, N = 18; xo ||= [...canh.keys()].filter((i) => canh[i] < 0.4 && !vaiQuan.has(i) && cao(goc, i) > A - 0.02 && cao(goc, i) < B + 0.02); gon ||= chon((h, x, z, c, i) => (vaiQuan.has(i) ? 0 : c > 0.5 ? em(h, 0.55, 0.6) : z < 0 ? em(h, 0.59, 0.65) * (1 - em(h, 0.79, 0.82)) : 0));
    const lat = (f) => { let L = [...Array(N + 1)].map((_, j) => xo.reduce((m, i) => (Math.abs(cao(goc, i) - A - (j * (B - A)) / N) < 0.008 ? Math.max(m, f(i * 3)) : m), 0)); for (let l = 0; l < 3; l++) L = L.map((v, j) => (L[Math.max(0, j - 1)] + 2 * v + L[Math.min(N, j + 1)]) / 4); return L.map((v, j) => { const t = j / N; return 1 + k * ((L[0] + (L[N] - L[0]) * (0.85 * t + 0.15 * em(t, 0, 1))) / v - 1); }); };
    const X = lat((o) => Math.abs(V[o])), Z = lat((o) => (Math.abs(goc[o]) > 5 ? -V[o + 2] : 0)); for (let i = 0; i < n; i++) { const h = cao(goc, i), f = ((h - A) / (B - A)) * N, w = 1 - em(canh[i], 0.1, 0.5); if (f <= 0 || f >= N || !w || vaiQuan.has(i)) continue; const j = Math.floor(f), o = i * 3, r = (L) => 1 + w * (L[j] + (L[j + 1] - L[j]) * (f - j) - 1); V[o] *= r(X); if (V[o + 2] < 0) V[o + 2] *= r(Z); }
    muot(V, gon.map(([i, w]) => [i, w * k]), 12, true);
  }
  // Quần nam rủ phẳng phía sau: mép mông, đùi sau nhìn ngang không còn nấc. Chỉ dời theo chiều trước sau, chừa cạp và gấu
  let vaiSau; function phangVai(V) { vaiSau ||= chon((h, x, z, c, i) => (vaiQuan.has(i) ? em(h, 0.4, 0.435) * (1 - em(h, 0.48, 0.53)) * em(-z, 1, 5) : 0)); for (let l = 0; l < 7; l++) { const S = vaiSau.map(([i, w]) => { const L = ke(i); return V[i * 3 + 2] + 0.6 * w * (L.reduce((m, j) => m + V[j * 3 + 2], 0) / L.length - V[i * 3 + 2]); }); vaiSau.forEach(([i], m) => { V[i * 3 + 2] = S[m]; }); } }
  // Hai đùi đã chạm nhau ở gấu quần thì phía trên không thể hở một lỗ tròn: ép mặt trong đùi vào giữa
  function khitDui(V) {
    for (const d of [1, -1]) { const I = [...canh.keys()].filter((i) => canh[i] < 0.1 && goc[i * 3] * d > 0 && cao(goc, i) > 0.26 && cao(goc, i) < 0.49), sat = (h, r) => I.reduce((m, i) => (Math.abs(cao(goc, i) - h) < r ? Math.min(m, V[i * 3] * d) : m), 99), t = 1 - em(sat(0.4, 0.012), 1.15, 1.5); if (!t) continue;
      for (let l = 0; l < 3; l++) { const L = [...Array(24)].map((_, j) => Math.max(0, sat(0.26 + j * 0.01, 0.007))); for (const i of I) { const h = cao(goc, i), f = clamp((h - 0.26) / 0.01, 0, 22.99), j = Math.floor(f), g = L[j] + (L[j + 1] - L[j]) * (f - j), x = V[i * 3] * d; V[i * 3] -= d * t * g * em(h, 0.27, 0.39) * (1 - em(x, g, g + 6)); } }
      for (const i of I) { const h = cao(goc, i), x = V[i * 3] * d; V[i * 3] -= d * t * em(h, 0.425, 0.445) * (1 - em(h, 0.482, 0.493)) * clamp(x, 0, 1.2) * (1 - em(x, 1.2, 5)); } }
  }
  // Gối chùng nhẹ (lưới gốc ưỡn gối ra sau); người trẻ kéo đầu về cho tai nằm trên vai, người lớn tuổi thì để nguyên
  function theDung(V, R, nu, gia) { for (const [P, G] of [[V, goc], [R, r0]]) for (let i = 0; i < P.length / 3; i++) { const h = cao(G, i); if (h < 0.5) { if (P === R || canh[i] < 0.1) P[i * 3 + 2] += ((nu ? 3.4 : 3.2) + 1.2 * clamp(gia, 0, 1)) * em(h, 0.05, 0.27) * (1 - em(h, 0.29, 0.47)); } else P[i * 3 + 2] -= 3 * (1 - 0.7 * clamp(gia * 1.5, 0, 1)) * em(h, 0.79, 0.89); } }
  // Vai nở thì đầu trông tí hon: phóng cả khối đầu quanh gốc cổ, k: 0,08 là to hơn 8 %
  function dauTo(V, R, k) { let y0 = 0, z0 = 0, m = 0; for (let i = 0; i < n; i++) if (Math.abs(cao(goc, i) - 0.845) < 0.008 && canh[i] < 0.1) { y0 += V[i * 3 + 1]; z0 += V[i * 3 + 2]; m++; } y0 /= m; z0 /= m; for (const [P, G] of [[V, goc], [R, r0]]) for (let i = 0; i < P.length / 3; i++) { const f = k * em(cao(G, i), 0.82, 0.875); P[i * 3] *= 1 + f; P[i * 3 + 1] += (P[i * 3 + 1] - y0) * f; P[i * 3 + 2] += (P[i * 3 + 2] - z0) * f; } }
  // Cạp quần của lưới gốc dốc từ sau xuống trước chừng 3 cm, nhìn ngang như khung chậu đổ về trước: nâng mép trước, hạ mép sau (k cm)
  function canCap(V, R, k) { for (const [P, G] of [[V, goc], [R, r0]]) for (let i = 0; i < P.length / 3; i++) { const h = cao(G, i); if (h > 0.5 && h < 0.67 && (P === R || canh[i] < 0.1)) P[i * 3 + 1] += k * clamp(P[i * 3 + 2] / 9, -1, 1) * em(h, 0.5, 0.56) * (1 - em(h, 0.605, 0.67)); } }
  // Lau gợn ở ống chân, gối
  let ong; function lauChan(V) { ong ||= chon((h, x, z, c, i) => (c > 0.1 || vaiQuan.has(i) || h > 0.385 ? 0 : em(h, 0.055, 0.09) * (1 - em(h, 0.35, 0.385)))); muot(V, ong, 6, true); }
  // Phụ nữ lớn tuổi: ngực thấp xuống và bớt nhô, mông xẹp nhẹ. Chỉ dời trong lòng vùng đó nên vòng đo gần như giữ nguyên
  function giaNu(V, k) { for (let i = 0; i < n; i++) { if (canh[i] > 0.1) continue; const h = cao(goc, i), x = Math.abs(goc[i * 3]), z = goc[i * 3 + 2]; if (z > 0) { const w = k * em(h, 0.685, 0.72) * (1 - em(h, 0.735, 0.8)) * em(z, 1, 6) * (1 - em(x, 12, 16)); V[i * 3 + 1] -= 0.6 * w; } else { const w = k * em(h, 0.44, 0.48) * (1 - em(h, 0.51, 0.56)); V[i * 3 + 2] += 1.3 * w * em(-z, 2, 9); V[i * 3 + 1] -= 0.8 * w; } } }
  // Dựng người cho bộ số đo M: đỉnh, pháp tuyến (m, chân chạm y = 0), các vòng đo. game: cân hai bên (canDoi) và tỉ lệ kiểu nhân vật game (tiLe), dùng khi dựng hình
  function shape(M, game) {
    const { x, van, xuong, gia } = solve(M, game), V = cong(goc, dang, x), R = cong(r0, rB, x); const co = clamp((van - 0.3) / 0.4, 0, 1); khepChan(V, R, game ? (M.nu ? 5.5 : 5.8 + 2.6 * co) : 5, game && !M.nu ? 1.2 : 0); coChan(V, (M.nu ? 0.08 : 0.15) + (game ? 0.12 * em(M.bf, M.nu ? 34 : 28, M.nu ? 46 : 40) : 0)); if (game) { lungNguc(V, R, +M.nu, van); theDung(V, R, M.nu, gia); if (co) dauTo(V, R, (M.nu ? 0.03 : 0.09) * co); canCap(V, R, M.nu ? 1.6 : 1.2); lauChan(V); if (M.nu) giaNu(V, clamp(gia, 0, 1)); else lamXo(V, co); congNgon(V); buongTay(V, R); if (!M.nu) { quanRong(V, R, QUAN.xoe * (1 - 0.5 * em(M.thigh, 62, 76))); phangVai(V); } } khep(V, R, game ? (M.nu ? 0.3 : 0.5 + 1.2 * co) : 0); if (game) { canDoi(V); if (M.nu) khitDui(V); else { minNach(V); tronNguc(V); } tiLe(V, R, M.nu ? 1 : M.age > 57 ? 2 : 2.8); } let y0 = 1e9; for (let i = 1; i < V.length; i += 3) y0 = Math.min(y0, V[i]); for (const Q of [V, R]) for (let i = 0; i < Q.length; i += 3) { Q[i] /= 100; Q[i + 1] = (Q[i + 1] - y0) / 100; Q[i + 2] /= 100; }
    const N = normals(V, F0, noi), { doi, n: het } = tam, P = new Float32Array(het * 3), H = new Float32Array(het * 3); for (let v = 0; v < nv; v++) for (let c = 0; c < 3; c++) { P[v * 3 + c] = V[noi[v] * 3 + c]; H[v * 3 + c] = N[noi[v] * 3 + c]; }
    // Trung điểm phồng theo pháp tuyến hai đầu (Phong tessellation) nên cung tròn không bị gãy khúc
    for (let i = 0, o = nv * 3; i < doi.length; i += 2, o += 3) { const a = doi[i] * 3, b = doi[i + 1] * 3; let s = 0, t = 0; for (let c = 0; c < 3; c++) { const h = (P[b + c] - P[a + c]) / 2; s += h * H[a + c]; t -= h * H[b + c]; } let l = 0; for (let c = 0; c < 3; c++) { P[o + c] = (P[a + c] + P[b + c]) / 2 - 0.375 * (s * H[a + c] + t * H[b + c]); H[o + c] = H[a + c] + H[b + c]; l += H[o + c] ** 2; } l = Math.sqrt(l) || 1; for (let c = 0; c < 3; c++) H[o + c] /= l; }
    const rings = {}; for (const k in meta.vong) { const [a, len, bas] = meta.vong[k]; if (bas) { const pts = R.slice(a * 3, (a + len) * 3); rings[k] = { pts, cm: tape(pts) * 100 }; } } if (M.nu) [rings.waist, rings.rong] = [rings.eothat, rings.waist];
    return { P, N: H, V, rings, x, van, xuong, gia };
  }
  // Dáng cho số đo M kèm chỗ cổ ngoái đầu [cao, trước sau]; và dáng gốc (cm), nhóm (da, vải, mắt, chân mày, tóc) của mọi đỉnh sau khi chia
  const dung = (M) => { const D = shape(M, true), c = D.rings.neck.pts; let y = 0, z = 0; for (let i = 0; i < c.length; i += 3) { y += (c[i + 1] * 3) / c.length; z += (c[i + 2] * 3) / c.length; } return { ...D, M, co: [y, z] }; };
  const nen = () => { const g0 = new Float32Array(nv * 3), nhom = new Uint8Array(tam.n); for (let v = 0; v < nv; v++) for (let c = 0; c < 3; c++) g0[v * 3 + c] = goc[noi[v] * 3 + c]; tam.nhom.forEach(([a, len], k) => { for (let i = a; i < a + len; i++) nhom[tam.F[i]] = k; }); return { goc: trai(g0, 3), nhom }; };
  return { meta, get, noi, F0, faces: tam.F, nhom: tam.nhom, trai, shape, solve, dung, nen };
}

// Pháp tuyến tính trên đỉnh đã hàn (noi) nên chỗ nối của ảnh da không lộ vệt. Trọng số của Nelson Max (chia cho bình phương hai cạnh): đúng tuyệt đối trên mặt cầu dù lưới chỗ dày chỗ thưa, lấy theo diện tích thì mép sáng tối bị gợn
export function normals(P, F, noi) {
  const N = new Float32Array(P.length);
  for (let t = 0; t < F.length; t += 3) {
    const a = noi[F[t]] * 3, b = noi[F[t + 1]] * 3, c = noi[F[t + 2]] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    const u = ux * ux + uy * uy + uz * uz + 1e-12, v = vx * vx + vy * vy + vz * vz + 1e-12, s = (ux - vx) ** 2 + (uy - vy) ** 2 + (uz - vz) ** 2 + 1e-12; for (const [o, k] of [[a, 1 / (u * v)], [b, 1 / (u * s)], [c, 1 / (v * s)]]) { N[o] += x * k; N[o + 1] += y * k; N[o + 2] += z * k; }
  }
  for (let i = 0; i < N.length; i += 3) { const l = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1; N[i] /= l; N[i + 1] /= l; N[i + 2] /= l; }
  return N;
}
