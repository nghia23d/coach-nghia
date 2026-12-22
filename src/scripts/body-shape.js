// Dáng người 3D theo số đo: đọc gói lưới (public/assets/3d/nguoi-*.bin.gz), tính trọng số từng mục tiêu dáng rồi chỉnh từng vòng cho đúng số cm.
// Thuần tính toán, không đụng three.js: tools/kiem-tra-dang.mjs chạy lại bằng Node để đo vòng trên lưới đã dựng.
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
// Vòng trên lưới ↔ tên số đo trong body-figure.js; chỉnh theo thứ tự này vì vòng sau ít kéo theo vòng trước
export const RINGS = [['hips', 'hip'], ['waist', 'waist'], ['bust', 'chest'], ['neck', 'neck'], ['upperarm', 'arm'], ['forearm', 'cangTay'], ['thigh', 'thigh'], ['midthigh', 'giuaDui'], ['calf', 'calf']];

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

// Danh sách đỉnh kề (để làm mượt độ dời) từ mảng mặt k cạnh, 65535 = không có
function neighbours(F, k, n) {
  const E = new Set(); for (let i = 0; i < F.length; i += k) { const m = k === 4 && F[i + 3] === 65535 ? 3 : k; for (let j = 0; j < m; j++) { const a = F[i + j], b = F[i + ((j + 1) % m)]; E.add(a < b ? a * 65536 + b : b * 65536 + a); } }
  const deg = new Uint32Array(n + 1); for (const e of E) { deg[Math.floor(e / 65536) + 1]++; deg[(e % 65536) + 1]++; } for (let i = 0; i < n; i++) deg[i + 1] += deg[i];
  const at = deg.slice(), to = new Uint16Array(deg[n]); for (const e of E) { const a = Math.floor(e / 65536), b = e % 65536; to[at[a]++] = b; to[at[b]++] = a; }
  return { deg, to };
}
function smooth(D, { deg, to }, times) { // mỗi lượt: nửa mình + nửa trung bình hàng xóm
  let A = D, B = new Float32Array(D.length);
  for (let t = 0; t < times; t++) { for (let v = 0; v < deg.length - 1; v++) { let x = 0, y = 0, z = 0; const a = deg[v], b = deg[v + 1]; for (let k = a; k < b; k++) { const o = to[k] * 3; x += A[o]; y += A[o + 1]; z += A[o + 2]; } const s = 0.5 / (b - a || 1), o = v * 3; B[o] = A[o] * 0.5 + x * s; B[o + 1] = A[o + 1] * 0.5 + y * s; B[o + 2] = A[o + 2] * 0.5 + z * s; } [A, B] = [B, A]; }
  return A;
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

// Trọng số các dáng gốc: độ cơ theo khối nạc (FFMI), độ mỡ theo khối mỡ (FMI), cộng nét cơ theo % mỡ
export function weights(M) {
  const nu = M.nu, W = {}, three = (v) => (v < 0.5 ? { min: 1 - v / 0.5, average: v / 0.5, max: 0 } : { min: 0, average: 1 - (v - 0.5) / 0.5, max: (v - 0.5) / 0.5 });
  const ff = Math.min(nu ? 19.5 : 25.5, M.FFMI - 0.8 * Math.max(0, M.FMI - (nu ? 6 : 4))); // người nhiều mỡ có khối nạc lớn (nước, nội tạng) chứ không phải cơ
  const mu = three(nu ? clamp((ff - 12.5) / 6.5, 0, 1) : clamp((ff - 15) / 8, 0, 1)), we = three(nu ? clamp((M.FMI - 3.5) / 10.5, 0, 1) : clamp((M.FMI - 2) / 9, 0, 1));
  for (const m in mu) for (const w in we) W[`${m}muscle-${w}weight`] = mu[m] * we[w];
  if (!nu) W['stomach-pregnant-incr'] = clamp((M.FMI - 7) / 10, 0, 0.6); // nam nhiều mỡ: bụng nhô ra trước
  const mw = clamp((ff - (nu ? 14.5 : 17.2)) / 3.4, 0, 1) * (nu ? 0.45 : 1) + (nu ? 0 : clamp((ff - 21) / 4, 0, 0.8));
  W['torso-muscle-pectoral-incr'] = mw * (nu ? 0.4 : 1); W['torso-muscle-dorsi-incr'] = mw * 0.45; W['torso-vshape-incr'] = mw * 0.6;
  for (const c of 'lr') for (const k of ['upperarm-shoulder-muscle', 'upperarm-muscle', 'upperleg-muscle']) W[`${c}-${k}-incr`] = mw;
  const fo = M.FMI - (nu ? 8 : 5.5); W['neck-double-incr'] = clamp(fo / 7, 0, 1); W['head-fat-incr'] = clamp(fo / 9, 0, 0.9);
  for (const c of 'lr') W[`${c}-cheek-volume-incr`] = clamp(fo / 9, 0, 0.8);
  if (nu) W['buttocks-volume-incr'] = clamp((M.FMI - 7) / 10, 0, 0.6);
  const co = clamp((M.FFMI - (nu ? 13 : 16)) / 5 + 0.4, 0.4, 1); // ít cơ thì gầy tới đâu cũng không nổi múi
  W.net = clamp(nu ? (24 - M.bf) / 12 : (17 - M.bf) / 11, -0.85, 0.8) * (M.bf < (nu ? 24 : 17) ? co : 1); W.mui = clamp((nu ? 22 - M.bf : 17 - M.bf) / 7, 0, 1) * co * (nu ? 0.45 : 1);
  return W;
}

export function body(pack) {
  const { meta, get, has } = pack, base = get('da.v'), n = base.length / 3, pick = get('da.chon'), nm = meta.nm, T = {};
  for (const k of meta.muc) if (has('m.' + k)) T[k] = { i: has('i.' + k) ? get('i.' + k) : null, d: get('m.' + k) };
  const bind = { n: get('da.n'), b: get('da.b') }, ring0 = get('v.p'), ringD = get('v.d'), K = meta.muc.length, col = Object.fromEntries(meta.muc.map((k, i) => [k, i]));
  const adj = neighbours(get('da.q'), 4, n), s8 = (a) => Int8Array.from(a), net = s8(get('da.net')), mui = s8(get('da.mui')), F = get('da.f');
  // Đồ, tóc, giày, mắt: mỗi mảnh theo dáng một kiểu: 'da' bám da, 'dau' theo đầu, 'chanL/R' theo bàn chân
  const parts = {}; for (const k of ['toc', 'vai', 'giay', 'mat']) { const v = get(k + '.v'), f = get(k + '.f'), p = (parts[k] = { v, f, list: meta[k], n: has(k + '.n') ? get(k + '.n') : null, b: has(k + '.b') ? get(k + '.b') : null }); let o = 0, q = 0; for (const m of p.list) { m.o = o; o += m.n; if (m.kieu === 'da') { m.q = q; q += m.n; } }
    for (const m of p.list) if (m.muot) { const g = []; for (let i = 0; i < f.length; i += 3) if (f[i] >= m.o && f[i] < m.o + m.n) g.push(f[i] - m.o, f[i + 1] - m.o, f[i + 2] - m.o); m.adj = neighbours(g, 3, m.n); } }
  const N0 = normals(gather(base, pick), F), groups = { dau: get('nhom.dau'), chanL: get('nhom.chanL'), chanR: get('nhom.chanR') };

  // Độ dời ở lưới thưa cho bộ trọng số W, rồi nội suy lên đỉnh cần
  const coarse = (W) => { const D = new Float32Array(nm * 3); for (const k in T) { const w = W[k]; if (!w) continue; const { i, d } = T[k]; if (i) for (let j = 0; j < i.length; j++) { const o = i[j] * 3; D[o] += w * d[j * 3]; D[o + 1] += w * d[j * 3 + 1]; D[o + 2] += w * d[j * 3 + 2]; } else for (let j = 0; j < d.length; j++) D[j] += w * d[j]; } return D; };
  const lift = (D, r, b, from, cnt) => { const o = new Float32Array(cnt * 3); for (let v = 0; v < cnt; v++) { const j = (from + v) * 3, e = (from + v) * 2, w0 = b[e] / 255, w1 = b[e + 1] / 255, w2 = 1 - w0 - w1, a = r[j] * 3, c = r[j + 1] * 3, f = r[j + 2] * 3; for (let k = 0; k < 3; k++) o[v * 3 + k] = w0 * D[a + k] + w1 * D[c + k] + w2 * D[f + k]; } return o; };

  // Giải số đo trên riêng các điểm vòng: nhanh, và là phép đo trên đúng lưới sẽ dựng (dáng tuyến tính theo trọng số)
  function solve(M) {
    const W = weights(M), P = ring0.slice(), addTo = (Q, k, w) => { const c = col[k]; if (c === undefined || !w) return; for (let r = 0; r < Q.length / 3; r++) for (let a = 0; a < 3; a++) Q[r * 3 + a] += w * ringD[(r * K + c) * 3 + a]; };
    for (const k in meta.w0) W[k] = (W[k] || 0) - meta.w0[k];
    for (const k in W) addTo(P, k, W[k]);
    const top = meta.vong.cao[0], scale = () => M.cm / ((P[top * 3 + 1] - P[top * 3 + 4]) * 100);
    for (let pass = 0; pass < 8; pass++) { const f = scale(); let off = 0; for (const [k, m] of [['shoulder', 'vai'], ...RINGS]) { // vai trước: kéo theo ngực và tay
      const [a, len] = meta.vong[k], vai = k === 'shoulder', want = vai ? 2 * (M.vai / f / 100 - meta.lech) : M[m] / f / 100, c0 = tape(P, a, len), e = want - c0; off = Math.max(off, Math.abs(e)); if (Math.abs(e) * f * 100 < 0.05) continue;
      const name = `measure-${k}-${vai ? 'dist' : 'circ'}-${e > 0 ? 'incr' : 'decr'}`, Q = P.slice(a * 3, (a + len) * 3), c = col[name]; for (let r = 0; r < len; r++) for (let x = 0; x < 3; x++) Q[r * 3 + x] += ringD[((a + r) * K + c) * 3 + x];
      const c1 = tape(Q); if (Math.abs(c1 - c0) < 1e-4) continue; const w = clamp(e / (c1 - c0), 0, 1.5); W[name] = (W[name] || 0) + w; addTo(P, name, w);
    } if (off < 0.0005) break; }
    const f = scale(), y0 = P[top * 3 + 4], rings = {}; for (const [k, m] of RINGS) { const [a, len] = meta.vong[k], q = P.slice(a * 3, (a + len) * 3); for (let i = 0; i < q.length; i += 3) { q[i] *= f; q[i + 1] = (q[i + 1] - y0) * f; q[i + 2] *= f; } rings[m] = { pts: q, cm: tape(q) * 100 }; }
    return { W, f, y0, rings };
  }

  // Phép biến đổi afin khớp nhất từ vị trí gốc sang vị trí mới của một nhóm đỉnh
  function affine(P, idx) {
    const A = Array.from({ length: 4 }, () => [0, 0, 0, 0, 0, 0, 0]);
    for (const v of idx) { const p = [base[v * 3], base[v * 3 + 1], base[v * 3 + 2], 1]; for (let i = 0; i < 4; i++) { for (let j = 0; j < 4; j++) A[i][j] += p[i] * p[j]; for (let j = 0; j < 3; j++) A[i][4 + j] += p[i] * P[v * 3 + j]; } }
    for (let i = 0; i < 4; i++) { let r = i; for (let k = i + 1; k < 4; k++) if (Math.abs(A[k][i]) > Math.abs(A[r][i])) r = k; [A[i], A[r]] = [A[r], A[i]]; for (let k = 0; k < 4; k++) if (k !== i) { const m = A[k][i] / A[i][i]; for (let j = i; j < 7; j++) A[k][j] -= m * A[i][j]; } }
    return A.map((r, i) => [r[4] / r[i], r[5] / r[i], r[6] / r[i]]);
  }

  // Dựng mọi lưới cho bộ số đo M (m, chân chạm y = 0). full: trả thêm lưới da kín để kiểm tra
  function shape(M, full) {
    const S = solve(M), { W, f, y0 } = S, D = coarse(W), P = smooth(lift(D, bind.n, bind.b, 0, n), adj, 3);
    for (let i = 0; i < P.length; i++) P[i] += base[i];
    const skin = gather(P, pick); for (let v = 0; v < pick.length; v++) { const e = (W.net * net[v] + W.mui * mui[v]) / 15000; for (let a = 0; a < 3; a++) skin[v * 3 + a] += N0[v * 3 + a] * e; }
    const G = {}; for (const g in groups) G[g] = affine(P, groups[g]);
    const out = { skin, S };
    for (const k in parts) { const p = parts[k], O = (out[k] = new Float32Array(p.v.length)); for (const m of p.list) {
      if (m.kieu === 'da') { let d = lift(D, p.n, p.b, m.q, m.n); if (m.muot) d = smooth(d, m.adj, m.muot); for (let i = 0; i < m.n * 3; i++) O[m.o * 3 + i] = p.v[m.o * 3 + i] + d[i]; }
      else { const A = G[m.kieu], foot = m.kieu !== 'dau'; for (let v = m.o; v < m.o + m.n; v++) { const x = p.v[v * 3], y = p.v[v * 3 + 1], z = p.v[v * 3 + 2]; for (let a = 0; a < 3; a++) O[v * 3 + a] = foot && a === 1 ? y + y0 : A[0][a] * x + A[1][a] * y + A[2][a] * z + A[3][a]; } } // giày: đế luôn phẳng trên sàn
    } }
    for (const Q of [skin, out.toc, out.vai, out.giay, out.mat, ...(full ? [P] : [])]) for (let i = 0; i < Q.length; i += 3) { Q[i] *= f; Q[i + 1] = (Q[i + 1] - y0) * f; Q[i + 2] *= f; }
    if (full) out.full = P;
    return out;
  }
  return { meta, get, faces: F, parts, shape, solve };
}

export function gather(P, idx) { const o = new Float32Array(idx.length * 3); for (let i = 0; i < idx.length; i++) { const v = idx[i] * 3; o[i * 3] = P[v]; o[i * 3 + 1] = P[v + 1]; o[i * 3 + 2] = P[v + 2]; } return o; }
export function normals(P, F, N = new Float32Array(P.length)) {
  N.fill(0); for (let t = 0; t < F.length; t += 3) { const a = F[t] * 3, b = F[t + 1] * 3, c = F[t + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (const o of [a, b, c]) { N[o] += x; N[o + 1] += y; N[o + 2] += z; } }
  for (let i = 0; i < N.length; i += 3) { const l = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1; N[i] /= l; N[i + 1] /= l; N[i + 2] /= l; }
  return N;
}
