// Người 3D cho công cụ phân tích cơ thể (chỉ tải khi trình duyệt chạy được WebGL2; không được thì giữ hình 2D).
// Lưới dựng từ Blender Studio Human Base Meshes và MakeHuman (đều CC0) bằng tools/3d/. Dáng và số đo tính ở body-shape.js, file này chỉ lo dựng hình:
// mỗi đỉnh mang hai vị trí (hôm nay, mục tiêu), GPU pha theo uT nên kéo thanh mượt trên cả máy yếu.
import { WebGLRenderer, Scene, PerspectiveCamera, BufferGeometry, BufferAttribute, SkinnedMesh, Mesh, Group, Bone, Skeleton, Matrix4, Vector3, Quaternion, Euler, Color, MeshPhysicalMaterial, MeshStandardMaterial, MeshBasicMaterial, MeshDepthMaterial, ShaderMaterial, RGBADepthPacking, DirectionalLight, PMREMGenerator, CylinderGeometry, TorusGeometry, SphereGeometry, BoxGeometry, PCFShadowMap, NeutralToneMapping, BackSide, DoubleSide, AdditiveBlending } from 'three';
import { unpack, body, normals, hull, RINGS } from './body-shape.js';
import { xepNhan } from './body-figure.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
const B = (document.documentElement.dataset.base || '').replace(/\/$/, '');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Mỗi giới một gói ~1,3 MB, chỉ tải khi cần (máy chủ có thể đã giải nén sẵn)
const packs = {};
const load = (sex) => (packs[sex] ||= fetch(`${B}/assets/3d/nguoi-${sex}.bin.gz`).then(async (r) => {
  if (!r.ok) throw new Error(`nguoi-${sex}: ${r.status}`);
  let buf = new Uint8Array(await r.arrayBuffer());
  if (buf[0] === 0x1f && buf[1] === 0x8b) buf = new Uint8Array(await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  return person(body(unpack(buf)));
}).catch((e) => { delete packs[sex]; throw e; }));

const uT = { value: 0 }; // 0 = hôm nay, 1 = mục tiêu
// Chèn vào vật liệu có sẵn của three: pha hai dáng ở vertex, bóng khe kẽ (AO) nướng sẵn ở fragment, cộng phần riêng của từng chất liệu
const AO = `float oc = vO; reflectedLight.indirectDiffuse *= mix(vec3(oc), sqrt(vec3(oc)), diffuseColor.rgb); reflectedLight.indirectSpecular *= oc * oc; reflectedLight.directDiffuse *= mix(.18, 1.0, smoothstep(.1, .85, oc)); reflectedLight.directSpecular *= oc;`;
const mixed = (m, key, { vs = '', vm = '', fs = '', color = '', rough = '', norm = '', end = '', u = {} } = {}) => {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uT }, u); // u.uT ghi đè: bóng mờ luôn giữ dáng hôm nay
    s.vertexShader = `attribute vec3 aP; attribute vec3 aN; attribute float aO; uniform float uT; varying float vO;\n${vs}\n` + s.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 objectNormal = mix(normal, aN, uT);').replace('#include <begin_vertex>', `vec3 transformed = mix(position, aP, uT); vO = aO; ${vm}`);
    s.fragmentShader = `varying float vO;\n${fs}\n` + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>\n${color}`).replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n${rough}`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${norm}`).replace('#include <aomap_fragment>', AO + end);
  };
  m.customProgramCacheKey = () => key;
  return m;
};
const depth = mixed(new MeshDepthMaterial({ depthPacking: RGBADepthPacking }), 'depth');

// Da, đồ lót, tóc cùng một lưới: vE = khoảng cách (cm) tới mép vải (dương = trong vải), tới mép cạp (trên tóc: góc quanh xoáy tóc, để vẽ vân sợi), và độ đậm của tóc. Tính theo khoảng cách nên đường mép nét ở mọi cỡ
const DO = { vai: { value: new Color('#2a429f') }, cap: { value: new Color('#c4d0f5') } };
const SKIN = () => mixed(new MeshPhysicalMaterial({ vertexColors: true, roughness: 0.56, sheen: 0.25, sheenRoughness: 0.5, sheenColor: new Color(1, 0.72, 0.6), specularIntensity: 0.55 }), 'da', {
  vs: 'attribute vec3 aE; varying vec3 vE;', vm: 'vE = aE;', fs: 'varying vec3 vE; uniform vec3 uVai, uCap;', u: { uVai: DO.vai, uCap: DO.cap },
  color: `float fw = max(fwidth(vE.x), 1e-4), trong = smoothstep(-fw, fw, vE.x), fc = max(fwidth(vE.y), 1e-4); diffuseColor.rgb *= mix(.62, 1.0, smoothstep(0.0, .55, -vE.x));
    diffuseColor.rgb = mix(diffuseColor.rgb, mix(uCap, uVai, smoothstep(3.0 - fc, 3.0 + fc, vE.y)) * (1.0 - .3 * smoothstep(.16, .0, abs(vE.x - .55))), trong);
    float toc = smoothstep(0.0, 1.0, vE.z); float h = vE.y * 60.0, mo = .33 * (1.0 - smoothstep(.35, 1.1, fwidth(h))), soi = (sin(h) + sin(h * 2.3 + 1.7) + sin(h * 4.7 + .4)) * mo; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.008, .007, .008) * (1.0 + .75 * soi), toc * .97);`,
  rough: 'roughnessFactor = mix(mix(roughnessFactor, .86, trong), .58 - .16 * soi, toc);',
  // Sợi tóc nổi khối: nghiêng pháp tuyến theo độ dốc của vân sợi
  norm: `vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), ra = cross(sy, normal), rb = cross(normal, sx); float doc = (cos(h) + 2.3 * cos(h * 2.3 + 1.7) + 4.7 * cos(h * 4.7 + .4)) * mo * toc * .00035, dt = dot(sx, ra); normal = normalize(abs(dt) * normal - sign(dt) * doc * (dFdx(h) * ra + dFdy(h) * rb));`,
  // Chỗ chuyển từ sáng sang tối ửng đỏ nhẹ: da cho ánh sáng lọt qua, không như nhựa
  end: `sheenSpecularDirect *= 1.0 - toc; sheenSpecularIndirect *= 1.0 - toc; float kl = dot(normal, directionalLights[0].direction); reflectedLight.directDiffuse += (1.0 - trong) * (1.0 - toc) * diffuseColor.rgb * vec3(.075, .020, .010) * exp(-kl * kl * 9.0) * directionalLights[0].color * RECIPROCAL_PI * oc;`,
});
// Mắt: uv là vị trí quanh trục nhìn (bán kính nhãn cầu = 1; mặt sau = 9)
const EYE = () => mixed(new MeshPhysicalMaterial({ roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.04 }), 'mat', { vs: 'attribute vec2 aE; varying vec2 vE;', vm: 'vE = aE;', fs: 'varying vec2 vE;',
  color: `float er = length(vE); vec3 iris = mix(vec3(.055, .022, .010), vec3(.23, .105, .042), smoothstep(.20, .46, er)) * (.86 + .14 * sin(atan(vE.y, vE.x) * 22.0));
    vec3 ec = mix(iris, vec3(.016, .008, .006), smoothstep(.42, .50, er)); ec = mix(ec, vec3(.52, .50, .48), smoothstep(.50, .57, er)); ec = mix(vec3(.003), ec, smoothstep(.20, .25, er));
    diffuseColor.rgb = ec * mix(.30, 1.0, smoothstep(.46, -.02, vE.y));`,
  end: `totalEmissiveRadiance += vec3(.95) * (1.0 - smoothstep(.075, .115, length(vE - vec2(-.17, .22)))) + vec3(.35) * (1.0 - smoothstep(.04, .07, length(vE - vec2(.17, -.2)))); float eg = smoothstep(.20, .42, length(vE)); clearcoatSpecularDirect *= eg; clearcoatSpecularIndirect *= eg; reflectedLight.indirectSpecular *= eg; reflectedLight.directSpecular *= eg;` }); // con ngươi không bóng: lòng mắt lõm, phản chiếu vào đó ra vệt xám

// Quầng xanh của dáng hôm nay: vẽ trước, thân người vẽ đè lên sau nên chỉ còn lộ phần đã nhỏ đi. Độ trong = độ sáng để nền trang vẫn thấy qua
const uA = { value: 0 }, AURA = () => mixed(new MeshStandardMaterial({ depthWrite: false, depthTest: false, blending: AdditiveBlending }), 'bong', { u: { uT: { value: 0 }, uA }, fs: 'uniform float uA;', end: 'reflectedLight.directDiffuse = reflectedLight.indirectDiffuse = reflectedLight.directSpecular = reflectedLight.indirectSpecular = vec3(0.0); totalEmissiveRadiance = vec3(.10, .27, 1.0); diffuseColor.a = uA * (.20 + .62 * pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 1.4));' });
// Thước dây: vạch mỗi 1 cm đúng theo chu vi thật; dời gần mắt 3 cm khi so độ sâu để không chìm vào vải, tay che phía trước vẫn che
const TAPE = () => new ShaderMaterial({ side: DoubleSide, uniforms: { uL: { value: 1 }, uW: { value: 0 } },
  vertexShader: 'attribute vec2 aU; varying vec2 vU; varying float vS; uniform float uL; void main() { vU = vec2(aU.x * uL, aU.y); vec4 mv = modelViewMatrix * vec4(position, 1.0); vS = normalize(normalMatrix * normal).z; gl_Position = projectionMatrix * mv; vec4 c = projectionMatrix * (mv + vec4(0.0, 0.0, 0.03, 0.0)); gl_Position.z = c.z / c.w * gl_Position.w; }',
  fragmentShader: `varying vec2 vU; varying float vS; uniform float uL, uW; void main() { if (vU.x > uL * uW) discard; float f = fwidth(vU.x), d = abs(fract(vU.x + .5) - .5), k = floor(vU.x + .5), len = mod(k, 10.0) < .5 ? .95 : mod(k, 5.0) < .5 ? .62 : .36;
    float t = (1.0 - smoothstep(.07 - f * .5, .07 + f * .5, d)) * step(vU.y, len) * (1.0 - smoothstep(.25, .5, f)); vec3 c = mix(vec3(.96, .97, 1.0), vec3(.09, .15, .50), t); c = mix(c, vec3(.27, .49, 1.0), step(uL * uW - 1.6, vU.x) + step(.93, vU.y) * .8); gl_FragColor = vec4(c * (.62 + .38 * abs(vS)), 1.0); }` });

const CHAN = 0.1, NG = -0.02, VAI = [0.05, 0], TAY = [0.02, 0.06, 0.07, -0.1, -0.12, 0, 0];
const LIN = Float32Array.from({ length: 256 }, (_, i) => { const c = i / 255; return c < 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
const SMP = 5; // lấy mẫu 1/5 số đỉnh khi dò khe hở tay với thân
const KEYS = ['skin', 'mat'];

// Dựng một người: các lưới dùng chung bộ xương 18 khớp. solve(số đo) → dáng, put(k, dáng) đổ dáng vào vị trí k (0 hôm nay, 1 mục tiêu)
function person(b) {
  const { meta, get, faces, mat } = b, root = new Group(), id = Object.fromEntries(meta.xuong.map((k, i) => [k, i])), nB = meta.xuong.length;
  const bones = meta.xuong.map(() => new Bone()); meta.cha.forEach((p, i) => (p < 0 ? root : bones[p]).add(bones[i]));
  const inv = bones.map(() => new Matrix4()), skel = new Skeleton(bones, inv), head = Uint8Array.of(id.dau, 0, 0, 0), one = Uint8Array.of(255, 0, 0, 0);
  const show = (g, mat) => { const m = new SkinnedMesh(g, mat); m.bind(skel, new Matrix4()); m.frustumCulled = false; root.add(m); return m; };
  const meshes = {}, add = (k, mat, F, n, wi, ww, col, ao, uv) => {
    const g = new BufferGeometry(), at = (name, arr, size, norm) => g.setAttribute(name, new BufferAttribute(arr, size, norm)), rep = (v) => { const o = new Uint8Array(n * 4); for (let i = 0; i < n; i++) o.set(v, i * 4); return o; };
    for (const a of ['position', 'aP', 'normal', 'aN']) at(a, new Float32Array(n * 3), 3);
    at('skinIndex', wi || rep(head), 4); at('skinWeight', ww || rep(one), 4, true); at('color', Float32Array.from(col, (v) => LIN[v]), 3); at('aO', ao, 1, true); if (uv) at('aE', uv, uv.length / n); g.setIndex(new BufferAttribute(F, 1));
    const m = (meshes[k] = show(g, mat)); m.castShadow = m.receiveShadow = true; m.customDepthMaterial = depth;
  };
  const wi = get('da.wi'), ww = get('da.ww'), n = wi.length / 4, base = get('da.v');
  add('skin', SKIN(), faces, n, wi, ww, get('da.c'), get('da.ao'), get('da.vai')); add('mat', EYE(), mat.f, mat.v.length / 3, null, null, new Uint8Array(mat.v.length).fill(235), get('mat.ao'), get('mat.uv'));
  const aura = [show(meshes.skin.geometry, AURA())]; aura[0].renderOrder = -1; aura[0].visible = false;

  // Khớp trôi theo da quanh nó khi dáng đổi: trung bình độ dời của các đỉnh chịu cả xương này lẫn xương cha
  const link = meta.xuong.map(() => []);
  for (let v = 0; v < n; v++) for (let a = 0; a < 4; a++) { const i = wi[v * 4 + a], w = ww[v * 4 + a], p = meta.cha[i]; if (!w || p < 0) continue; for (let c = 0; c < 4; c++) if (wi[v * 4 + c] === p) { const m = Math.min(w, ww[v * 4 + c]); if (m > 25) link[i].push(v, m); } }
  const joints = (P, f, y0) => meta.khop.map((k, i) => { const L = link[i]; let s = 0, x = 0, y = 0, z = 0; for (let j = 0; j < L.length; j += 2) { const v = L[j] * 3, w = L[j + 1]; s += w; x += w * (P[v] - base[v]); y += w * (P[v + 1] - base[v + 1]); z += w * (P[v + 2] - base[v + 2]); } return s ? [k[0] + x / s, k[1] + y / s, k[2] + z / s] : [k[0] * f, (k[1] - y0) * f, k[2] * f]; });
  // Hạ tay xuống sát thân nhất có thể mà không cắm vào hông: thử góc từ xuôi tay tới dang rộng (người càng to tay càng dang)
  const arm = [], trunk = []; for (let v = 0; v < n; v += SMP) { let a = 0, t = 0; for (let c = 0; c < 4; c++) { const i = wi[v * 4 + c], w = ww[v * 4 + c]; if (i === id.tayL || i === id.cangL || i === id.banL) a += w; if (i === id.goc || i === id.nguc || i === id.duiL) t += w; } if (a > 200) arm.push(v * 3); else if (t > 200) trunk.push(v * 3); }
  const drop = (P, J) => {
    const [ox, oy] = J[id.tayL], T = new Float32Array(90).fill(-1); for (const v of trunk) { const h = Math.floor(P[v + 1] / 0.025); if (P[v] > 0 && P[v + 1] < oy - 0.24) T[h] = Math.max(T[h], P[v]); }
    for (let d = 15; d > -14; d -= 1) { const c = Math.cos((-d * Math.PI) / 180), s = Math.sin((-d * Math.PI) / 180); let ok = true; for (const v of arm) { const x = P[v] - ox, y = P[v + 1] - oy, X = ox + x * c - y * s, h = Math.floor((oy + x * s + y * c) / 0.025); if (T[h] > 0 && X - T[h] < 0.016) { ok = false; break; } } if (ok) return d; }
    return -14;
  };
  // Khép chân lại cho dáng đứng tự nhiên, tới khi hai đùi gần chạm nhau (đùi to thì đứng rộng hơn)
  const thigh = []; for (let v = 0; v < n; v += 3) for (let c = 0; c < 4; c++) if (wi[v * 4 + c] === id.duiL && ww[v * 4 + c] > 200) thigh.push(v * 3);
  const stance = (P, J) => { const [hx, hy] = J[id.duiL], ax = J[id.chanL][0], L = hy - J[id.chanL][1]; for (let s = 0.62; s < 1; s += 0.04) { const k = (ax * (1 - s)) / L; if (thigh.every((v) => P[v] - Math.max(0, hy - P[v + 1]) * k > 0.004)) return s; } return 1; };
  // Điểm trên vòng đo mượn trọng số xương của đỉnh gần nhất để thước dây đi theo tư thế. Vòng thân và chân không mượn của cánh tay, bàn tay
  const ringW = {}, r0 = get('v.p'), arms = new Set(['tay', 'cang', 'ban'].flatMap((k) => [id[k + 'L'], id[k + 'R']]));
  const ok = new Uint8Array(n); for (let v = 0; v < n; v++) { let s = 0; for (let c = 0; c < 4; c++) if (arms.has(wi[v * 4 + c])) s += ww[v * 4 + c]; ok[v] = s < 90; }
  for (const [k, m] of RINGS) { const [a, len] = meta.vong[k], o = (ringW[m] = []); for (let i = a; i < a + len; i++) { let best = 9, at; const x = r0[i * 3], y = r0[i * 3 + 1], z = r0[i * 3 + 2]; for (let v = 0; v < n; v++) { const dy = base[v * 3 + 1] - y; if (dy > 0.05 || dy < -0.05 || (m !== 'arm' && !ok[v])) continue; const d = (base[v * 3] - x) ** 2 + dy * dy + (base[v * 3 + 2] - z) ** 2; if (d < best) { best = d; at = v * 4; } } o.push([wi.subarray(at, at + 4), ww.subarray(at, at + 4)]); } }

  const slot = [], solve = (M) => { const o = b.shape(M), J = joints(o.skin, o.S.f, o.S.y0), D = { J, d: drop(o.skin, J), s: stance(o.skin, J), rings: Object.fromEntries(RINGS.map(([, m]) => [m, o.S.rings[m].pts])), M, P: {}, N: {} }; for (const k of KEYS) { D.P[k] = o[k]; D.N[k] = normals(o[k], k === 'skin' ? faces : mat.f); } return D; };
  const put = (k, D) => { slot[k] = D; for (const m of KEYS) { const a = meshes[m].geometry.attributes, p = k ? a.aP : a.position, q = k ? a.aN : a.normal; p.array.set(D.P[m]); q.array.set(D.N[m]); p.needsUpdate = q.needsUpdate = true; } };
  const mixA = (A, C, t) => { if (!t) return A; const o = new Float32Array(A.length); for (let i = 0; i < o.length; i++) o[i] = A[i] + (C[i] - A[i]) * t; return o; }, all = (A, C, t) => Object.fromEntries(Object.keys(A).map((k) => [k, mixA(A[k], C[k], t)]));
  const blend = (A, C, t) => (!t || A === C ? A : { J: A.J.map((p, i) => p.map((v, a) => lerp(v, C.J[i][a], t))), d: lerp(A.d, C.d, t), s: lerp(A.s, C.s, t), rings: all(A.rings, C.rings, t), P: all(A.P, C.P, t), N: all(A.N, C.N, t), M: { ...C.M, cm: lerp(A.M.cm, C.M.cm, t) } }); // dáng ở giữa A và C, để chuyển mượt từ dáng đang thấy

  // Tư thế đứng thẳng, hai bên đối xứng, chân duỗi, bàn tay úp vào đùi; s: nhịp thở −1..1, look: đầu hơi quay theo con trỏ
  const vA = new Vector3(), vB = new Vector3(), E = new Euler(), rot = (x, y, z) => new Quaternion().setFromEuler(E.set(x, y, z)), aim = (a, b) => new Quaternion().setFromUnitVectors(a.clone().normalize(), b.clone().normalize()), twist = (a, r) => new Quaternion().setFromAxisAngle(a, r);
  const pose = (t, s, look) => {
    const [A, C] = slot, J = A.J.map((p, i) => new Vector3(...p.map((v, a) => lerp(v, C.J[i][a], t)))), at = (k) => J[id[k]], d = (lerp(A.d, C.d, t) * Math.PI) / 180, st = lerp(A.s, C.s, t);
    for (let i = 0; i < nB; i++) { const p = meta.cha[i]; bones[i].position.copy(J[i]); if (p >= 0) bones[i].position.sub(J[p]); inv[i].makeTranslation(-J[i].x, -J[i].y, -J[i].z); }
    const set = (k, x, y, z) => bones[id[k]].quaternion.copy(rot(x, y, z));
    // Hai bàn chân đặt dưới hông, người nâng lên vừa đủ để chân duỗi gần thẳng: từ hông và cổ chân tính ngược ra gối (tam giác đùi, ống chân)
    const legs = [['L', 1], ['R', -1]].map(([c, m]) => { const H = at('dui' + c), K = at('ong' + c), F = at('chan' + c), f = F.clone(), l1 = K.distanceTo(H), l2 = F.distanceTo(K); f.x *= st; f.z = H.z - 0.026; return { c, m, H, K, F, f, l1, l2, up: f.y + Math.sqrt(((l1 + l2) * 0.9975) ** 2 - (f.x - H.x) ** 2 - (f.z - H.z) ** 2) - H.y }; });
    const move = new Vector3(0, Math.min(legs[0].up, legs[1].up), 0); bones[id.goc].position.add(move); set('goc', 0, 0, 0);
    for (const { c, m, H, K, F, f, l1, l2 } of legs) {
      const h = H.clone().add(move), dir = vA.copy(f).sub(h), D = dir.length(); dir.normalize();
      const a = (l1 * l1 - l2 * l2 + D * D) / (2 * D), up = vB.set(m * 0.1, 0, 1).addScaledVector(dir, -vB.dot(dir)).normalize(), k = h.clone().addScaledVector(dir, a).addScaledVector(up, Math.sqrt(Math.max(0, l1 * l1 - a * a)));
      const g1 = aim(K.clone().sub(H), k.clone().sub(h)), g2 = aim(F.clone().sub(K), f.clone().sub(k)); bones[id['dui' + c]].quaternion.copy(g1); bones[id['ong' + c]].quaternion.copy(g1).invert().multiply(g2); bones[id['chan' + c]].quaternion.copy(g2).invert().multiply(rot(0, -m * CHAN, 0));
    }
    set('nguc', NG - 0.006 * s, 0, 0); set('co', -NG * 0.6 + 0.004 * s + look[1] * 0.35, look[0] * 0.4, 0); set('dau', -NG * 0.4 + look[1] * 0.65, look[0] * 0.6, -look[0] * 0.05);
    for (const [c, m] of [['L', 1], ['R', -1]]) { const ax = at('ban' + c).clone().sub(at('cang' + c)).normalize(); set('don' + c, 0, -m * VAI[0], m * (VAI[1] + 0.012 * s)); set('tay' + c, TAY[0] + 0.006 * s, 0, m * (-d - VAI[1] - 0.004 * s)); bones[id['cang' + c]].quaternion.copy(rot(TAY[1], 0, -m * TAY[2])).multiply(twist(ax, m * TAY[3])); bones[id['ban' + c]].quaternion.copy(rot(TAY[5], 0, m * TAY[6])).multiply(twist(ax, m * TAY[4])); }
    root.updateMatrixWorld(true);
  };
  // Vòng đo k ở tư thế hiện tại (tọa độ cảnh), sau pose()
  const M4 = new Matrix4(), ring = (k, t) => {
    const [A, C] = slot, a = A.rings[k], c = C.rings[k], W = ringW[k], o = new Float32Array(a.length), mats = bones.map((q, i) => new Matrix4().multiplyMatrices(q.matrixWorld, inv[i]));
    for (let i = 0; i < W.length; i++) { vA.set(lerp(a[i * 3], c[i * 3], t), lerp(a[i * 3 + 1], c[i * 3 + 1], t), lerp(a[i * 3 + 2], c[i * 3 + 2], t)); const [wi, ww] = W[i]; let x = 0, y = 0, z = 0; for (let j = 0; j < 4; j++) { const w = ww[j] / 255; if (!w) continue; vB.copy(vA).applyMatrix4(mats[wi[j]]); x += w * vB.x; y += w * vB.y; z += w * vB.z; } o[i * 3] = x; o[i * 3 + 1] = y; o[i * 3 + 2] = z; }
    return o;
  };
  return { root, meshes, aura, slot, solve, put, blend, pose, ring };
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

const LAB = [['neck', 'Cổ'], ['chest', 'Ngực'], ['arm', 'Bắp tay'], ['waist', 'Eo'], ['hip', 'Mông'], ['thigh', 'Đùi'], ['calf', 'Bắp chân']];
const n1 = (v) => (Math.round(v * 10) / 10).toLocaleString('vi-VN');

export async function mount3D(box) {
  const css = getComputedStyle(document.documentElement), accent = new Color((css.getPropertyValue('--accent') || '#3B76FF').trim());
  const ren = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }), cv = ren.domElement, small = matchMedia('(max-width: 700px)').matches;
  ren.setPixelRatio(Math.min(2, devicePixelRatio)); ren.shadowMap.enabled = true; ren.shadowMap.type = PCFShadowMap; ren.toneMapping = NeutralToneMapping; ren.toneMappingExposure = 1.18;
  box.append(cv); cv.className = 'bf-cv'; cv.tabIndex = 0; cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', 'Người 3D theo chỉ số đã nhập. Kéo ngang hoặc bấm phím mũi tên để xoay');
  const scene = new Scene(), cam = new PerspectiveCamera(20, 1, 0.5, 30), home = cam.clone(), turn = new Group(), band = tapeMesh(); scene.add(turn, band);

  // Phòng chụp: các tấm hắt sáng quanh người (chỉ dùng làm ánh sáng môi trường, không hiện ra)
  const room = new Scene(), panel = (c, i, w, h, x, y, z) => { const m = new Mesh(new BoxGeometry(w, h, 0.05), new MeshBasicMaterial({ color: new Color(c).multiplyScalar(i) })); m.position.set(x, y, z); m.lookAt(0, 1.2, 0); room.add(m); };
  room.add(new Mesh(new SphereGeometry(12, 24, 16), new MeshBasicMaterial({ color: new Color('#1b2450').multiplyScalar(1.1), side: BackSide })));
  panel('#fff3e6', 9, 3.4, 3.4, -3.6, 4.2, 4.2); panel('#dfe8ff', 3.2, 3, 4, 5, 2, 3.5); panel('#5f8dff', 10, 1.2, 4.5, 4.6, 2.4, -4); panel('#5f8dff', 8, 1.2, 4.5, -4.8, 2.4, -3.6); panel('#ffffff', 4, 5, 2, 0, 7, 0); panel('#33448f', 1.2, 8, 8, 0, -3, 0);
  const pm = new PMREMGenerator(ren); scene.environment = pm.fromScene(room, 0.03).texture; scene.environmentIntensity = 0.36; pm.dispose();
  const light = (c, i, x, y, z) => { const l = new DirectionalLight(c, i); l.position.set(x, y, z); l.target.position.set(0, 0.95, 0); scene.add(l, l.target); return l; };
  const key = light('#fff6ee', 4.1, -2.1, 3.2, 2.8); key.castShadow = true; key.shadow.mapSize.setScalar(small ? 1024 : 2048); Object.assign(key.shadow.camera, { left: -1.25, right: 1.25, top: 1.35, bottom: -1.35, near: 1, far: 8 }); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.012; key.shadow.radius = 8; key.shadow.intensity = 0.65; // bóng mềm và nhạt: bóng ngón tay trên đùi không thành vệt
  light('#86aaff', 4.6, 2.6, 2.1, -3); light('#a3bcff', 2.8, -2.8, 1.8, -2.6);

  // Bục tròn với vành sáng
  const disc = new Mesh(new CylinderGeometry(0.62, 0.66, 0.06, 96), new MeshStandardMaterial({ color: '#141a3c', roughness: 0.38, metalness: 0.2 })); disc.position.y = -0.03; disc.receiveShadow = true; scene.add(disc);
  const halo = new Mesh(new TorusGeometry(0.625, 0.005, 8, 128), new MeshBasicMaterial({ color: accent.clone().multiplyScalar(1.6) })); halo.rotation.x = Math.PI / 2; halo.position.y = -0.002; scene.add(halo);

  // Lớp chữ trên hình: thước chiều cao bên trái, số đo từng vòng bên phải (bấm vào thì thước dây quấn đúng chỗ đo)
  const rule = document.createElement('div'); rule.className = 'bf-rule'; rule.innerHTML = `<svg aria-hidden="true"><g class="ax"></g>${LAB.map(([k]) => `<g class="ld" data-k="${k}"><path/><circle r="3"/></g>`).join('')}</svg><div class="bf-so" role="group" aria-label="Số đo các vòng, đơn vị cm">${LAB.map(([k, t]) => `<button type="button" data-k="${k}" aria-pressed="false"><span>${t}</span><b></b></button>`).join('')}</div>`; box.append(rule);
  const axis = rule.querySelector('.ax'), svg = rule.firstChild, tag = Object.fromEntries(LAB.map(([k]) => [k, { btn: rule.querySelector(`button[data-k=${k}]`), num: rule.querySelector(`button[data-k=${k}] b`), line: rule.querySelector(`.ld[data-k=${k}] path`), dot: rule.querySelector(`.ld[data-k=${k}] circle`), y: 0 }]));

  let P = null, sex = '', H = 1.7, W = 0, HH = 0, rot = still ? 0.35 : -0.75, spin = 0, intro = !still, drag = null, moved = 0, raf = 0, last = 0, clock = 0, vis = true, t = 0, look = [0, 0], want = [0, 0], view = [0.5, 0], aimAt = [0.5, 0], sel = '', wrap = 0, tween = null, next = null, seq = 0, busy = 0, dirty = true, until = 0;
  const REST = 24000, kick = (ms = REST) => { until = Math.max(until, performance.now() + ms); if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  const fit = () => {
    const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return false;
    if (w !== W || h !== HH) { ren.setSize(w, h, false); svg.setAttribute('viewBox', `0 0 ${w} ${h}`); W = w; HH = h; dirty = true; }
    const need = (H * 1.215) / (2 * Math.tan((cam.fov * Math.PI) / 360)), z = Math.max(need, (need / (w / h)) * 0.62), k = view[1];
    for (const [c, m] of [[home, 0], [cam, k]]) { c.aspect = w / h; c.position.set(0, H * lerp(0.55, view[0] + 0.03, m), lerp(z, z * 0.32, m)); c.lookAt(0, H * lerp(0.462, view[0], m), 0); c.updateProjectionMatrix(); c.updateMatrixWorld(); }
    return true;
  };
  const px = (c, x, y, z) => { const v = new Vector3(x, y, z).project(c); return [((v.x + 1) * W) / 2, ((1 - v.y) * HH) / 2]; }, f1 = (v) => v.toFixed(1);
  // Vị trí chữ chỉ tính lại khi dáng, cỡ khung đổi (theo góc nhìn cả người); đường kẻ tới nhãn thì theo hình từng khung hình
  const place = () => {
    const x0 = Math.max(12, px(home, -0.62, 0, 0)[0] - 26), top = px(home, 0, H, 0)[1], y = (h) => px(home, 0, h, 0)[1]; let o = `<path d="M${f1(x0)} ${f1(top)}V${f1(y(0))}"/>`;
    for (let h = 0; h <= H * 100 - 3; h += 10) { const b = h % 50 === 0; o += `<path d="M${f1(x0)} ${f1(y(h / 100))}h${b ? 9 : 5}"/>${b && h ? `<text x="${f1(x0 + 14)}" y="${f1(y(h / 100) + 4)}">${h}</text>` : ''}`; }
    axis.innerHTML = o + `<path class="top" d="M${f1(x0 - 5)} ${f1(top)}h20"/><text class="top" x="${f1(x0 + 20)}" y="${f1(top + 5)}">${n1(H * 100)} cm</text>`;
    const gap = Math.min(matchMedia('(pointer: coarse)').matches ? 42 : 36, (HH - 20) / LAB.length), Y = LAB.map(([k]) => { const r = P.ring(k, uT.value); let s = 0; for (let i = 1; i < r.length; i += 3) s += r[i]; return px(home, 0, (s * 3) / r.length, 0)[1]; });
    const cho = xepNhan(Y, gap, matchMedia('(max-width: 999px)').matches ? 48 : gap / 2, HH - gap / 2); // màn nhỏ: chừa chỗ cho tiêu đề ở góc trên phải
    LAB.forEach(([k], i) => { tag[k].y = cho[i]; tag[k].w = tag[k].btn.offsetWidth; tag[k].btn.style.transform = `translateY(${f1(cho[i])}px) translateY(-50%)`; });
  };
  // Chấm nằm trên mặt trước của thân, cách mép một chút; đường kẻ chéo tới nhãn nên hai chỗ sát nhau (ngực, bắp tay) không chồng lên nhau
  const lines = () => { for (const [k] of LAB) { const g = tag[k]; if (sel && sel !== k) continue; const r = P.ring(k, uT.value), n = r.length / 3; let cx = 0, cz = 0, hi = -1, D = 1e9, x = 0, y = 0; for (let i = 0; i < r.length; i += 3) { cx += r[i] / n; cz += r[i + 2] / n; hi = Math.max(hi, r[i]); } const to = cx + (hi - cx) * 0.8;
    for (let i = 0; i < r.length; i += 3) if (r[i + 2] >= cz && Math.abs(r[i] - to) < D) { D = Math.abs(r[i] - to); [x, y] = px(cam, r[i], r[i + 1], r[i + 2]); }
    const xe = W - g.w - 6; g.line.setAttribute('d', `M${f1(x)} ${f1(y)}L${f1(Math.max(x, xe - 12))} ${f1(g.y)}H${f1(Math.max(x, xe))}`); g.dot.setAttribute('cx', f1(x)); g.dot.setAttribute('cy', f1(y)); } };
  const numbers = () => { const [A, C] = goal(), M = A.M, G = C.M; for (const [k] of LAB) { const v = lerp(M[k], G[k], t), real = M.real[k] && !t; tag[k].num.textContent = real ? n1(v) : `~${Math.round(v)}`; } };
  const goal = () => (tween ? tween.then : P.slot);

  const pick = (k) => { if (k === sel) return; sel = k || ''; wrap = still ? 1 : 0; rule.classList.toggle('sel', !!sel); for (const [q] of LAB) { tag[q].btn.setAttribute('aria-pressed', q === sel); rule.querySelector(`.ld[data-k=${q}]`).classList.toggle('on', q === sel); }
    if (sel && P) { const r = P.ring(sel, uT.value); let s = 0; for (let i = 1; i < r.length; i += 3) s += r[i]; aimAt = [(s * 3) / r.length / H, 0.6]; } else aimAt = [aimAt[0], 0]; kick(); };
  rule.addEventListener('click', (e) => { const k = e.target.closest('button')?.dataset.k; if (k) pick(k === sel ? '' : k); });

  new ResizeObserver(() => kick()).observe(box);
  cv.addEventListener('pointerdown', (e) => { drag = e.clientX; moved = 0; spin = 0; intro = false; cv.setPointerCapture(e.pointerId); kick(); });
  cv.addEventListener('pointermove', (e) => { if (drag !== null) { const d = (e.clientX - drag) * 0.011; rot += d; spin = d * 60; moved += Math.abs(e.clientX - drag); drag = e.clientX; } const r = cv.getBoundingClientRect(); want = [clamp(((e.clientX - r.left) / r.width - 0.5) * 0.9, -0.4, 0.4), clamp(((e.clientY - r.top) / r.height - 0.2) * 0.35, -0.1, 0.2)]; kick(); });
  const end = (e) => { if (drag !== null && moved < 5 && e.type === 'pointerup') pick(''); drag = null; if (still) spin = 0; }; cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end); cv.addEventListener('pointerleave', () => { want = [0, 0]; });
  cv.addEventListener('keydown', (e) => { const d = { ArrowLeft: -0.25, ArrowRight: 0.25 }[e.key]; if (e.key === 'Escape') pick(''); if (d) { e.preventDefault(); intro = false; rot += d; kick(); } });
  new IntersectionObserver(([e]) => { vis = e.isIntersecting; if (vis) kick(); }).observe(box);

  // Dáng mới: lấy dáng đang thấy trên màn hình làm điểm đầu rồi chuyển dần sang dáng vừa tính
  function apply({ p, k, M, G }) {
    const A = p.solve(M), C = G ? p.solve(G) : A;
    if (sex !== k || still || !P) { if (P && P !== p) turn.remove(P.root); P = p; sex = k; turn.add(p.root); p.put(0, A); p.put(1, C); tween = null; }
    else { const now = P.blend(P.slot[0], P.slot[1], uT.value); P.put(0, now); P.put(1, P.blend(A, C, t)); tween = { k: 0, then: [A, C] }; uT.value = 0; }
    H = M.cm / 100; numbers(); dirty = true;
  }
  const settle = () => { P.put(0, tween.then[0]); P.put(1, tween.then[1]); tween = null; dirty = true; };

  function frame(now) {
    raf = 0; const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (next && now > busy) { const s = performance.now(); apply(next); next = null; busy = now + (performance.now() - s) * 1.6; } // máy yếu: chừa thời gian cho hình chạy giữa hai lần tính
    if (!P || !fit()) return;
    clock += dt; const e = Math.min(1, dt * 6), calm = clamp((until - now) / 2500, 0, 1);
    look = look.map((v, i) => v + (want[i] - v) * Math.min(1, dt * 5)); view = still ? [...aimAt] : view.map((v, i) => v + (aimAt[i] - v) * e);
    if (tween) { tween.k += dt / 0.42; if (tween.k >= 1) settle(); else uT.value = 1 - (1 - tween.k) ** 3; } if (!tween) uT.value = t;
    if (intro) { rot += (0.35 - rot) * Math.min(1, dt * 2.6); if (Math.abs(0.35 - rot) < 0.004) intro = false; } else if (drag === null && spin) { rot += spin * dt; spin *= Math.exp(-4 * dt); if (Math.abs(spin) < 0.02) spin = 0; }
    turn.rotation.y = rot; turn.updateMatrixWorld(); P.pose(uT.value, still ? 0 : Math.sin(clock * 1.5) * calm, still ? [0, 0] : look);
    uA.value = tween ? 0 : clamp(t * 4, 0, 1); for (const m of P.aura) m.visible = uA.value > 0;
    if (sel) wrap = Math.min(1, wrap + dt / 0.6); band.visible = !!sel; if (sel) { band.wrap(P.ring(sel, uT.value), 0.02); band.material.uniforms.uW.value = 1 - (1 - wrap) ** 2; }
    if (dirty || tween) { place(); dirty = false; } lines(); ren.render(scene, cam);
    if (vis && (next || tween || intro || spin || (!still && now < until) || (still && (wrap < 1 && sel)))) raf = requestAnimationFrame(frame);
  }
  return {
    set(M, G) { const k = M.nu ? 'nu' : 'nam', lan = ++seq; return load(k).then((p) => { if (lan !== seq) return; next = { p, k, M, G }; kick(); }); }, // chỉ giữ lần nhập mới nhất
    at(v) { if (tween) settle(); t = v; if (P) { uT.value = t; numbers(); dirty = true; } kick(); },
    ring: pick,
    dev: { ren, scene, cam, key, get P() { return P; }, turn: (r) => { rot = r; intro = false; }, view: (v) => { view = aimAt = v; }, draw: () => { if (next) apply(next); next = null; if (tween) settle(); uT.value = t; frame(performance.now()); } },
  };
}
