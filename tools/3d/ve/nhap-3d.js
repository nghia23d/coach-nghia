// Đồ nghề, không nằm trong web: bản người 3D xoay được mà trang từng dùng (tới 23/12/2026), giờ chỉ để khung.mjs dựng bản nháp hai góc chếch cho AI vẽ.
// Phần nhìn: nhân vật vẽ bằng AI, mỗi dáng mẫu sáu ảnh quanh người (KHUNG.duoi; file ở tranh/, cách làm ở tools/3d/ve/README.md). Phần dáng, số đo: lưới 3D tính ở body-shape.js.
// Ảnh được vẽ đè đúng lên khung 3D của dáng mẫu nên chiếu ngược ảnh lên lưới là khớp từng điểm. Đổi số đo thì lưới co giãn, ảnh co giãn theo; ở giữa các dáng mẫu thì pha vài ảnh gần nhất.
// Người nghỉ ở những góc đã vẽ (NGHI): hiện đúng y ảnh. Xoay đi hoặc phóng gần thì chuyển sang tấm da liền quanh người (*-da.webp) ghép sẵn từ mọi ảnh, nên góc nào cũng sạch; dừng lại thì ảnh vẽ của góc đó hiện dần lên.
import { WebGLRenderer, Scene, PerspectiveCamera, BufferGeometry, BufferAttribute, Mesh, Group, Vector2, Vector3, Vector4, Color, MeshBasicMaterial, ShaderMaterial, TextureLoader, CylinderGeometry, TorusGeometry, PlaneGeometry, DoubleSide, BackSide, AdditiveBlending, DataTexture, RedFormat, FloatType, MathUtils } from 'three';
import { unpack, body, hull } from '../body-shape.js';
import { xepNhan, MAU, dangMau, mix } from '../../../src/scripts/body-figure.js';
import { KHUNG, BANG, datMay, goDau, vungCo, chieu, doSau, huongMem } from '../body-view.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
const B = (document.documentElement.dataset.base || '').replace(/\/$/, '');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

