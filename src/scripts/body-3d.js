// Người 3D cho công cụ phân tích cơ thể (chỉ tải khi trình duyệt chạy được WebGL2; không được thì giữ hình 2D).
// Lưới và target từ MakeHuman (CC0), dựng bằng tools/3d/build.mjs. Dáng tính ngay trên máy:
// 1) pha dáng châu Á nam/nữ, 2) độ cơ theo khối nạc (FFMI) và độ mỡ theo khối mỡ (FMI),
// 3) chỉnh từng vòng (mông, eo, ngực, cổ, bắp tay, đùi, bắp chân) cho khớp số đo cm, 4) phóng theo chiều cao.
import { WebGLRenderer, Scene, PerspectiveCamera, BufferGeometry, BufferAttribute, Mesh, ShaderMaterial, Color } from 'three';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const B = (document.documentElement.dataset.base || '').replace(/\/$/, '');

// Đọc file: gzip thì tự giải (máy chủ có thể đã giải sẵn), ghép lại byte thấp/cao của từng mảng 16 bit
async function load() {
  const [meta, raw] = await Promise.all([fetch(`${B}/assets/3d/body.json`).then((r) => r.json()), fetch(`${B}/assets/3d/body.bin.gz`).then((r) => r.arrayBuffer())]);
  let buf = new Uint8Array(raw);
  if (buf[0] === 0x1f && buf[1] === 0x8b) buf = new Uint8Array(await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  const i16 = (off, len, Arr = Int16Array) => { const a = new Arr(len), h = len; for (let i = 0; i < len; i++) a[i] = buf[off + i] | (buf[off + h + i] << 8); return a; };
  const n = meta.n, q = meta.q, pos = i16(0, n * 3), idx = i16(n * 6, meta.tris * 3, Uint16Array);
  const T = {};
  for (const t of meta.targets) T[t.name] = { i: i16(t.off, t.k, Uint16Array), d: i16(t.off + t.k * 2, t.k * 3) };
  return { n, q, base: Float32Array.from(pos, (v) => v / q), idx, T, rings: meta.rings };
}

export async function mount3D(box) {
  const D = await load(), { n, q, T, rings } = D;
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
    // Người nhiều mỡ có khối nạc lớn (nước, nội tạng) chứ không phải cơ: trừ phần đó trước khi tính độ cơ
    const ff = M.FFMI - 0.45 * Math.max(0, M.FMI - (M.nu ? 6 : 4));
    const mu = three(M.nu ? clamp((ff - 12.5) / 6.5, 0, 1) : clamp((ff - 15) / 8, 0, 1));
    const we = three(M.nu ? clamp((M.FMI - 3.5) / 10.5, 0, 1) : clamp((M.FMI - 2) / 9, 0, 1));
    for (const [sex, gw] of [['female', 1 - g], ['male', g]]) if (gw) for (const m in mu) for (const w in we) add(P, `universal-${sex}-young-${m}muscle-${w}weight`, gw * mu[m] * we[w]);
    if (!M.nu) add(P, 'stomach-pregnant-incr', clamp((M.FMI - 7) / 10, 0, 0.6)); // nam nhiều mỡ: bụng nhô ra trước
    let y0 = Infinity, y1 = -Infinity; for (let v = 1; v < P.length; v += 3) { y0 = Math.min(y0, P[v]); y1 = Math.max(y1, P[v]); }
    const s = M.cm / ((y1 - y0) * 10); // dm → cm
    for (const [k, want] of [['hips', M.hip], ['waist', M.waist], ['bust', M.chest], ['neck', M.neck], ['upperarm', M.arm], ['thigh', M.thigh], ['calf', M.calf]]) {
      const r = rings[k]; if (!r || !want) continue;
      const c0 = ring(P, r) * s * 10; if (Math.abs(want - c0) < 0.4) continue;
      const name = `measure-${k}-circ-${want > c0 ? 'incr' : 'decr'}`, c1 = ring(P, r, name, 1) * s * 10;
      if (Math.abs(c1 - c0) > 0.01) add(P, name, clamp((want - c0) / (c1 - c0), 0, 2));
    }
    let cx = 0, cz = 0; y0 = Infinity; for (let v = 0; v < P.length; v += 3) { cx += P[v]; cz += P[v + 2]; y0 = Math.min(y0, P[v + 1]); }
    cx /= n; cz /= n;
    for (let v = 0; v < P.length; v += 3) { P[v] = (P[v] - cx) * s * 10; P[v + 1] = (P[v + 1] - y0) * s * 10; P[v + 2] = (P[v + 2] - cz) * s * 10; }
    return P;
  }

  // Cảnh: người phát sáng viền, ánh sáng mềm từ trước, đường đồng mức rất mờ mỗi 5 cm để thấy khối
  const css = getComputedStyle(document.documentElement), col = (k, f) => new Color((css.getPropertyValue(k) || f).trim());
  const geo = new BufferGeometry(), pos = new BufferAttribute(new Float32Array(n * 3), 3);
  geo.setAttribute('position', pos); geo.setIndex(new BufferAttribute(D.idx, 1));
  // Toạ độ trên lưới gốc (tư thế chữ A): độ cao tương đối và |x|. Shader dùng để "mặc" đồ tập, đường may thẳng và mượt.
  // Ở vùng ngực thân rộng tối đa ~1,4 dm, tay bắt đầu từ ~2,1 dm nên lọc theo |x| là không lem sang tay.
  let b0 = Infinity, b1 = -Infinity; for (let v = 1; v < D.base.length; v += 3) { b0 = Math.min(b0, D.base[v]); b1 = Math.max(b1, D.base[v]); }
  const hx = new Float32Array(n * 2); for (let v = 0; v < n; v++) { hx[v * 2] = (D.base[v * 3 + 1] - b0) / (b1 - b0); hx[v * 2 + 1] = Math.abs(D.base[v * 3]); }
  geo.setAttribute('aHX', new BufferAttribute(hx, 2));
  const mat = new ShaderMaterial({
    uniforms: { uRim: { value: col('--accent', '#3F87E5') }, uDeep: { value: new Color('#161c27') }, uMid: { value: new Color('#9aa6ba') }, uLine: { value: col('--accent-ink', '#8DBBF8') }, uBra: { value: 0 } },
    vertexShader: `attribute vec2 aHX; varying vec3 vN; varying vec3 vV; varying float vY; varying vec2 vHX;
      void main(){ vHX = aHX; vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = -mv.xyz; vY = position.y; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 uRim; uniform vec3 uDeep; uniform vec3 uMid; uniform vec3 uLine; uniform float uBra; varying vec3 vN; varying vec3 vV; varying float vY; varying vec2 vHX;
      float band(float v, float a, float b){ float e = fwidth(v) * 1.5; return smoothstep(a - e, a + e, v) * (1.0 - smoothstep(b - e, b + e, v)); }
      void main(){ vec3 N = normalize(vN), V = normalize(vV);
        float f = pow(1.0 - abs(dot(N, V)), 2.2);
        float l = max(dot(N, normalize(vec3(.35,.55,.85))), 0.0); l = l * l * .9 + l * .1;
        float d = abs(fract(vY / 5.0) - .5), w = fwidth(vY / 5.0);
        float line = smoothstep(.5 - w * 1.5, .5, d);
        vec3 c = mix(uDeep, uMid, l) + uRim * f * 1.25 + uLine * line * .06;
        c = mix(c, vec3(.03,.035,.05) + vec3(.1,.11,.14) * l + uRim * f * .55, max(band(vHX.x, .375, .556) * (1.0 - band(vHX.y, 2.0, 99.0)), uBra * band(vHX.x, .642, .768) * (1.0 - band(vHX.y, 1.5, 99.0)))); // đồ tập màu đen: quần short, nữ thêm áo bra
        gl_FragColor = vec4(c, 1.0); }`,
  });
  const mesh = new Mesh(geo, mat), scene = new Scene(); scene.add(mesh);
  const cam = new PerspectiveCamera(20, 1, 1, 2000);
  const ren = new WebGLRenderer({ antialias: true, alpha: true }); ren.setPixelRatio(Math.min(2, devicePixelRatio));
  box.append(ren.domElement); ren.domElement.className = 'bf-cv';
  ren.domElement.setAttribute('role', 'img'); ren.domElement.setAttribute('aria-label', 'Người 3D theo chỉ số đã nhập, kéo để xoay');

  let A, Bp, t = 0, cur = null, from = null, tw = 0, tws = 0, H = 170;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const show = (P) => {
    pos.array.set(P); pos.needsUpdate = true; geo.computeVertexNormals();
    let top = 0; for (let v = 1; v < P.length; v += 3) top = Math.max(top, P[v]); H = top;
  };
  const mixP = (X, Y, k) => { const o = new Float32Array(X.length); for (let i = 0; i < X.length; i++) o[i] = X[i] + (Y[i] - X[i]) * k; return o; };
  const fit = () => {
    const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return;
    ren.setSize(w, h, false); cam.aspect = w / h;
    const need = (H * 1.12) / (2 * Math.tan((cam.fov * Math.PI) / 360));
    cam.position.set(0, H * 0.52, Math.max(need, need / cam.aspect * 0.55)); cam.lookAt(0, H * 0.5, 0); cam.updateProjectionMatrix();
  };
  new ResizeObserver(fit).observe(box);

  // Xoay: kéo ngang; không chạm thì tự quay chậm (tắt khi giảm chuyển động)
  let rot = 0.5, drag = null, idle = 0, last = performance.now(), vis = true, raf = 0;
  const cv = ren.domElement;
  cv.addEventListener('pointerdown', (e) => { drag = e.clientX; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', (e) => { if (drag === null) return; rot += (e.clientX - drag) * 0.012; drag = e.clientX; idle = 0; kick(); });
  const end = () => { drag = null; idle = 0; }; cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
  new IntersectionObserver(([e]) => { vis = e.isIntersecting; if (vis) kick(); }).observe(box);
  function frame(now) {
    raf = 0; const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (from) { const k = Math.min(1, (now - tws) / 450), e = 1 - (1 - k) ** 3; show(mixP(from, mixP(A, Bp, t), e)); if (k >= 1) from = null; }
    if (drag === null && !reduce) { idle += dt; if (idle > 2.5) rot += dt * 0.35; }
    mesh.rotation.y = rot; fit(); ren.render(scene, cam);
    if (vis && (from || (!reduce && drag === null) || drag !== null)) raf = requestAnimationFrame(frame);
  }
  const kick = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };

  return {
    // Đặt dáng hiện tại M và mục tiêu G; tween từ hình đang hiện sang hình mới
    set(M, G) {
      const prev = cur; mat.uniforms.uBra.value = M.nu ? 1 : 0; A = shape(M); Bp = G ? shape(G) : A;
      cur = mixP(A, Bp, t);
      if (prev && !reduce) { from = prev; tws = performance.now(); } else show(cur);
      kick();
    },
    // Vị trí trên thanh Hôm nay → Mục tiêu (0..1), không tween
    at(v) { t = v; if (!A) return; cur = mixP(A, Bp, t); from = null; show(cur); kick(); },
  };
}
