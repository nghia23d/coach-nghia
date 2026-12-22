// Người 3D cho công cụ phân tích cơ thể (chỉ tải khi trình duyệt chạy được WebGL2; không được thì giữ hình 2D).
// Lưới và target từ MakeHuman (CC0), dựng bằng tools/3d/build.mjs. Dáng tính ngay trên máy:
// 1) pha dáng châu Á nam/nữ, 2) độ cơ theo khối nạc (FFMI) và độ mỡ theo khối mỡ (FMI),
// 3) chỉnh từng vòng (mông, eo, ngực, cổ, bắp tay, đùi, bắp chân) cho khớp số đo cm, 4) phóng theo chiều cao.
import { WebGLRenderer, Scene, PerspectiveCamera, BufferGeometry, BufferAttribute, Mesh, ShaderMaterial, Color, DoubleSide, TextureLoader, DataTexture, Vector3 } from 'three';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const B = (document.documentElement.dataset.base || '').replace(/\/$/, '');

// Đọc file: gzip thì tự giải (máy chủ có thể đã giải sẵn), ghép lại byte thấp/cao của từng mảng 16 bit
async function load() {
  const [meta, raw] = await Promise.all([fetch(`${B}/assets/3d/body.json`).then((r) => r.json()), fetch(`${B}/assets/3d/body.bin.gz`).then((r) => r.arrayBuffer())]);
  let buf = new Uint8Array(raw);
  if (buf[0] === 0x1f && buf[1] === 0x8b) buf = new Uint8Array(await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  const i16 = (off, len, Arr = Int16Array) => { const a = new Arr(len), h = len; for (let i = 0; i < len; i++) a[i] = buf[off + i] | (buf[off + h + i] << 8); return a; };
  const n = meta.n, q = meta.q, pos = i16(0, n * 3), idx = i16(n * 6, meta.tris * 3, Uint16Array);
  const T = {}, f32 = (a, k) => Float32Array.from(a, (v) => v / k);
  for (const t of meta.targets) T[t.name] = { i: i16(t.off, t.k, Uint16Array), d: i16(t.off + t.k * 2, t.k * 3) };
  // Lưới bám da (tóc, lông mày, lông mi): 3 đỉnh neo + trọng số + độ lệch + uv + tam giác
  const X = {};
  for (const p of meta.proxies) { let o = p.off; const nx = (len, A) => { const a = i16(o, len, A); o += len * 2; return a; };
    X[p.name] = { nv: p.nv, sc: p.sc, del: p.del, ref: nx(p.nv * 3, Uint16Array), w: f32(nx(p.nv * 3), meta.w), d: f32(nx(p.nv * 3), meta.w), uv: f32(nx(p.nv * 2, Uint16Array), 65535), idx: nx(p.tris * 3, Uint16Array) }; }
  return { n, nb: meta.nb, nm: meta.nm, q, base: f32(pos, q), idx, T, X, rings: meta.rings, uv: f32(i16(meta.uv, meta.nm * 2, Uint16Array), 65535), canon: i16(meta.canon, meta.nm, Uint16Array) };
}

export async function mount3D(box) {
  const D = await load(), { n, nb, nm, q, T, rings } = D;
  const add = (P, name, w) => { if (!w) return; const t = T[name], s = w / q; for (let k = 0; k < t.i.length; k++) { const v = t.i[k] * 3; P[v] += t.d[k * 3] * s; P[v + 1] += t.d[k * 3 + 1] * s; P[v + 2] += t.d[k * 3 + 2] * s; } };
  // Tra nhanh độ lệch của target tại 1 đỉnh (để đo vòng khi thử target mà không cộng cả lưới)
  const at = {};
  for (const name in T) if (name.startsWith('measure-')) { const m = new Int32Array(n).fill(-1); T[name].i.forEach((v, k) => (m[v] = k)); at[name] = m; }
  const ring = (P, r, name, w = 0) => {
    let L = 0;
    for (let j = 0; j < r.length; j++) {
      const a = r[j], b = r[(j + 1) % r.length], p = (v) => { const k = name ? at[name][v] : -1, o = k >= 0 ? (w / q) : 0; return [P[v * 3] + (k >= 0 ? T[name].d[k * 3] * o : 0), P[v * 3 + 1] + (k >= 0 ? T[name].d[k * 3 + 1] * o : 0), P[v * 3 + 2] + (k >= 0 ? T[name].d[k * 3 + 2] * o : 0)]; };
      const A = p(a), C = p(b); L += Math.hypot(A[0] - C[0], A[1] - C[1], A[2] - C[2]);
    }
    return L;
  };
  const three = (v) => (v < 0.5 ? { min: 1 - v / 0.5, average: v / 0.5, max: 0 } : { min: 0, average: 1 - (v - 0.5) / 0.5, max: (v - 0.5) / 0.5 });

  // Dáng từ bộ số đo M (body-figure.js): trả về vị trí đỉnh tính bằng cm, chân chạm y = 0, giữa thân ở x = z = 0
  function shape(M) {
    const P = D.base.slice(), g = M.nu ? 0 : 1;
    add(P, 'asian-female-young', 1 - g); add(P, 'asian-male-young', g);
    add(P, M.nu ? 'tuoi-female' : 'tuoi-male', tuoi); // dáng và nét mặt già dần (target old của MakeHuman ứng với khoảng 90 tuổi)
    // Người nhiều mỡ có khối nạc lớn (nước, nội tạng) chứ không phải cơ: trừ phần đó trước khi tính độ cơ
    const ff = Math.min(M.nu ? 19.5 : 22.5, M.FFMI - 0.8 * Math.max(0, M.FMI - (M.nu ? 6 : 4))); // chặn ở mức vận động viên tự nhiên: người từng béo giảm mỡ không thành lực sĩ
    const mu = three(M.nu ? clamp((ff - 12.5) / 6.5, 0, 1) : clamp((ff - 15) / 8, 0, 1));
    const we = three(M.nu ? clamp((M.FMI - 3.5) / 10.5, 0, 1) : clamp((M.FMI - 2) / 9, 0, 1));
    for (const [sex, gw] of [['female', 1 - g], ['male', g]]) if (gw) for (const m in mu) for (const w in we) add(P, `universal-${sex}-young-${m}muscle-${w}weight`, gw * mu[m] * we[w]);
    if (!M.nu) add(P, 'stomach-pregnant-incr', clamp((M.FMI - 7) / 10, 0, 0.6)); // nam nhiều mỡ: bụng nhô ra trước
    // Khối cơ từng vùng theo khối nạc: ngực, xô, vai, bắp tay, đùi và dáng chữ V (nữ nhẹ hơn)
    const mw = clamp((ff - (M.nu ? 14.5 : 17.2)) / 3.4, 0, 1) * (M.nu ? 0.45 : 1);
    for (const k of ['torso-muscle-pectoral', 'torso-muscle-dorsi', 'torso-vshape']) add(P, `${k}-incr`, mw * (k === 'torso-muscle-dorsi' ? 0.45 : k === 'torso-vshape' ? 0.6 : M.nu ? 0.4 : 1)); // xô để nhẹ, mạnh quá sẽ phồng dưới nách
    for (const c of ['l', 'r']) for (const k of ['upperarm-shoulder-muscle', 'upperarm-muscle', 'upperleg-muscle']) add(P, `${c}-${k}-incr`, mw);
    // Mỡ ở mặt: nọng cằm, mặt và má tròn dần theo khối mỡ (nữ tích mỡ ở mặt muộn hơn); nữ nhiều mỡ thêm mông
    const fo = M.FMI - (M.nu ? 8 : 5.5);
    add(P, 'neck-double-incr', clamp(fo / 7, 0, 1)); add(P, 'head-fat-incr', clamp(fo / 9, 0, 0.9));
    for (const c of ['l', 'r']) add(P, `${c}-cheek-volume-incr`, clamp(fo / 9, 0, 0.8));
    if (M.nu) add(P, 'buttocks-volume-incr', clamp((M.FMI - 7) / 10, 0, 0.6));
    let y0 = Infinity, y1 = -Infinity; for (let v = 1; v < nb * 3; v += 3) { y0 = Math.min(y0, P[v]); y1 = Math.max(y1, P[v]); }
    const s = M.cm / ((y1 - y0) * 10); // dm → cm
    // Chỉnh từng vòng về đúng số đo cm. Các vòng ảnh hưởng lẫn nhau và target không tuyến tính hẳn, nên lặp vài lượt.
    const RING = [['hips', 'hip'], ['waist', 'waist'], ['bust', 'chest'], ['neck', 'neck'], ['upperarm', 'arm'], ['thigh', 'thigh'], ['calf', 'calf']];
    const fitRings = (only, div) => { for (const [k, m] of RING) {
      const r = rings[k]; if (!r || !M[m] || (only && !M.real[m])) continue;
      const want = M[m] / div(r), c0 = ring(P, r) * s * 10; if (Math.abs(want - c0) < 0.2) continue;
      const name = `measure-${k}-circ-${want > c0 ? 'incr' : 'decr'}`, c1 = ring(P, r, name, 1) * s * 10;
      if (Math.abs(c1 - c0) > 0.01) add(P, name, clamp((want - c0) / (c1 - c0), 0, 1.5));
    } };
    fitRings(false, () => 1); fitRings(false, () => 1);
    // Cân nặng phải luôn thấy được ở cùng chiều cao và % mỡ: so thể tích lưới với thể tích thật (kg / tỉ trọng) rồi nới bề ngang thân cho khớp
    let vol = 0; const I = D.idx;
    for (let t = 0; t < I.length; t += 3) { if (I[t] >= nb) continue; const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3;
      vol += P[a] * (P[b + 1] * P[c + 2] - P[b + 2] * P[c + 1]) + P[a + 1] * (P[b + 2] * P[c] - P[b] * P[c + 2]) + P[a + 2] * (P[b] * P[c + 1] - P[b + 1] * P[c]); }
    vol = (Math.abs(vol) / 6) * s ** 3; // lít (dm³)
    const want = M.kg * (M.bf / 90 + (100 - M.bf) / 110); // mỡ 0,9 kg/l, nạc 1,1 kg/l
    const gw = clamp(Math.sqrt(want / vol), 0.92, 1.3) - 1; // chặn để số nhập phi thực tế không làm hình vỡ
    // Số đo thước dây khách nhập là số thật: chỉnh lại các vòng đó sao cho sau khi nới bề ngang vẫn ra đúng số nhập
    const girth = (y) => 1 + gw * (1 - clamp(((y - y0) / (y1 - y0) - 0.84) / 0.05, 0, 1));
    const ringF = (r) => { let y = 0; for (const v of r) y += P[v * 3 + 1]; return girth(y / r.length); };
    for (let i = 0; i < 3; i++) fitRings(true, ringF);
    let cx = 0, cz = 0; y0 = Infinity; for (let v = 0; v < nb * 3; v += 3) { cx += P[v]; cz += P[v + 2]; y0 = Math.min(y0, P[v + 1]); }
    cx /= nb; cz /= nb;
    for (let v = 0; v < P.length; v += 3) { const f = girth(P[v + 1]); // đầu giữ nguyên, từ cổ trở xuống mới nới
      P[v] = (P[v] - cx) * s * 10 * f; P[v + 1] = (P[v + 1] - y0) * s * 10; P[v + 2] = (P[v + 2] - cz) * s * 10 * f; }
    return P;
  }

  // Cảnh: da dùng ảnh da thật (MakeHuman, CC0) + ánh sáng studio; tóc, lông mày, lông mi là lưới riêng bám theo đầu
  const css = getComputedStyle(document.documentElement), col = (k, f) => new Color((css.getPropertyValue(k) || f).trim());
  const geo = new BufferGeometry(), pos = new BufferAttribute(new Float32Array(n * 3), 3), nor = new BufferAttribute(new Float32Array(n * 3), 3);
  geo.setAttribute('position', pos); geo.setAttribute('normal', nor); geo.setIndex(new BufferAttribute(D.idx, 1));
  const uvA = new Float32Array(n * 2); uvA.set(D.uv); geo.setAttribute('uv', new BufferAttribute(uvA, 2));
  // Pháp tuyến: cộng theo đỉnh gốc (canon) để đường nối UV không lộ vệt
  const acc = new Float32Array(nm * 3);
  const normals = (P) => {
    acc.fill(0); const I = D.idx, C = D.canon;
    for (let t = 0; t < I.length; t += 3) { const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3;
      const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
      const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
      for (const k of [I[t], I[t + 1], I[t + 2]]) { const o = C[k] * 3; acc[o] += x; acc[o + 1] += y; acc[o + 2] += z; } }
    const N = nor.array;
    for (let v = 0; v < nm; v++) { const o = D.canon[v] * 3, l = Math.hypot(acc[o], acc[o + 1], acc[o + 2]) || 1; N[v * 3] = acc[o] / l; N[v * 3 + 1] = acc[o + 1] / l; N[v * 3 + 2] = acc[o + 2] / l; }
    nor.needsUpdate = true;
  };
  // aB = (x có dấu, độ cao tương đối, hướng mặt trước) trên lưới gốc: dùng cho đồ tập và bản đồ cơ (bám theo giải phẫu khi dáng đổi)
  let b0 = Infinity, b1 = -Infinity; for (let v = 1; v < nb * 3; v += 3) { b0 = Math.min(b0, D.base[v]); b1 = Math.max(b1, D.base[v]); }
  normals(D.base); const hx = new Float32Array(n * 3);
  for (let v = 0; v < n; v++) { hx[v * 3] = D.base[v * 3]; hx[v * 3 + 1] = (D.base[v * 3 + 1] - b0) / (b1 - b0); hx[v * 3 + 2] = nor.array[v * 3 + 2]; }
  geo.setAttribute('aB', new BufferAttribute(hx, 3));
  geo.setAttribute('aG', new BufferAttribute(Float32Array.from({ length: n }, (_, v) => (v < nb ? 0 : 1)), 1)); // 0 da, 1 mắt
  geo.setAttribute('aZ', new BufferAttribute(Float32Array.from({ length: n }, (_, v) => D.base[v * 3 + 2]), 1)); // z trên lưới gốc
  let raf = 0, last = performance.now();
  const kick = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  const loader = new TextureLoader(), tex = {}, flat = new DataTexture(new Uint8Array([214, 176, 150, 255]), 1, 1); flat.needsUpdate = true;
  const texture = (name, use) => { if (tex[name]) return use(tex[name]); loader.load(`${B}/assets/3d/${name}.webp`, (t) => { t.anisotropy = 4; tex[name] = t; use(t); kick(); }); };
  const LIGHT = `vec3 K = normalize(vec3(.55,.75,.6)), Fl = normalize(vec3(-.6,.1,.8));`;
  const mat = new ShaderMaterial({ side: DoubleSide,
    uniforms: { uRim: { value: col('--accent', '#4468CC') }, uSkin: { value: flat }, uTint: { value: new Color(1, 1, 1) }, uBra: { value: 0 }, uPaint: { value: 1 }, uHide: { value: 0 }, uDef: { value: 0.3 }, uAge: { value: 0 }, uOld: { value: flat }, uMid: { value: flat }, uGreyS: { value: 0 } },
    vertexShader: `attribute vec3 aB; attribute float aG; attribute float aZ; varying float vPy; varying float vZ; varying vec3 vN; varying vec3 vV; varying vec3 vB; varying vec3 vTx; varying vec3 vTy; varying float vG; varying vec2 vUv;
      void main(){ vB = aB; vG = aG; vZ = aZ; vUv = uv; vPy = position.y; vTx = normalize(normalMatrix * vec3(1.0, 0.0, 0.0)); vTy = normalize(normalMatrix * vec3(0.0, 1.0, 0.0)); vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = -mv.xyz; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 uRim; uniform sampler2D uSkin; uniform vec3 uTint; uniform float uBra; uniform float uPaint; uniform float uHide; uniform float uAge; uniform float uGreyS; uniform sampler2D uOld; uniform sampler2D uMid; uniform float uDef; varying float vPy; varying vec3 vN; varying vec3 vV; varying vec3 vB; varying vec3 vTx; varying vec3 vTy; varying float vG; varying float vZ; varying vec2 vUv;
      // Cơ bụng dạng địa hình (dm trên lưới gốc cao 14,94 dm), theo đề xuất của Codex: khối bầu dục chồng mép, hẹp dần về dưới, mép ngoài cong chữ S, cơ liên sườn mềm.
      // Trả về (độ cao, vùng cơ). Đạo hàm của độ cao dùng để nghiêng pháp tuyến (bump), nên múi có khối và đổ bóng thật khi xoay.
      vec2 H(vec2 p) {
        // p.x is signed; p.y is height in dm on the 14.94 dm base mesh.
        float x = abs(p.x);
        float y = p.y;

        // Small left/right stagger; zero at the center so the field is continuous.
        float side = p.x / (abs(p.x) + 0.08);
        float stagger = 0.035 * side;

        // Rectus becomes narrower below the ribcage. The small sinusoidal
        // displacement gives the outer edge a soft semilunaris S-curve.
        float t = smoothstep(8.45, 10.55, y);
        float outer = mix(0.48, 0.76, t)
                    + 0.045 * sin((y - 8.6) * 2.5);
        float edge = 1.0 - smoothstep(outer - 0.12, outer + 0.12, x);

        // Elliptical, overlapping volumes. Curved row centers avoid straight seams.
        float xc = mix(0.27, 0.39, t);
        float dx = (x - xc) / mix(0.30, 0.37, t);
        float curve = 0.12 * (x - 0.30) * (x - 0.30);

        float yTop = (y - (10.29 + curve + stagger)) / 0.38;
        float yMid = (y - (9.73  + curve - 0.6 * stagger)) / 0.36;
        float yLow = (y - (9.19  + curve + 0.5 * stagger)) / 0.38;

        float top = exp(-2.0 * (dx * dx + yTop * yTop));
        float mid = exp(-2.0 * (dx * dx + yMid * yMid));
        float low = exp(-2.0 * (dx * dx + yLow * yLow));

        // Upper row blends into the ribcage; lower definition fades toward the navel.
        float ribFade = 1.0 - smoothstep(10.48, 10.85, y);
        float lowerFade = smoothstep(8.70, 9.25, y);
        float rectus = edge * ribFade * lowerFade
                     * (0.07 * top + 0.062 * mid + 0.035 * low);

        // A shallow linea alba: strongest above, fades below the navel.
        float center = exp(-x * x / 0.012)
                     * smoothstep(8.90, 9.55, y)
                     * (1.0 - smoothstep(10.45, 10.85, y));
        float groove = 0.014 * center;

        // Broad, diffuse oblique volume above the hip, not a drawn V-line.
        float ox = (x - 0.78) / 0.38;
        float oy = (y - (8.65 + 0.20 * (x - 0.78))) / 0.48;
        float oblique = 0.018 * exp(-2.0 * (ox * ox + oy * oy));

        // Continuous support mask: includes the finite-difference sample halo.
        float mask = (1.0 - smoothstep(1.05, 1.25, x))
                   * smoothstep(7.95, 8.25, y)
                   * (1.0 - smoothstep(10.85, 11.15, y));

        return vec2(rectus - groove + oblique, mask);
      }
      float band(float v, float a, float b){ float e = fwidth(v) * 1.5; return smoothstep(a - e, a + e, v) * (1.0 - smoothstep(b - e, b + e, v)); }
      void main(){ vec3 N = normalize(vN), V = normalize(vV);
        if (!gl_FrontFacing) N = -N;
        bool skin = vG < .5;
        // Bump cơ bụng: chỉ mặt trước của da, mạnh dần khi ít mỡ (uDef)
        float fr = skin ? smoothstep(.3, .7, vB.z) * uDef : 0.0; vec2 P = vec2(vB.x, vB.y * 14.94), hm = H(P);
        if (fr > .001 && hm.y > .001) { float e = .025;
          float gx = (H(P + vec2(e, 0.0)).x - H(P - vec2(e, 0.0)).x) / (2.0 * e), gy = (H(P + vec2(0.0, e)).x - H(P - vec2(0.0, e)).x) / (2.0 * e);
          N = normalize(N - fr * 2.0 * (gx * vTx + gy * vTy)); }
        // Nét mặt theo tuổi ở mặt trước, theo tọa độ lưới gốc (mũi y≈6,91, mắt (±0,31; 7,28)): bọng mắt và rãnh mũi–má từ trung niên (nữ đậm hơn 45% cho cân với nam, bên trái mặt nhạt hơn 20% để hai bên không đối xứng như vẽ), nếp trán khi lớn tuổi.
        // Vừa làm tối nhẹ (wAge) vừa nghiêng pháp tuyến theo độ dốc của nét để có khối, không chỉ là đường kẻ
        float wAge = 0.0, hyA = -8.1676 + vB.y * 16.659, axA = abs(vB.x);
        if (uAge > .05 && skin && hyA > 6.4 && vZ > 1.05) { float wm = (clamp(uAge, 0.0, 1.0) * .8 + clamp(uAge - 1.0, 0.0, 1.0) * .28) * (1.0 + .45 * uBra) * (1.0 - .2 * step(0.0, vB.x)); vec2 p = vec2(axA, hyA), a = vec2(.2, 6.93), ab = vec2(.14, -.33), e = (p - vec2(.31, 7.13)) / vec2(.17, .05);
          float h = clamp(dot(p - a, ab) / dot(ab, ab), 0.0, 1.0), w = (1.0 - smoothstep(.006, .03, length(p - a - ab * h))) * .1 * sin(h * 3.14159)
            + (1.0 - smoothstep(.5, 1.0, length(e))) * .11
            + clamp(uAge - 1.0, 0.0, 1.0) * smoothstep(7.58, 7.66, hyA) * (1.0 - smoothstep(7.86, 7.94, hyA)) * (1.0 - smoothstep(.3, .5, axA)) * pow(.5 + .5 * sin(hyA * 52.0 + vB.x * 4.0 + sin(vB.x * 9.0) * .8), 6.0) * .14;
          wAge = wm * clamp(w, 0.0, .3);
          // độ dốc của nét theo trục x, y của lưới (giải từ đạo hàm màn hình) → nghiêng pháp tuyến trong mặt tiếp tuyến, xoay hình nét vẫn bám da
          vec2 qx = vec2(dFdx(vB.x), dFdy(vB.x)), qy = vec2(dFdx(hyA), dFdy(hyA)), dw = vec2(dFdx(wAge), dFdy(wAge)); float det = qx.x * qy.y - qx.y * qy.x;
          if (abs(det) > 1e-9) { vec3 Tx = normalize(vTx - N * dot(N, vTx)), Ty = normalize(vTy - N * dot(N, vTy)); N = normalize(N - .016 * (clamp((dw.x * qy.y - dw.y * qy.x) / det, -12.0, 12.0) * Tx + clamp((qx.x * dw.y - qx.y * dw.x) / det, -12.0, 12.0) * Ty)); } }
        float f = pow(1.0 - abs(dot(N, V)), 2.4);
        // Ánh sáng studio: đèn chính chéo trên, đèn phụ; da nhận sáng "bọc" và vùng chuyển sáng tối ấm (giả tán xạ dưới da)
        ${LIGHT}
        float nk = dot(N, K), k = clamp((nk + .3) / 1.3, 0.0, 1.0), fl = max(dot(N, Fl), 0.0) * .32;
        float l = clamp(pow(k, 1.15 + uDef * .6) * .85 + fl + .1, 0.0, 1.15);
        float sss = exp(-pow(nk * 3.0, 2.0));
        float sp = pow(max(dot(N, normalize(K + V)), 0.0), 16.0 + uDef * 14.0) * (.05 + uDef * .08);
        float hy = -8.1676 + vB.y * 16.659, ax = abs(vB.x);
        vec3 alb = texture2D(uSkin, vUv).rgb * uTint;
        alb = mix(mix(alb, texture2D(uMid, vUv).rgb * uTint, clamp(uAge, 0.0, 1.0)), texture2D(uOld, vUv).rgb * uTint, clamp(uAge - 1.0, 0.0, 1.0)); // da trẻ → trung niên (uAge 0..1) → lớn tuổi (1..2), ảnh da của MakeHuman
        alb *= 1.0 - wAge;
        // Da đầu dưới tóc tối lại để tóc trông dày (chân tóc cao ở trán, thấp dần ra sau gáy, chừa tai)
        if (skin && vB.y > .87) { vec2 hp = vec2(vB.x, vZ - .55); float cf = hp.y / max(length(hp), .001);
          float hl = cf > 0.0 ? mix(7.38, 7.95, pow(cf, 1.6)) : mix(7.38, 6.85, -cf);
          float ear = smoothstep(.70, .76, ax) * (1.0 - smoothstep(7.52, 7.62, hy)) * smoothstep(.05, .2, vZ) * (1.0 - smoothstep(.85, 1.0, vZ));
          alb = mix(alb, mix(vec3(.07,.06,.055), vec3(.36,.36,.38), uGreyS), smoothstep(mix(-.02, -.08, uGreyS), mix(.14, .2, uGreyS), hy - hl) * (1.0 - ear) * mix(.9, .42, uGreyS)); }
        vec3 c = alb * mix(vec3(.27,.21,.23), vec3(1.06,1.03,1.0), l) + alb * vec3(.5,.14,.08) * sss * .16 + vec3(sp) + uRim * f * .06;
        // Đồ tập: quần short; nữ thêm áo bra có cổ võng, dây vai và đai dưới
        float aa = max(fwidth(vB.y), .001);
        float torso = 1.0 - smoothstep(1.35, 1.52, ax);
        // Áo crop tank: thân áo lên tới vai, khoét cổ và khoét nách
        float ar = length(vec2((ax - 1.62) / .44, (vB.y - .81) / .085));
        float ew = .025;
        float braBody = smoothstep(.662-aa, .662+aa, vB.y) * (1.0-smoothstep(-.004, .004, vB.y - .778)) * torso * smoothstep(1.0-ew, 1.0+ew, ar); // áo quây: mép trên ngang ngay trên ngực, không dây, không cổ
        float strap = 0.0;
        float shorts = band(vB.y, .375, .556) * (1.0-smoothstep(2.6, 2.8, ax)); // hông rộng nhất 1,96 dm, tay không xuống tới độ cao này
        if (uHide > .5 && skin && vPy > uHide && vB.y < .53 && ax < 2.8) discard; // nam: da dưới quần đùi lưới thì bỏ, khỏi lòi qua vải
        shorts *= uPaint; braBody *= uPaint; // có đồ lưới thật thì bỏ đồ vẽ trên da
        float garment = skin ? max(shorts, uBra * max(braBody, strap)) : 0.0;
        float seam = shorts * (1.0-smoothstep(.004,.012,abs(vB.y-.386))) + braBody * (1.0-smoothstep(.003,.009,abs(vB.y-.679)));
        vec3 cloth = vec3(.035,.041,.052) + vec3(.075,.08,.095)*l + vec3(.03)*pow(max(dot(N,normalize(K+V)),0.0), 24.0);
        c = mix(c, cloth * (1.0-.22*clamp(seam,0.0,1.0)), garment);
        // Mắt: tròng nâu, đồng tử, điểm sáng nhỏ và bóng mi trên (nhãn cầu bán kính 0,15 dm, tâm x ±0,31, y 7,28)
        if (!skin) {
          vec2 ep = vec2(ax-.31, hy-7.28); float r = length(ep);
          vec3 eye = mix(vec3(.86,.83,.79), vec3(.12,.073,.045) + vec3(.13,.075,.035)*exp(-pow((r-.05)/.014,2.0)), 1.0-smoothstep(.066,.076,r));
          eye = mix(eye, vec3(.012,.009,.008), 1.0-smoothstep(.024,.031,r));
          eye *= (1.0-smoothstep(7.29,7.38,hy)*.3) * (.78+.22*l);
          c = mix(eye, vec3(.95,.94,.90), (1.0-smoothstep(.008,.015,length(ep-vec2(-.022,.024))))*.9);
        }
        gl_FragColor = vec4(c, 1.0); }`,
  });
  const mesh = new Mesh(geo, mat), scene = new Scene(); scene.add(mesh);
  // Tóc (nam: ngắn, nữ: đuôi ngựa), lông mày, lông mi: ảnh có kênh trong suốt; tóc nữ nhuộm tối lại thành đen nâu
  // Da nằm dưới quần áo thì bỏ tam giác đi để không lòi qua vải (nam chỉ bỏ vùng quần đùi)
  const idxAll = new BufferAttribute(D.idx, 1), under = (lo, hi) => { const d = D.X['do-nu']?.del; if (!d) return idxAll; let y0 = Infinity, y1 = -Infinity; for (let k = 1; k < nb * 3; k += 3) { y0 = Math.min(y0, D.base[k]); y1 = Math.max(y1, D.base[k]); }
    const s = new Set(d.filter((k) => { const h = (D.base[k * 3 + 1] - y0) / (y1 - y0); return h > lo && h < hi; })), I = D.idx, o = []; for (let t = 0; t < I.length; t += 3) if (!(s.has(I[t]) || s.has(I[t + 1]) || s.has(I[t + 2]))) o.push(I[t], I[t + 1], I[t + 2]); return new BufferAttribute(Uint16Array.from(o), 1); };
  // Đồ tập dùng chung một lưới: phần quần cắt ngang đùi thành quần đùi cho cả nam lẫn nữ, nữ thêm áo crop
  const HEM = { nu: 0.4, nam: 0.4 }; let hem = 0; // cả hai mặc quần đùi: quần dài che mất dáng chân (Codex chấm)
  const idxNu = under(0.6, 2); // nữ: chỉ bỏ da dưới áo; vùng quần đùi do shader da tự bỏ theo đúng đường gấu
  const fur = {};
  for (const [name, o] of Object.entries({ 'toc-nam': { tint: [1.15, 1.1, 1.05], lum: [0.141, 0.042] }, 'toc-nu': { tint: [.3, .25, .22], lum: [0.229, 0.102] }, may: { tint: [.5, .42, .38], flat: 1 }, mi: { tint: [.25, .2, .18], flat: 1 }, 'do-nu': { tint: [1, 1, 1], cloth: 1 } })) {
    if (!D.X[name]) continue;
    const X = D.X[name], g = new BufferGeometry(), p = new BufferAttribute(new Float32Array(X.nv * 3), 3);
    g.setAttribute('position', p); g.setAttribute('uv', new BufferAttribute(X.uv, 2)); g.setIndex(new BufferAttribute(X.idx, 1));
    const m = new ShaderMaterial({ side: DoubleSide, transparent: !!o.flat, depthWrite: !o.flat, alphaToCoverage: !o.flat, polygonOffset: !!(o.flat || o.cloth), polygonOffsetFactor: -2, polygonOffsetUnits: o.cloth ? -60 : -2, // vải luôn thắng da nằm sát bên dưới: mép lưng và gấu quần không bị da lòi hay răng cưa
      uniforms: { uMap: { value: null }, uTint: { value: new Color(...o.tint) }, uFlat: { value: o.flat || 0 }, uCloth: { value: o.cloth || 0 }, uMid: { value: 100 }, uLo: { value: 0 }, uTop: { value: 1 }, uGrey: { value: 0 }, uLum: { value: new Vector3(...(o.lum || [0.2, 0.1]), 0) } },
      vertexShader: `varying vec3 vN; varying vec3 vV; varying vec2 vUv; varying float vY; varying vec3 vP; void main(){ vUv = uv; vY = position.y; vP = position; vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = -mv.xyz; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `uniform sampler2D uMap; uniform vec3 uTint; uniform float uFlat; uniform float uCloth; uniform float uMid; uniform float uLo; uniform float uTop; uniform float uGrey; uniform vec3 uLum; varying vec3 vN; varying vec3 vV; varying vec2 vUv; varying float vY; varying vec3 vP;
        void main(){ vec4 t = texture2D(uMap, vUv); if (uCloth < .5 && t.a < .1) discard; vec3 N = normalize(vN), V = normalize(vV); if (!gl_FrontFacing) N = -N; ${LIGHT}
          // Đồ tập: áo crop xanh xám, quần xám than; ảnh chỉ góp bóng nếp vải
          if (uCloth > .5) { if (vY < uLo || (uTop < .5 && vY > uMid)) discard; vec3 base = vY > uMid ? vec3(.25, .34, .47) : vec3(.15, .16, .2); float lc = clamp((dot(N, K) + .35) / 1.35, 0.0, 1.0) * .9 + max(dot(N, Fl), 0.0) * .25 + .14;
            base *= 1.0 - .28 * (1.0 - smoothstep(0.0, 1.4, abs(vY - uLo - 1.1))); // đường may gấu quần
            gl_FragColor = vec4(base * (.55 + .45 * t.r) * lc + vec3(pow(max(dot(N, normalize(K + V)), 0.0), 28.0)) * .025, 1.0); return; }
          float l = clamp((dot(N, K) + .4) / 1.4, 0.0, 1.0) * .85 + max(dot(N, Fl), 0.0) * .3 + .12;
          // Tóc bạc kiểu muối tiêu: từng sợi bạc ở ngưỡng khác nhau, tuổi càng cao càng nhiều sợi bạc
          float sn = clamp(.5 - (t.g - uLum.x) / (2.4 * uLum.y) + .09 * sin(vP.x * .55 + vP.y * .31) * sin(vP.z * .47 + vP.y * .37) - .2 * smoothstep(3.5, 7.0, abs(vP.x)) * (1.0 - uFlat), 0.0, 1.0), sg = smoothstep(sn - .42, sn + .42, uGrey * 1.5 - .1) * step(.001, uGrey); // ngưỡng bạc theo vân sợi của chính ảnh tóc (sợi sáng bạc trước) chuyển mềm, không lốm đốm
          vec3 c = mix(t.rgb * uTint, vec3(.20 + .80 * t.g + .2 * uGrey), sg) * mix(l, .8, uFlat) + vec3(pow(max(dot(N, normalize(K + V)), 0.0), 10.0)) * .07 * (1.0 - uFlat);
          gl_FragColor = vec4(c, uFlat > .5 ? t.a : smoothstep(.1 + .22 * uGrey, .55 + .22 * uGrey, t.a)); }`, // tóc bạc thưa và mảnh hơn ở mép: bớt thành một khối đặc
    });
    fur[name] = { X, p, g, m, mesh: new Mesh(g, m) }; fur[name].mesh.visible = false; mesh.add(fur[name].mesh);
  }
  // Đặt lưới bám theo dáng hiện tại: tổ hợp 3 đỉnh neo + độ lệch co giãn theo kích thước đầu
  const place = (F, P) => { const { X, p } = F, A = p.array, sc = ['x', 'y', 'z'].map((k, a) => Math.abs(P[X.sc[k][0] * 3 + a] - P[X.sc[k][1] * 3 + a]) / X.sc[k][2]);
    for (let v = 0; v < X.nv; v++) for (let a = 0; a < 3; a++) { const o = v * 3; A[o + a] = X.w[o] * P[X.ref[o] * 3 + a] + X.w[o + 1] * P[X.ref[o + 1] * 3 + a] + X.w[o + 2] * P[X.ref[o + 2] * 3 + a] + X.d[o + a] * sc[a]; }
    p.needsUpdate = true; F.g.computeVertexNormals(); };
  const cam = new PerspectiveCamera(20, 1, 1, 2000);
  const ren = new WebGLRenderer({ antialias: true, alpha: true }); ren.setPixelRatio(Math.min(2, devicePixelRatio));
  box.append(ren.domElement); ren.domElement.className = 'bf-cv';
  ren.domElement.setAttribute('role', 'img'); ren.domElement.setAttribute('aria-label', 'Người 3D theo chỉ số đã nhập, kéo để xoay');

  // Độ nổi cơ: ít mỡ và nhiều cơ thì rõ; mỡ vừa thì mờ nhanh; nữ nhẹ hơn (Codex hiệu chỉnh)
  const def = (M) => { const lean = clamp(((M.nu ? 26 : 22) - M.bf) / (M.nu ? 12 : 14), 0, 1); return lean * lean * clamp((M.FFMI - (M.nu ? 13 : 16)) / 5 + 0.5, 0.4, 1) * (M.nu ? 0.45 : 1); };
  const tone = { age: 0, grey: 0 }; let tuoi = 0, seq = 0, dA = 0.3, dB = 0.3, A, Bp, t = 0, cur = null, from = null, tw = 0, tws = 0, H = 170;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const show = (P) => {
    pos.array.set(P); pos.needsUpdate = true; normals(P);
    for (const k in fur) if (fur[k].mesh.visible) place(fur[k], P);
    let top = 0; for (let v = 1; v < nb * 3; v += 3) top = Math.max(top, P[v]); H = top * 1.02; // chừa chỗ cho tóc
    // Số liệu cho lớp thước: chiều cao và từng vòng đo ngay trên lưới đang hiện (cm)
    if (fur['do-nu']) { const u = fur['do-nu'].m.uniforms; u.uMid.value = top * 0.62; u.uLo.value = top * hem; if (mat.uniforms.uHide.value) mat.uniforms.uHide.value = top * hem + 1.2; }
    tall = top; marks = LAB.map(([k, name, m]) => { const r = rings[k]; return { name, pts: r.map((v) => [P[v * 3], P[v * 3 + 1], P[v * 3 + 2]]), cm: ring(P, r), est: !(t === 0 && real[m]) }; });
    drawn = '';
  };
  // Lớp thước (SVG phủ lên canvas): thước chiều cao bên trái, số đo các vòng bên phải. Camera không xoay nên chỉ vẽ lại khi dáng hoặc khung đổi.
  const LAB = [['neck', 'Cổ', 'neck'], ['bust', 'Ngực', 'chest'], ['waist', 'Eo', 'waist'], ['hips', 'Mông', 'hip'], ['thigh', 'Đùi', 'thigh'], ['calf', 'Bắp chân', 'calf']].filter(([k]) => rings[k]);
  const rule = document.createElement('div'); rule.className = 'bf-rule'; rule.setAttribute('aria-hidden', 'true'); box.append(rule);
  const v3 = new Vector3(); let tall = 170, marks = [], drawn = '', real = {};
  const ruler = (w, h) => {
    const key = `${w}|${h}|${rot.toFixed(2)}|${tall.toFixed(1)}|${marks.map((m) => m.cm.toFixed(1) + m.est).join()}`; if (key === drawn) return; drawn = key;
    const cs = Math.cos(rot), sn = Math.sin(rot), px = (x, y, z = 0) => { v3.set(x * cs + z * sn, y, z * cs - x * sn).project(cam); return [((v3.x + 1) / 2) * w, ((1 - v3.y) / 2) * h]; }, f = (n) => n.toFixed(1);
    const X = 16, y0 = px(0, 0)[1], yT = px(0, tall)[1]; let o = `<path class="ax" d="M${X} ${f(y0)}V${f(yT)}M${X - 5} ${f(yT)}h10M${X - 5} ${f(y0)}h10"/><path class="tk" d="`;
    for (let c = 10; c < tall - 2; c += 10) o += `M${X} ${f(px(0, c)[1])}h${c % 50 ? 4 : 8}`;
    o += '"/>';
    for (let c = 50; c < tall - 8; c += 50) o += `<text class="n" x="${X + 11}" y="${f(px(0, c)[1] + 3.5)}">${c}</text>`;
    o += `<text class="top" x="${X + 9}" y="${f(yT + 4)}">${Math.round(tall)} cm</text>`;
    let ly = -99; // nhãn cách nhau ít nhất 18px để không chạm nhau khi khung nhỏ
    for (const m of marks) { let x = -1, y = 0; for (const q of m.pts) { const a = px(q[0], q[1], q[2]); if (a[0] > x) [x, y] = a; } const xe = w - 98; ly = Math.max(y, ly + 18); o += `<path class="ld" d="M${f(Math.min(x + 3, xe - 12))} ${f(y)}H${xe - 12}L${xe} ${f(ly)}"/><circle cx="${f(Math.min(x + 3, xe))}" cy="${f(y)}" r="1.6"/><text x="${w - 6}" y="${f(ly + 4)}" text-anchor="end"><tspan class="k">${m.name} </tspan><tspan class="v">${m.est ? '~' : ''}${Math.round(m.cm)}</tspan></text>`; }
    box.style.setProperty('--fy', `${f(y0)}px`); // bóng dưới chân bám theo vị trí bàn chân
    rule.innerHTML = `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${o}</svg>`;
  };
  const mixP = (X, Y, k) => { const o = new Float32Array(X.length); for (let i = 0; i < X.length; i++) o[i] = X[i] + (Y[i] - X[i]) * k; return o; };
  const fit = () => {
    const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return;
    ren.setSize(w, h, false); cam.aspect = w / h;
    const need = (H * 1.12) / (2 * Math.tan((cam.fov * Math.PI) / 360));
    cam.position.set(0, H * 0.52, Math.max(need, need / cam.aspect * 0.74)); cam.lookAt(0, H * 0.5, 0); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); ruler(w, h);
  };
  new ResizeObserver(fit).observe(box);

  // Xoay: kéo ngang; không chạm thì tự quay chậm (tắt khi giảm chuyển động)
  let rot = 0.5, drag = null, idle = 0, vis = true;
  const cv = ren.domElement;
  cv.addEventListener('pointerdown', (e) => { drag = e.clientX; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', (e) => { if (drag === null) return; rot += (e.clientX - drag) * 0.012; drag = e.clientX; idle = 0; kick(); });
  const end = () => { drag = null; idle = 0; }; cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
  new IntersectionObserver(([e]) => { vis = e.isIntersecting; if (vis) kick(); }).observe(box);
  function frame(now) {
    raf = 0; const dt = Math.min(0.05, (now - last) / 1000); last = now;
    // Màu da già và tóc bạc tiến dần tới đích cùng nhịp với hình (giảm chuyển động: đổi ngay)
    const u = mat.uniforms, f = reduce ? 1 : Math.min(1, dt * 7); u.uAge.value += (tone.age - u.uAge.value) * f; u.uGreyS.value += (tone.grey - u.uGreyS.value) * f;
    for (const k in fur) if (k !== 'do-nu' && k !== 'mi') fur[k].m.uniforms.uGrey.value = u.uGreyS.value * (k === 'may' ? 0.55 : 1);
    const toning = Math.abs(tone.age - u.uAge.value) + Math.abs(tone.grey - u.uGreyS.value) > 0.004;
    if (from) { const k = Math.min(1, (now - tws) / 450), e = 1 - (1 - k) ** 3; show(mixP(from, mixP(A, Bp, t), e)); if (k >= 1) from = null; }
    if (drag === null && !reduce) { idle += dt; if (idle > 2.5) rot += dt * 0.35; }
    mesh.rotation.y = rot; fit(); ren.render(scene, cam);
    if (vis && (from || toning || (!reduce && drag === null) || drag !== null)) raf = requestAnimationFrame(frame);
  }

  return {
    // Đặt dáng hiện tại M và mục tiêu G; tween từ hình đang hiện sang hình mới
    set(M, G, age = 30) {
      // Tuổi (đường cong Codex đề xuất, mượt ở hai đầu): dáng và nét mặt 16→80 tuổi, da trẻ → trung niên (50) → lớn tuổi (80), tóc bạc 33→80
      const sm = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }, lan = ++seq, da = sm((age - 24) / (M.nu ? 21 : 22)) + (M.nu ? 1 : 0.92) * sm((age - 48) / 30), g = M.nu ? 'nu' : 'nam'; // da: 0 trẻ (≤24) → 1 trung niên (50) → 1,92 lớn tuổi (80)
      tuoi = (M.nu ? 0.8 : 0.72) * sm((age - 12) / 72); tone.grey = 0.85 * sm((age - 33) / 47); // nữ nhích hơn một chút vì target old của nữ đổi nét mặt nhẹ hơn nam
      const ok = () => { if (lan === seq) { tone.age = da; kick(); } }; // chỉ pha khi ảnh cần dùng đã tải; lan: bỏ ảnh tải muộn của lần đặt trước (đổi giới/tuổi nhanh)
      if (da < 0.03) tone.age = 0; else texture(`da-${g}-trung`, (t) => { if (lan !== seq) return; mat.uniforms.uMid.value = t; if (da <= 1) ok(); else texture(`da-${g}-gia`, (o) => { if (lan !== seq) return; mat.uniforms.uOld.value = o; ok(); }); });
      const prev = cur, sex = M.nu ? 'nu' : 'nam'; real = M.real || {}; mat.uniforms.uBra.value = M.nu ? 1 : 0;
      mat.uniforms.uTint.value.setRGB(1, M.nu ? 0.985 : 1, M.nu ? 0.9 : 1); // nữ: da ngả vàng hơn một chút
      texture(`da-${sex}`, (t) => { if (lan === seq) mat.uniforms.uSkin.value = t; });
      hem = M.nu ? HEM.nu : HEM.nam; if (!fur['do-nu']?.m.uniforms.uMap.value) { geo.setIndex(idxAll); mat.uniforms.uPaint.value = 1; mat.uniforms.uHide.value = 0; }
      for (const k in fur) { const on = k === 'may' || k === 'mi' || k === `toc-${sex}` || k === 'do-nu'; if (on) texture(k, (t) => { const nu = !!mat.uniforms.uBra.value; fur[k].m.uniforms.uMap.value = t; fur[k].mesh.visible = true; if (k === 'do-nu') { fur[k].m.uniforms.uTop.value = nu ? 1 : 0; geo.setIndex(nu ? idxNu : idxAll); mat.uniforms.uPaint.value = 0; mat.uniforms.uHide.value = 1; if (cur) show(cur); } if (cur) place(fur[k], pos.array); }); else fur[k].mesh.visible = false; } dA = def(M); dB = G ? def(G) : dA; mat.uniforms.uDef.value = dA + (dB - dA) * t; A = shape(M); Bp = G ? shape(G) : A;
      cur = mixP(A, Bp, t);
      if (prev && !reduce) { from = prev; tws = performance.now(); } else show(cur);
      kick();
    },
    // Vị trí trên thanh Hôm nay → Mục tiêu (0..1), không tween
    at(v) { t = v; mat.uniforms.uDef.value = dA + (dB - dA) * t; if (!A) return; cur = mixP(A, Bp, t); from = null; show(cur); kick(); },
  };
}