const V = `?v=${import.meta.env.PUBLIC_BUILD}`; // gói và ảnh phải cùng bản với code này, không lấy bản cũ trong bộ nhớ đệm
// Mỗi giới một gói lưới ~0,5 MB, mỗi ảnh vẽ ~70 KB, chỉ tải khi cần (máy chủ có thể đã giải nén sẵn)
const packs = {};
const load = (sex) => (packs[sex] ||= fetch(`${B}/tools/3d/nguoi-${sex}.bin.gz${V}`).then(async (r) => {
  if (!r.ok) throw new Error(`nguoi-${sex}: ${r.status}`);
  let buf = new Uint8Array(await r.arrayBuffer());
  if (buf[0] === 0x1f && buf[1] === 0x8b) buf = new Uint8Array(await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  return person(body(unpack(buf)), sex);
}).catch((e) => { delete packs[sex]; throw e; }));

const NGHI = KHUNG.goc, DUOI = [...KHUNG.duoi, '-da'], TAMDA = NGHI.length; // các góc nghỉ và đuôi tên ảnh ở góc đó; ảnh cuối là tấm da

const uT = { value: 0 }, uTho = { value: 0 }, uNguc = { value: 1.2 }, uDau = { value: new Vector4() }, uGia = { value: 0 }; // uT: 0 = hôm nay, 1 = mục tiêu; uTho: nhịp thở (m) quanh độ cao uNguc; uDau: đầu ngoái (góc, cổ từ độ cao y tới z thì ngoái dần, trục w); uGia: 1 = đang dùng tóc người lớn tuổi
// uGan = 1 ở góc nghỉ: hiện đúng y ảnh vẽ, lưới phồng ra aF.x mét cho đủ chỗ hiện tóc, mép áo của ảnh (ngoài viền người thì ảnh trong suốt). aF.y: 0 người, tóc 1 trở lên. Nam có hai lưới tóc (1 trẻ, 2 lớn tuổi), lúc xoay thì thu lưới không dùng vào trong đầu.
// u0–u3: đỉnh nằm ở đâu trên ảnh ở góc nghỉ gần nhất của bốn dáng (x, y), cách máy quay lúc vẽ bao xa (z, m), nhìn thẳng tới đâu (w)
const VS = `attribute vec3 aP, aN; attribute vec2 aF; attribute vec4 u0, u1, u2, u3; uniform float uT, uTho, uNguc, uGan, uGia; uniform vec4 uDau; varying vec4 vA, vB, vC, vD; varying vec2 vU; varying vec3 vN, vV, vW, vK; varying float vR, vH, vO;
  void main() { vec3 n = normalize(mix(normal, aN, uT)), p = mix(position, aP, uT); p += n * (aF.x * smoothstep(.6, .95, uGan) + uTho * exp(-pow((p.y - uNguc) * 9.0, 2.0)));
    p = mix(p, vec3(0.0, uDau.z + .08, uDau.w), (1.0 - uGan) * step(.5, aF.y) * abs(uGia - step(1.5, aF.y)));
    vO = 1.0 - .7 * smoothstep(-.35, .75, max(-n.x * sign(p.x), abs(n.x) * smoothstep(.07, .03, abs(p.x)))) * (1.0 - smoothstep(.06, .16, abs(p.x))) * smoothstep(.70, .62, p.y / uNguc) * mix(.4, 1.0, smoothstep(.3, .5, p.y / uNguc)); float co = smoothstep(uDau.y, uDau.z, p.y), a = uDau.x * co; vec3 k = normalize(mix(n, normalize(vec3(p.x, (p.y - uDau.z - .12) * .5, p.z - uDau.w - .015)), co * .85)); mat2 q = mat2(cos(a), -sin(a), sin(a), cos(a)); p.xz = q * (p.xz - vec2(0.0, uDau.w)) + vec2(0.0, uDau.w); n.xz = q * n.xz; k.xz = q * k.xz; vK = normalMatrix * k;
    vec4 m = modelViewMatrix * vec4(p, 1.0); vW = (modelMatrix * vec4(p, 1.0)).xyz; vN = normalMatrix * n; vV = -m.xyz; gl_Position = projectionMatrix * m; vR = aF.x > .01 ? -.4 : 1.0 - smoothstep(uDau.y, uDau.z, position.y); vA = u0; vB = u1; vC = u2; vD = u3; vU = uv; vH = p.y / uNguc; }`;
// t, uW: ảnh vẽ của bốn dáng gần nhất và phần của từng dáng (nửa trái là màu, nửa phải là độ trong); s, uS: tấm da; uDa: tấm da tải xong chưa. Tấm da không có viền sáng xanh quanh người như ảnh vẽ nên thêm ở mép, trừ mặt (vR).
// thay: so độ sâu của điểm với bảng độ sâu của ảnh (z0–z3). Người đang xem khác dáng mẫu nên có chỗ ảnh không thấy (hông sau cánh tay): chỗ đó lấy da
const LOP = (lot, i, u) => `if (uW[${i}] > 0.0) { vec4 a = anh(t${i}, ${u}.xy); float q = uW[${i}] * ${lot ? 'uGan' : `(uGan < 1.0 ? mix(min(1.0 - vR, 1.0) * smoothstep(.9, 1.0, texture2D(t${i}, ${u}.xy * vec2(.5, 1.0) + vec2(.5, 0.0), 3.5).g), 1.0, uGan) : 1.0) * thay(z${i}, ${u})`}; c += a * uW[${i}]; g += a.rgb * q; k += q; }`;
// Đèn sân khấu ở trên cao: chân tối dần, bàn chân hắt ánh xanh của mặt bục. guong: bản lật ngược soi trên mặt bục, mờ dần theo độ cao, chỉ hiện trong lòng bục
const DA = (guong, lot) => new ShaderMaterial({ transparent: true, uniforms: { uT, uTho, uNguc, uDau, uGia, uGan: { value: 1 }, uMau: { value: 1 }, uDa: { value: 0 }, uW: { value: new Vector4(1, 0, 0, 0) }, uS: { value: new Vector4() }, ...Object.fromEntries(['t0', 't1', 't2', 't3', 's0', 's1', 's2', 's3', 'z0', 'z1', 'z2', 'z3'].map((k) => [k, { value: null }])) }, vertexShader: VS,
  fragmentShader: `uniform sampler2D t0, t1, t2, t3, s0, s1, s2, s3; uniform highp sampler2D z0, z1, z2, z3; uniform vec4 uW, uS; uniform float uGan, uMau, uDa; varying vec4 vA, vB, vC, vD; varying vec2 vU; varying vec3 vN, vV, vW, vK; varying float vR, vH, vO;
  vec3 ro(sampler2D t, vec2 u) { const vec3 L = vec3(.3, .59, .11); vec3 a = texture2D(t, u).rgb; float x = log2((dot(a, L) + .03) / (dot(texture2D(t, u, 4.0).rgb, L) + .03)); return a * exp2(x * .95 * exp(-7.0 * x * x) * max(vR, 0.0)); }
  vec4 anh(sampler2D t, vec2 u) { u.x = clamp(u.x, .012, .988) * .5; return vec4(ro(t, u), texture2D(t, u + vec2(.5, 0.0)).g); }
  float thay(highp sampler2D z, vec4 u) { vec2 o = 1.4 / vec2(${BANG.join('.0, ')}.0); float xa = max(max(texture2D(z, u.xy + vec2(o.x, 0.0)).r, texture2D(z, u.xy - vec2(o.x, 0.0)).r), max(texture2D(z, u.xy + vec2(0.0, o.y)).r, texture2D(z, u.xy - vec2(0.0, o.y)).r));
    float dau = step(vR, .01); return mix(u.w, 1.0, dau * uGan) * (1.0 - smoothstep(0.0, .01, u.z + dau * (1.0 - uGan) * (vR < 0.0 ? .02 : .045) - xa)); }
  void main() { vec4 c = vec4(0.0); vec3 g = vec3(0.0), d = vec3(0.0); float k = 0.0;
    if (uMau > 0.0 || uDa < 1.0) { ${['vA', 'vB', 'vC', 'vD'].map((u, i) => LOP(lot, i, u)).join(' ')} } c.a = mix(1.0, c.a, smoothstep(.6, .95, uGan));
    if (uDa > 0.0) { if (uS.x > 0.0) d += ro(s0, vU) * uS.x; if (uS.y > 0.0) d += ro(s1, vU) * uS.y; if (uS.z > 0.0) d += ro(s2, vU) * uS.z; if (uS.w > 0.0) d += ro(s3, vU) * uS.w;
      d += vec3(.04, .08, .19) * max(vR, 0.0) * pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 3.5); c.rgb = mix(c.rgb, mix(d, g / max(k, .001), smoothstep(0.0, .9, k) * uMau), uDa); }
    vec3 n = normalize(${lot ? '-' : ''}vN), v = normalize(vV); float sang = smoothstep(-.45, .95, dot(normalize(${lot ? '-' : ''}vK), normalize(vec3(-.55, .55, .63)))) * vO, mep = pow(1.0 - max(dot(n, v), 0.0), 2.5) * mix(.4, 1.0, vR);
    c.rgb = c.rgb * mix(vec3(.46, .48, .62), vec3(1.10, 1.07, 1.03), sang) + vec3(.17, .32, .80) * mep * (smoothstep(0.0, .8, n.x) * smoothstep(.01, .09, vW.x) * .85 + smoothstep(.2, .9, -n.x) * smoothstep(-.01, -.09, vW.x) * .22);
    c.rgb = c.rgb * mix(vec3(.78, .82, .92), vec3(1.0), smoothstep(0.0, .62, vH)) + vec3(.0, .025, .10) * (1.0 - smoothstep(0.0, .16, vH));
    ${guong ? 'vec3 h = cameraPosition + (vW - cameraPosition) * (cameraPosition.y / (cameraPosition.y - vW.y)); c.a *= .42 * (1.0 - smoothstep(0.0, .3, -vW.y)) * (1.0 - smoothstep(.57, .61, length(h.xz))); c.rgb = mix(c.rgb, vec3(.14, .24, .62), .4);' : ''}
    if (c.a < .02) discard; gl_FragColor = c; }` });

// Quầng xanh của dáng hôm nay: vẽ trước, thân người vẽ đè lên sau nên chỉ còn lộ phần đã nhỏ đi
const uA = { value: 0 }, AURA = () => new ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: AdditiveBlending, uniforms: { uT: { value: 0 }, uGan: { value: 0 }, uTho, uNguc, uDau, uGia, uA }, vertexShader: VS, fragmentShader: 'uniform float uA; varying vec3 vN, vV; varying float vR; void main() { gl_FragColor = vec4(.25, .47, 1.0, uA * smoothstep(.4, 1.0, vR) * (.20 + .62 * pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 1.4))); }' });

// Thước dây: vạch mỗi 1 cm đúng theo chu vi thật; dời gần mắt 3 cm khi so độ sâu để không chìm vào vải, tay che phía trước vẫn che
const TAPE = () => new ShaderMaterial({ side: DoubleSide, uniforms: { uL: { value: 1 }, uW: { value: 0 } },
  vertexShader: 'attribute vec2 aU; varying vec2 vU; varying float vS; uniform float uL; void main() { vU = vec2(aU.x * uL, aU.y); vec4 mv = modelViewMatrix * vec4(position, 1.0); vS = normalize(normalMatrix * normal).z; gl_Position = projectionMatrix * mv; vec4 c = projectionMatrix * (mv + vec4(0.0, 0.0, 0.03, 0.0)); gl_Position.z = c.z / c.w * gl_Position.w; }',
  fragmentShader: `varying vec2 vU; varying float vS; uniform float uL, uW; void main() { if (vU.x > uL * uW) discard; float f = fwidth(vU.x), d = abs(fract(vU.x + .5) - .5), k = floor(vU.x + .5), len = mod(k, 10.0) < .5 ? .95 : mod(k, 5.0) < .5 ? .62 : .36;
    float t = (1.0 - smoothstep(.07 - f * .5, .07 + f * .5, d)) * step(vU.y, len) * (1.0 - smoothstep(.25, .5, f)); vec3 c = mix(vec3(.96, .97, 1.0), vec3(.09, .15, .50), t); c = mix(c, vec3(.27, .49, 1.0), step(uL * uW - 1.6, vU.x) + step(.93, vU.y) * .8); gl_FragColor = vec4(c * (.62 + .38 * abs(vS)), 1.0); }` });

// Bóng mờ quanh hai bàn chân cho người đứng hẳn trên bục. uC: tâm hai bàn chân (x, -z)
const BONGCHAN = (uC) => new ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uC }, vertexShader: 'varying vec2 vP; void main() { vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: 'varying vec2 vP; uniform vec2 uC[2]; void main() { float a = 0.0; for (int i = 0; i < 2; i++) { vec2 d = vP - uC[i]; d.x += d.y * sign(uC[i].x) * .22; a = max(a, .72 * exp(-dot(d * d, vec2(170.0, 38.0))) + .28 * exp(-dot(d * d, vec2(26.0, 14.0)))); } gl_FragColor = vec4(0.0, .004, .04, .92 * a); }' });
const tamChan = (P) => [1, -1].map((s) => { let x = 0, z = 0, n = 0; for (let i = 0; i < P.length; i += 3) if (P[i + 1] < 0.02 && P[i] * s > 0) { x += P[i]; z += P[i + 2]; n++; } return new Vector2(x / n, -z / n); });


// Ảnh vẽ nào giống dáng M: đặt mọi dáng lên mặt phẳng (khối mỡ, khối nạc) rồi lấy theo khoảng cách. Người lớn tuổi có bộ ảnh riêng, từ 42 tới 72 tuổi thì pha dần
const cho = (M) => { const h = (M.cm / 100) ** 2, mo = (M.kg * M.bf) / 100 / h; return [Math.log(mo + 3) * 8, M.kg / h - mo]; };

const trungBinh = (R, [a, len]) => { let s = 0; for (let i = a; i < a + len; i++) s += R[i * 3 + 1] / len; return s; }; // độ cao của một vòng đo trên dáng gốc (cm)

// Dựng một người: solve(số đo) → dáng, put(k, dáng) đổ dáng vào vị trí k (0 hôm nay, 1 mục tiêu)
function person(b, sex) {
  const { faces, nhom } = b, loai = b.nen().nhom, root = new Group(), g = new BufferGeometry(), at = (ten, size, arr) => g.setAttribute(ten, new BufferAttribute(arr || new Float32Array(n * size), size)), toc = [nhom[4], nhom[5]], het = nhom[2][0] + nhom[2][1];
  const dung = [...faces.subarray(0, het), ...toc.flatMap(([a, len]) => [...faces.subarray(a, a + len)])], n = loai.length; // chân mày, lông mi đã có trong ảnh nên gói lưới không còn
  const F = new Float32Array(n * 2), hai = toc.every(([, len]) => len), goc0 = b.nen().goc, coY = trungBinh(b.get('r.goc'), b.meta.vong.neck); for (let i = 0; i < n; i++) F[i * 2] = lerp(0.006, 0.001, MathUtils.smoothstep(goc0[i * 3 + 1], coY - 2, coY + 3)); // mặt không phồng: mũi, mí mắt nhỏ quá, phồng là méo
  toc.forEach(([a, len], k) => { for (const i of faces.subarray(a, a + len)) F.set([0.014, hai ? k + 1 : 0], i * 2); });
  for (const k of ['position', 'aP', 'normal', 'aN']) at(k, 3); at('aF', 2, F); at('uv', 2, b.trai(b.get('d.uv'), 2)); for (const k of ['u0', 'u1', 'u2', 'u3']) at(k, 4); g.setIndex(dung);
  // lot: vẽ thêm mặt trong ra sau cùng, lấp khe nhỏ giữa vải và da, giữa các lọn tóc
  const da = DA(), than = new Mesh(g, da), lot = Object.assign(new Mesh(g, Object.assign(DA(false, true), { uniforms: da.uniforms, side: BackSide })), { renderOrder: 1 }), aura = Object.assign(new Mesh(g, AURA()), { renderOrder: -1, visible: false }); for (const m of [aura, than, lot]) { m.frustumCulled = false; root.add(m); }
  // Cẳng chân, bàn chân soi trên mặt bục: cùng lưới, chỉ lấy những mặt thấp hơn 32 cm rồi lật xuống dưới
  const soi = Object.assign(new BufferGeometry(), { attributes: g.attributes }), guong = new Mesh(soi, Object.assign(DA(true), { uniforms: da.uniforms })); soi.setIndex([...faces.subarray(nhom[0][0], nhom[0][0] + nhom[0][1])].filter((_, i, L) => goc0[L[i - (i % 3)] * 3 + 1] < 32)); guong.scale.y = -1; guong.renderOrder = -3; guong.frustumCulled = false; root.add(guong);

  const uC = { value: [new Vector2(), new Vector2()] }, bong = new Mesh(new PlaneGeometry(1.2, 1.1), BONGCHAN(uC)); bong.rotation.x = -Math.PI / 2; bong.position.y = 0.0015; bong.renderOrder = -2; root.add(bong);
  bong.onBeforeRender = () => uC.value.forEach((c, i) => c.lerpVectors(slot[0].chan[i], slot[1].chan[i], uT.value));

  const slot = [], solve = (M) => { const { P, N, rings, co } = b.dung(M); return { P, N, M, co, chan: tamChan(P), rings: Object.fromEntries(LAB.map(([k]) => [k, rings[k].pts])) }; };
  const put = (k, D) => { slot[k] = D; const { position, aP, normal, aN } = g.attributes, [p, q] = k ? [aP, aN] : [position, normal]; p.array.set(D.P); q.array.set(D.N); p.needsUpdate = q.needsUpdate = true; };
  const pha = (A, C, t) => { if (!t) return A; const o = new Float32Array(A.length); for (let i = 0; i < o.length; i++) o[i] = A[i] + (C[i] - A[i]) * t; return o; };
  const blend = (A, C, t) => (!t || A === C ? A : { P: pha(A.P, C.P, t), N: pha(A.N, C.N, t), co: pha(A.co, C.co, t), chan: C.chan, rings: Object.fromEntries(Object.keys(A.rings).map((k) => [k, pha(A.rings[k], C.rings[k], t)])), M: { ...C.M, cm: lerp(A.M.cm, C.M.cm, t) } }); // dáng ở giữa A và C, để chuyển mượt từ dáng đang thấy
  const M4 = root.matrixWorld, v = new Vector3(), vong = (k, t) => pha(slot[0].rings[k], slot[1].rings[k], t), ring = (k, t) => { const o = vong(k, t).slice(), d = uDau.value; for (let i = 0; i < o.length; i += 3) { v.fromArray(o, i); const a = d.x * MathUtils.smoothstep(v.y, d.y, d.z), z = v.z - d.w; v.set(v.x * Math.cos(a) + z * Math.sin(a), v.y, d.w + z * Math.cos(a) - v.x * Math.sin(a)).applyMatrix4(M4).toArray(o, i); } return o; }; // vòng đo k ở góc xoay hiện tại, vòng cổ ngoái theo đầu

  // Quanh điểm (x, y) của ảnh chừng 1 cm có thứ gì gần máy quay hơn độ sâu s không
  const satMep = (Z, x, y, s) => { for (let k = 0; k < 12; k++) { const a = (k * Math.PI) / 6, l = k % 3 ? 2.6 : 1.3; if (Z[clamp((y * BANG[1] + l * Math.sin(a)) | 0, 0, BANG[1] - 1) * BANG[0] + clamp((x * BANG[0] + l * Math.cos(a)) | 0, 0, BANG[0] - 1)] < s) return true; } return false; };
  // Chỗ của từng đỉnh trên ảnh vẽ ở góc nghỉ q và bảng độ sâu của ảnh: chiếu dáng mẫu (phồng như ở GPU) qua đúng máy quay lúc dựng khung. Tóc dễ dãi thêm 3 cm, mặt 6 cm (mũi che khoé mắt bên kia)
  const choAnh = (e, q) => { e.D ||= (() => { const D = b.dung(e.M, true), P = D.P.slice(); for (let i = 0; i < P.length; i++) P[i] += D.N[i] * F[((i / 3) | 0) * 2]; return { ...D, P, dai: Float32Array.from(loai, (k, i) => (k > 3 ? 0.03 : P[i * 3 + 1] > D.co[0] ? 0.06 : 0)) }; })(); const C = chieu({ ...e.D, N: (e.D.mem ||= huongMem(e.D, loai)) }, q), o = new Float32Array(n * 4), Z = doSau(C, dung), sau = new DataTexture(Z, ...BANG, RedFormat, FloatType), H = e.M.cm / 100, mat = e.D.co[0] - 0.008 * H; sau.needsUpdate = true; for (let i = 0; i < n; i++) { const [x, y] = [C.u[i * 2], C.u[i * 2 + 1]], doc = Math.sqrt(1 / Math.max(C.nghieng[i] ** 2, 0.04) - 1), s = C.sau[i] - e.D.dai[i], h = e.D.P[i * 3 + 1]; o.set([x, y, s - 0.012 - 0.006 * doc, loai[i] > 3 || h > mat ? MathUtils.smoothstep(C.nghieng[i], 0.15, 0.5) : +(h < 0.36 * H || !satMep(Z, x, y, s - (loai[i] === 1 ? 0.018 : 0.05) - 0.02 * doc))], i * 4); } return { u: new BufferAttribute(o, 4), sau }; };
  const ve = MAU[sex].map((m) => { const M = dangMau(sex, m, KHUNG.cm[sex]); return { ten: m[0], M, cho: cho(M), gia: M.age > 60, uv: [], mat: DUOI.map(() => ({ tai: null, anh: null, co: 0, dung: 0 })) }; });
  // Trọng số của từng ảnh cho dáng M
  const can = (M) => { const [x, y] = cho(M), a = MathUtils.smoothstep(M.age || 30, 42, 72), w = ve.map((e) => 1 / ((e.cho[0] - x) ** 2 + (e.cho[1] - y) ** 2 + 0.03) ** 2), S = [0, 0]; ve.forEach((e, i) => { S[+e.gia] += w[i]; }); return w.map((q, i) => (q / S[+ve[i].gia]) * (ve[i].gia ? a : 1 - a)); };
  // Tải ảnh k (góc nghỉ thứ k, TAMDA: tấm da) của dáng e. nang: những dáng đủ nặng để phải tải
  let luot = 0; const nang = (W) => { const hi = Math.max(...W); return ve.filter((e, i) => W[i] > hi * 0.12); };
  const tai = (e, k, ren) => (e.mat[k].tai ||= new TextureLoader().loadAsync(`${B}/tools/3d/ve/tranh/${sex}-${e.ten}${DUOI[k]}.webp${V}`).then(async (t) => { await t.image.decode?.(); Object.assign(t, { flipY: false, anisotropy: 4 }); ren.initTexture(t); Object.assign(e.mat[k], { anh: t, tren: true, dung: luot }); }).catch((loi) => { e.mat[k].tai = null; throw loi; }));
  // Bốn dáng nặng nhất trong các dáng đã có ảnh k; trừ đi mức của dáng thứ năm để lúc đổi chỗ không bị nhảy. du: đã có ảnh của bao nhiêu phần các dáng phải tải
  const bon = (W, k) => {
    const L = ve.map((e, i) => [W[i] * e.mat[k].co, e]).sort((p, q) => q[0] - p[0]), w = L.slice(0, 4).map(([v]) => v - L[4][0]), s = w.reduce((p, v) => p + v, 0), co = (f) => nang(W).reduce((p, e) => p + (f(e) ? W[ve.indexOf(e)] : 0), 0);
    return { ds: L.slice(0, 4).map(([, e], i) => (w[i] > 0.004 * s ? [e, w[i] / s] : [L[0][1], 0])), du: s && co((e) => e.mat[k].co) / co(() => 1) };
  };
  // Chọn ảnh cho khung hình này. dt: ảnh vừa tải xong hiện dần; q: góc nghỉ gần nhất, lech: đang lệch góc đó bao nhiêu, phong: đang phóng gần tới đâu (máy quay lệch chỗ lúc vẽ nên viền ảnh không còn khớp). san: ảnh của từng góc và tấm da đã dùng được chưa (0–1)
  const san = DUOI.map((_, k) => +!k); let truoc = 0;
  const to = (W, dt, q, lech, phong, dau) => {
    let lo = false, mau = 1 - MathUtils.smoothstep(lech, 0.02, 0.13); luot++; const M = ve.flatMap((e) => e.mat).filter((m) => m.anh), U = da.uniforms, dan = (i, du) => { const v = clamp(san[i] + (du > 0.5 ? dt : -dt) / 0.25, 0, 1); lo ||= v > 0 && v < 1; return (san[i] = v); };
    for (const m of M) if (m.co < 1) { m.co = Math.min(1, m.co + dt / 0.25); lo = true; }
    const D = bon(W, TAMDA), d = dan(TAMDA, D.du); let A = bon(W, q); if (A.du) { const k = 1 - d * (1 - dan(q, A.du)); mau *= k; dau *= k; truoc = q; } else { q = truoc; mau = dau = 0; A = bon(W, q); } if (!A.du) return lo; // chưa có ảnh góc này thì dùng tấm da, chưa có cả tấm da thì tạm kéo ảnh góc trước
    const dat = (ten, L, k) => L.forEach(([e, w], i) => { U[`${ten}${i}`].value = e.mat[k].anh; e.mat[k].dung = luot; e.mat[k].tren = true; U[ten === 't' ? 'uW' : 'uS'].value.setComponent(i, w); }); dat('t', A.ds, q); if (D.du) dat('s', D.ds, TAMDA);
    A.ds.forEach(([e], i) => { const x = (e.uv[q] ||= choAnh(e, q)); g.setAttribute(`u${i}`, x.u); U[`z${i}`].value = x.sau; }); U.uGan.value = mau * (1 - phong); U.uMau.value = Math.max(U.uGan.value, dau); U.uDa.value = d; uGia.value = +(W.reduce((s, v, i) => s + v * ve[i].gia, 0) > 0.5);
    const L = M.filter((m) => m.tren); if (L.length > 12) { const m = L.reduce((p, r) => (r.dung < p.dung ? r : p)); m.anh.dispose(); m.tren = false; } // máy yếu: GPU chỉ giữ 12 ảnh dùng gần nhất, cần lại thì three.js tự đưa lên
    return lo;
  };
  const bang = (W, q) => ve.reduce((m, e, i) => (e.uv[q] && !(W[i] < W[ve.indexOf(m)]) ? e : m), null)?.uv[q].sau.image.data; // bảng độ sâu ở góc q của dáng nặng nhất
  return { root, aura, slot, solve, put, blend, vong, ring, bang, ve, can, nang, tai, to, san };
}

// Dải thước dây quanh một vòng: nội suy đều theo chiều dài, là phẳng nhẹ, nhô khỏi da 3 mm
const SEG = 144;
function tapeMesh() {
  const g = new BufferGeometry(), n = (SEG + 1) * 2, U = new Float32Array(n * 2), I = []; for (let i = 0; i <= SEG; i++) { U.set([i / SEG, 0, i / SEG, 1], i * 4); if (i < SEG) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
  for (const k of ['position', 'normal']) g.setAttribute(k, new BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('aU', new BufferAttribute(U, 2)); g.setIndex(I);
  const m = new Mesh(g, TAPE()); m.frustumCulled = false; m.visible = false; m.renderOrder = 3;
  m.wrap = (P, wide) => {
    const { pts, n: nn, c } = hull(P), q = pts.map((p) => new Vector3(P[p[2] * 3], P[p[2] * 3 + 1], P[p[2] * 3 + 2])), L = [0], N = new Vector3(...nn), O = new Vector3(...c); if (N.y < 0) N.negate(); const up = new Vector3();
    for (let i = 0; i < q.length; i++) L.push(L[i] + q[i].distanceTo(q[(i + 1) % q.length])); const total = L.at(-1); let R = [];
    for (let i = 0, j = 0; i < SEG; i++) { const s = (total * i) / SEG; while (L[j + 1] < s) j++; R.push(q[j].clone().lerp(q[(j + 1) % q.length], (s - L[j]) / (L[j + 1] - L[j] || 1))); }
    for (let k = 0; k < 6; k++) R = R.map((p, i) => p.clone().multiplyScalar(0.5).addScaledVector(R[(i + 1) % SEG], 0.25).addScaledVector(R[(i + SEG - 1) % SEG], 0.25));
    let st = 0; R.forEach((p, i) => { if (p.z > R[st].z) st = i; }); const p = g.attributes.position.array, o = g.attributes.normal.array, dir = Math.sign(up.copy(R[(st + 1) % SEG]).sub(R[st]).x) || 1; // bắt đầu quấn từ phía trước
    for (let i = 0; i <= SEG; i++) { const a = (((st + i * dir) % SEG) + SEG) % SEG, out = R[(a + 1) % SEG].clone().sub(R[(a + SEG - 1) % SEG]).cross(N).normalize(); if (out.dot(up.copy(R[a]).sub(O)) < 0) out.negate(); for (const [h, k] of [[-1, 0], [1, 1]]) { up.copy(R[a]).addScaledVector(out, 0.003).addScaledVector(N, (h * wide) / 2).toArray(p, (i * 2 + k) * 3); out.toArray(o, (i * 2 + k) * 3); } }
    g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true; m.material.uniforms.uL.value = total * 100;
  };
  return m;
}

const LAB = [['neck', 'Cổ'], ['arm', 'Bắp tay'], ['chest', 'Ngực'], ['waist', 'Eo'], ['hip', 'Mông'], ['thigh', 'Đùi'], ['calf', 'Bắp chân']];
const n1 = (v) => (Math.round(v * 10) / 10).toLocaleString('vi-VN');

export async function mount3D(box) {
  const css = getComputedStyle(document.documentElement), accent = new Color().setStyle((css.getPropertyValue('--accent') || '#3B76FF').trim());
  const ren = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }), cv = ren.domElement;
  ren.setPixelRatio(Math.min(2, devicePixelRatio));
  box.append(cv); cv.className = 'bf-cv'; cv.tabIndex = 0; cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', 'Người theo chỉ số đã nhập. Kéo ngang hoặc bấm phím mũi tên để xoay');
  const scene = new Scene(), cam = new PerspectiveCamera(20, 1, 0.5, 30), home = cam.clone(), turn = new Group(), band = tapeMesh(); scene.add(turn, band);

  // Bục tròn với vành sáng
  const disc = new Mesh(new CylinderGeometry(0.62, 0.66, 0.06, 96), new ShaderMaterial({ vertexShader: 'varying vec3 vP; varying float vT; void main() { vP = position; vT = step(.9, normal.y); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec3 vP; varying float vT; void main() { float r = length(vP.xz) / .62; vec3 mat = mix(vec3(.17, .26, .58), vec3(.05, .09, .27), smoothstep(0.0, .95, r)) + vec3(.07, .10, .20) * exp(-pow((vP.x * .8 + vP.z + .12) * 3.2, 2.0)); gl_FragColor = vec4(mix(vec3(.04, .07, .22), mat, vT), 1.0); }' })); disc.material.depthWrite = false; disc.renderOrder = -10; disc.position.y = -0.03; scene.add(disc); // không ghi độ sâu để hình phản chiếu nằm dưới mặt bục vẫn hiện
  const halo = new Mesh(new TorusGeometry(0.625, 0.005, 8, 128), new MeshBasicMaterial({ color: accent.clone().lerp(new Color('#fff'), 0.12) })); halo.renderOrder = -9; halo.rotation.x = Math.PI / 2; halo.position.y = -0.002; scene.add(halo);

  // Lớp chữ trên hình: thước chiều cao bên trái, số đo từng vòng bên phải (bấm vào thì thước dây quấn đúng chỗ đo)
  const rule = document.createElement('div'); rule.className = 'bf-rule'; rule.innerHTML = `<svg aria-hidden="true"><g class="ax"></g>${LAB.map(([k]) => `<g class="ld" data-k="${k}"><path/><circle r="3"/></g>`).join('')}</svg><div class="bf-so" role="group" aria-label="Số đo các vòng, đơn vị cm">${LAB.map(([k, t]) => `<button type="button" data-k="${k}" aria-pressed="false"><span>${t}</span><b></b></button>`).join('')}</div><button type="button" class="bf-xoay" aria-label="Xoay người"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 11.5C20.5 9 16.7 7 12 7s-8.5 2-8.5 4.5S7.3 16 12 16h2M11.5 13l3 3-3 3"/></svg></button>`; box.append(rule);
  const axis = rule.querySelector('.ax'), svg = rule.firstChild, tag = Object.fromEntries(LAB.map(([k]) => [k, { btn: rule.querySelector(`button[data-k=${k}]`), num: rule.querySelector(`button[data-k=${k}] b`), line: rule.querySelector(`.ld[data-k=${k}] path`), dot: rule.querySelector(`.ld[data-k=${k}] circle`), y: 0 }]));

  let P = null, W0 = null, sex = '', H = 1.7, W = 0, HH = 0, rot = NGHI[0], spin = 0, intro = still ? 1 : 0, drag = null, nghi = null, moved = 0, luc = 0, raf = 0, last = 0, clock = 0, vis = true, t = 0, view = [0.5, 0], aimAt = [0.5, 0], sel = '', wrap = 0, tween = null, next = null, seq = 0, busy = 0, dirty = true, until = 0, gocTai = 0, gocCham = -1;
  // intro: màn chào, có đủ da thì người xoay nhẹ một nhịp rồi về chỗ cũ (0 → 1, 1 là xong)
  const lechGoc = (g) => Math.atan2(Math.sin(rot - g), Math.cos(rot - g)); // rot lệch góc g bao nhiêu, theo đường ngắn nhất
  const REST = 24000, kick = (ms = REST) => { until = Math.max(until, performance.now() + ms); if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  // Thả tay thì người tự xoay về góc nghỉ gần nhất
  const goc = () => NGHI.reduce((m, g, i) => (Math.abs(lechGoc(g)) < Math.abs(lechGoc(NGHI[m])) ? i : m), 0), veGoc = () => rot - lechGoc(NGHI[goc()]);
  // Ảnh nào đang dùng, và mặt được lấy ở ảnh đó tới đâu. Sát góc nghỉ thì là ảnh của góc đó; đang xoay thì thân dùng tấm da, còn mặt giữ ảnh trước hoặc ảnh chếch hợp hướng mặt nhất để lúc nào cũng nét và vẫn là một người
  const huong = (g) => { const a = Math.atan2(Math.sin(g), Math.cos(g)); return a + goDau(a); }, MAT = NGHI.flatMap((g, i) => (Math.cos(g) > 0.5 ? [[i, huong(g)]] : []));
  const chonAnh = () => {
    const k = goc(), d = Math.abs(lechGoc(NGHI[k])), truoc = Math.cos(NGHI[k]) > 0.5; if (d < 0.13) return [k, +truoc];
    const a = huong(rot), [[x, q], [y]] = MAT.map(([i, h]) => [Math.abs(a - h), i]).sort((m, n) => m[0] - n[0]); return [q, (1 - MathUtils.smoothstep(x, 0.48, 0.62)) * MathUtils.smoothstep((y - x) / (y + x), 0, 0.2) * (truoc ? 1 : MathUtils.smoothstep(d, 0.13, 0.26))];
  };
  const fit = () => {
    const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return false;
    if (w !== W || h !== HH) { ren.setSize(w, h, false); svg.setAttribute('viewBox', `0 0 ${w} ${h}`); W = w; HH = h; dirty = true; }
    const z = datMay(home, H, w / h), k = view[1], dx = w < 700 ? 0.05 : 0; datMay(cam, H, w / h); // màn hẹp: lúc phóng gần, hình dời sang trái để bàn tay không nằm dưới nhãn
    if (k) { cam.position.set(dx * k, H * lerp(0.55, view[0] + 0.03, k), lerp(z, z * 0.32, k)); cam.lookAt(dx * k, H * lerp(0.462, view[0], k), 0); cam.updateMatrixWorld(); }
    return true;
  };
  const px = (c, x, y, z) => { const v = new Vector3(x, y, z).project(c); return [((v.x + 1) * W) / 2, ((1 - v.y) * HH) / 2]; }, f1 = (v) => v.toFixed(1);
  // Vị trí chữ chỉ tính lại khi dáng, cỡ khung đổi (theo góc nhìn cả người); đường kẻ tới nhãn thì theo hình từng khung hình
  const place = () => {
    const x0 = Math.max(12, px(home, -0.62, 0, 0)[0] - 26), top = px(home, 0, H, 0)[1], y = (h) => px(home, 0, h, 0)[1]; let o = `<path d="M${f1(x0)} ${f1(top)}V${f1(y(0))}"/>`;
    for (let h = 0; h <= H * 100 - 3; h += 10) { const b = h % 50 === 0; o += `<path d="M${f1(x0)} ${f1(y(h / 100))}h${b ? 9 : 5}"/>${b && h && H * 100 - h > 7 ? `<text x="${f1(x0 + 14)}" y="${f1(y(h / 100) + 4)}">${h}</text>` : ''}`; }
    axis.innerHTML = o + `<path class="top" d="M${f1(x0 - 5)} ${f1(top)}h20"/><text class="top" x="${f1(x0 + 20)}" y="${f1(top + 5)}">${n1(H * 100)} cm</text>`;
    const gap = Math.min(matchMedia('(pointer: coarse)').matches ? 42 : 36, (HH - 20) / LAB.length), Y = LAB.map(([k]) => { const r = P.ring(k, uT.value); let s = 0; for (let i = 1; i < r.length; i += 3) s += r[i]; return px(home, 0, (s * 3) / r.length, 0)[1]; });
    const cho = xepNhan(Y, gap, matchMedia('(max-width: 999px)').matches ? 55 : gap / 2, HH - gap / 2); // màn nhỏ: chừa chỗ cho tiêu đề ở góc trên phải
    LAB.forEach(([k], i) => { tag[k].y = cho[i]; tag[k].w = tag[k].btn.offsetWidth; tag[k].btn.style.transform = `translateY(${f1(cho[i])}px) translateY(-50%)`; });
  };
  // Chấm nằm ở chỗ nhìn thấy được của vòng đo, không rơi lên cánh tay đang che; vòng khuất hẳn (tay, chân phía bên kia) thì không có chấm. Đường kẻ chéo tới nhãn nên hai chỗ sát nhau (ngực, bắp tay) không chồng lên nhau
  const thay = {}, chonCham = (q, co) => { const Z = P.bang(trong(), q); for (const [k] of LAB) { const r = P.vong(k, uT.value), n = r.length / 3, N = r.slice(); let x = 0, z = 0; for (let i = 0; i < n; i++) { x += r[i * 3] / n; z += r[i * 3 + 2] / n; } for (let i = 0; i < n; i++) { const a = r[i * 3] - x, c = r[i * 3 + 2] - z, l = Math.hypot(a, c); N.set([a / l, 0, c / l], i * 3); }
    const C = chieu({ P: r, N, M: { cm: H * 100 }, co }, q); thay[k] = Array.from({ length: n }, (_, i) => C.nghieng[i] > 0.25 && (!Z || C.sau[i] < Z[clamp(C.u[i * 2 + 1] * BANG[1] | 0, 0, BANG[1] - 1) * BANG[0] + clamp(C.u[i * 2] * BANG[0] | 0, 0, BANG[0] - 1)] + 0.03)); } };
  const lines = () => { for (const [k] of LAB) { const g = tag[k]; if (sel && sel !== k) continue; const r = P.ring(k, uT.value), L = thay[k].flatMap((v, i) => (v ? [i * 3] : [])); g.line.parentNode.classList.toggle('an', !L.length); if (!L.length) continue;
    const X = L.map((i) => r[i]), lo = Math.min(...X), to = lo + (Math.max(...X) - lo) * ({ neck: 0.72, chest: 0.66, hip: 0.85, thigh: 0.6 }[k] ?? 0.9), i = L.reduce((m, j) => (Math.abs(r[j] - to) < Math.abs(r[m] - to) ? j : m)), [x, y] = px(cam, r[i], r[i + 1], r[i + 2]);
    const xe = W - g.w - 6; g.line.setAttribute('d', `M${f1(x)} ${f1(y)}L${f1(Math.max(x, xe - 12))} ${f1(g.y)}H${f1(Math.max(x, xe))}`); g.dot.setAttribute('cx', f1(x)); g.dot.setAttribute('cy', f1(y)); } };
  // Ảnh vẽ đang hiện: theo dáng ở đúng vị trí thanh thời gian; đang chuyển dáng thì pha từ bộ ảnh cũ sang
  const denDau = () => { const [A, C] = goal(); return P.can(mix(A.M, C.M, t)); };
  const numbers = () => { const [A, C] = goal(), M = A.M, G = C.M; for (const [k] of LAB) { const v = lerp(M[k], G[k], t), real = M.real[k] && !t; tag[k].num.textContent = real ? n1(v) : `~${Math.round(v)}`; } };
  const goal = () => (tween ? tween.then : P.slot);

  const pick = (k) => { if (k === sel) return; sel = k || ''; wrap = still ? 1 : 0; rule.classList.toggle('sel', !!sel); for (const [q] of LAB) { tag[q].btn.setAttribute('aria-pressed', q === sel); rule.querySelector(`.ld[data-k=${q}]`).classList.toggle('on', q === sel); }
    if (sel && P) { const r = P.ring(sel, uT.value); let s = 0; for (let i = 1; i < r.length; i += 3) s += r[i]; aimAt = [(s * 3) / r.length / H, 0.6]; if (!thay[sel]?.some(Boolean)) { const g = rot - lechGoc(NGHI[0]); spin = 0; if (still) rot = g; else nghi = g; } } else aimAt = [aimAt[0], 0]; kick(); };
  rule.addEventListener('click', (e) => { const b = e.target.closest('button'), k = b?.dataset.k; if (k) pick(k === sel ? '' : k); else if (b) xoay(); });

  new ResizeObserver(() => kick()).observe(box);
  cv.addEventListener('pointerdown', (e) => { drag = e.clientX; moved = 0; spin = 0; nghi = null; intro = 1; taiThem(); cv.setPointerCapture(e.pointerId); kick(); });
  cv.addEventListener('pointermove', (e) => { if (drag !== null) { const d = (e.clientX - drag) * 0.011; rot += d; spin = d * 60; moved += Math.abs(e.clientX - drag); drag = e.clientX; luc = e.timeStamp; } kick(); });
  const end = (e) => { if (drag !== null && moved < 5 && e.type === 'pointerup') pick(''); if (drag !== null && moved >= 5) nghi = null; drag = null; if (still) { spin = 0; rot = veGoc(); } else spin = (e.timeStamp - luc < 80 && clamp(spin, -3, 3)) || 1e-6; }; cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
  cv.addEventListener('keydown', (e) => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (e.key === 'Escape') pick(''); if (d) { e.preventDefault(); xoay(d); } });
  // Xoay sang góc nghỉ kế tiếp theo chiều d
  const xoay = (d = 1) => { intro = 1; taiThem(); const a = nghi ?? rot, L = NGHI.map((g) => { const k = (a + 0.05 * d - g) / (2 * Math.PI); return g + 2 * Math.PI * (d > 0 ? Math.ceil(k) : Math.floor(k)); }), n = d > 0 ? Math.min(...L) : Math.max(...L); if (still) rot = n; else { nghi = n; spin = 0; } kick(); };
  new IntersectionObserver(([e]) => { vis = e.isIntersecting; if (vis) kick(); }).observe(box);

  // Dáng mới: lấy dáng đang thấy trên màn hình làm điểm đầu rồi chuyển dần sang dáng vừa tính
  function apply({ p, k, M, G }) {
    const A = p.solve(M), C = G ? p.solve(G) : A; if (P === p) W0 = trong(); else W0 = null;
    if (sex !== k || still || !P) { if (P && P !== p) turn.remove(P.root); P = p; sex = k; turn.add(p.root); p.put(0, A); p.put(1, C); tween = null; }
    else { const now = P.blend(P.slot[0], P.slot[1], uT.value); P.put(0, now); P.put(1, P.blend(A, C, t)); tween = { k: 0, then: [A, C] }; uT.value = 0; }
    H = M.cm / 100; numbers(); dirty = true; if (goc()) taiThem(); else setTimeout(taiThem, P.san[TAMDA] ? 1200 : 0);
  }
  const trong = () => { const W = denDau(); if (!tween || !W0) return W; return W.map((v, i) => lerp(W0[i], v, uT.value)); }; // trọng số các ảnh lúc này
  const settle = () => { P.put(0, tween.then[0]); P.put(1, tween.then[1]); tween = null; dirty = true; };

  function frame(now) {
    raf = 0; const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (next && now > busy) { const s = performance.now(); apply(next); next = null; busy = now + (performance.now() - s) * 1.6; } // máy yếu: chừa thời gian cho hình chạy giữa hai lần tính
    if (P) H = lerp(P.slot[0].M.cm, P.slot[1].M.cm, uT.value) / 100; // khung hình cao lên cùng lúc với người
    clock += dt; const e = Math.min(1, dt * 6), calm = clamp((until - now) / 2500, 0, 1);
    view = still ? [...aimAt] : view.map((v, i) => v + (aimAt[i] - v) * e);
    if (!P || !fit()) return;
    if (tween) { tween.k += dt / 0.42; if (tween.k >= 1) settle(); else uT.value = 1 - (1 - tween.k) ** 3; } if (!tween) uT.value = t;
    const du = P.san[TAMDA] > 0.5; if (du && intro < 1) { intro = Math.min(1, intro + dt / 2.6); rot = NGHI[0] - 0.62 * Math.sin(Math.PI * intro) ** 2; } else if (drag === null && (spin || nghi !== null)) { rot += spin * dt; spin *= Math.exp(-4 * dt); if (Math.abs(spin) < 0.6) { spin = 0; nghi ??= veGoc(); const d = nghi - rot; rot += d * Math.min(1, dt * 7); if (Math.abs(d) < 0.003) { rot = nghi; nghi = null; } } }
    if (!du) { const d = lechGoc(NGHI[goc()]); rot += clamp(d, -0.15, 0.15) - d; } // chưa tải xong da thì chỉ nhúc nhích được chút
    turn.rotation.y = rot; turn.updateMatrixWorld(); uTho.value = still ? 0 : 0.0022 * Math.sin(clock * 1.5) * calm; uNguc.value = H * 0.72;
    const [y, z] = P.slot[0].co.map((v, i) => lerp(v, P.slot[1].co[i], uT.value)); uDau.value.set(goDau(rot), ...vungCo(H, [y, z]));
    const [q, dau] = chonAnh(), lo = P.to(trong(), dt, q, Math.abs(lechGoc(NGHI[q])), MathUtils.smoothstep(view[1], 0.02, 0.2), dau); if (goc() !== gocTai) taiThem(); // quay sang góc khác thì tải ảnh góc đó
    uA.value = tween ? 0 : clamp(t * 4, 0, 1); P.aura.visible = uA.value > 0;
    if (sel) wrap = Math.min(1, wrap + dt / 0.6); band.visible = !!sel; if (sel) { band.wrap(P.ring(sel, uT.value), 0.02); band.material.uniforms.uW.value = 1 - (1 - wrap) ** 2; }
    const yen = Math.abs(lechGoc(NGHI[q])) < 0.02; rule.classList.toggle('quay', !yen); if (yen && (dirty || tween || q !== gocCham)) { chonCham(q, [y, z]); gocCham = q; } // đang xoay thì cất chấm và đường kẻ
    if (dirty || tween) { place(); dirty = false; } if (yen) lines(); ren.render(scene, cam);
    if (vis && (next || lo || tween || (du && intro < 1) || spin || nghi !== null || (!still && now < until) || (still && (wrap < 1 && sel)))) raf = requestAnimationFrame(frame);
  }
  // Tải ảnh ở góc đang đứng cho dáng hôm nay trước rồi mới hiện; ảnh trên đường tới mục tiêu tải sau, tới đâu hiện dần tới đó. Lúc rảnh tải tấm da; xoay gần tới góc nào mới tải ảnh góc đó
  const sauDo = (L) => L.forEach((x) => x.then(() => kick(), () => {})), lay = (p, X, k) => p.nang(p.can(X)).map((e) => p.tai(e, k, ren));
  const canAnh = (p, M, G) => { const k = goc(), can = lay(p, M, k); for (const q of G ? [0.25, 0.5, 0.75, 1] : []) for (const i of new Set([k, 0])) sauDo(lay(p, mix(M, G, q), i)); if (k) sauDo(lay(p, M, 0)); return P === p && p.ve.some((e) => e.mat[k].co) ? sauDo(can) : Promise.all(can); };
  const taiThem = () => { if (P) { const [A, C] = goal(); gocTai = goc(); for (const k of [TAMDA, gocTai]) for (const X of [mix(A.M, C.M, t), A.M, C.M]) sauDo(lay(P, X, k)); } };
  return {
    set(M, G) { const k = M.nu ? 'nu' : 'nam', lan = ++seq; return load(k).then(async (p) => { if (lan !== seq) return; await canAnh(p, M, G); if (lan !== seq) return; next = { p, k, M, G }; kick(); }); }, // chỉ giữ lần nhập mới nhất
    at(v) { if (tween) settle(); t = v; if (P) { uT.value = t; numbers(); dirty = true; if (goc()) taiThem(); } kick(); },
    ring: pick, xoay,
    dev: { ren, scene, cam, get P() { return P; }, turn: (r) => { rot = r; intro = 1; }, view: (v) => { view = aimAt = v; }, draw: () => { if (next) apply(next); next = null; if (tween) settle(); uT.value = t; for (const e of P.ve) for (const m of e.mat) if (m.anh) m.co = 1; P.san.fill(1); frame(performance.now()); } },
  };
}
