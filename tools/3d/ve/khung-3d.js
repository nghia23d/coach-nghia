// Đồ nghề, không nằm trong web: bản dựng hình 3D cũ (da, vải, tóc bằng vật liệu thật), giờ chỉ dùng để dựng khung xám cho AI vẽ (khung.mjs). Web dùng src/scripts/body-3d.js.
// Nhân vật của Quaternius (CC0), dáng người học từ Meta MHR (Apache 2.0), dựng gói bằng tools/3d/. Dáng và số đo tính ở body-shape.js, file này chỉ lo dựng hình:
// mỗi đỉnh mang hai vị trí (hôm nay, mục tiêu), GPU pha theo uT nên kéo thanh mượt trên cả máy yếu.
import { WebGLRenderer, Scene, PerspectiveCamera, BufferGeometry, BufferAttribute, Mesh, Group, Vector2, Vector3, Vector4, Color, MeshPhysicalMaterial, MeshStandardMaterial, MeshBasicMaterial, MeshDepthMaterial, ShaderMaterial, ShaderChunk, TextureLoader, SRGBColorSpace, NoColorSpace, RGBADepthPacking, DirectionalLight, PMREMGenerator, CylinderGeometry, TorusGeometry, SphereGeometry, BoxGeometry, PlaneGeometry, PCFShadowMap, NeutralToneMapping, BackSide, DoubleSide, AdditiveBlending, MathUtils } from 'three';
import { unpack, body, hull } from '../body-shape.js';
import { xepNhan } from '../../../src/scripts/body-figure.js';
import { vungCo } from '../body-view.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
const B = (document.documentElement.dataset.base || '').replace(/\/$/, '');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

const V = `?v=${import.meta.env.PUBLIC_BUILD}`; // gói và ảnh da phải cùng bản với code này, không lấy bản cũ trong bộ nhớ đệm
const anh = (ten, mau) => new TextureLoader().loadAsync(`${B}/tools/3d/ve/goc/${ten}.webp${V}`).then((t) => Object.assign(t, { flipY: false, colorSpace: mau ? SRGBColorSpace : NoColorSpace, anisotropy: 8 }));
// Mỗi giới một gói ~0,5 MB kèm ảnh da ~0,15 MB, chỉ tải khi cần (máy chủ có thể đã giải nén sẵn)
const packs = {};
const load = (sex) => (packs[sex] ||= Promise.all([fetch(`${B}/tools/3d/ve/goc/nguoi-${sex}.bin.gz${V}`).then(async (r) => {
  if (!r.ok) throw new Error(`nguoi-${sex}: ${r.status}`);
  let buf = new Uint8Array(await r.arrayBuffer());
  if (buf[0] === 0x1f && buf[1] === 0x8b) buf = new Uint8Array(await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  return buf;
}), anh(`da-${sex}`, true), anh(`van-${sex}`), anh('mat', true), anh(`toc-${sex}`, true), anh('nep')]).then(([buf, ...tex]) => person(body(unpack(buf)), ...tex)).catch((e) => { delete packs[sex]; throw e; }));

const uT = { value: 0 }, uVan = { value: 0 }, uXuong = { value: 0 }, uGia = { value: 0 }, uTho = { value: 0 }, uNguc = { value: 1.2 }, uDau = { value: new Vector4() }; // uT: 0 = hôm nay, 1 = mục tiêu; uVan: độ rõ cơ; uXuong: độ rõ xương đòn; uGia: nếp nhăn theo tuổi; uTho: nhịp thở (m) quanh độ cao uNguc; uDau: đầu ngoái về phía người xem (góc, cổ từ độ cao y tới z thì ngoái dần, trục w)
// Chèn vào vật liệu có sẵn của three: pha hai dáng ở vertex, bóng khe kẽ (AO) nướng sẵn ở fragment, cộng phần riêng của từng chất liệu.
// `centroid`: không ngoại suy ra ngoài tam giác, thiếu nó thì mép nhìn nghiêng lấm tấm chấm đen
const TAT = 0.118; // tất trắng cao tới đây (m)
const AO = `float oc = OC; reflectedLight.indirectDiffuse *= mix(vec3(oc), sqrt(vec3(oc)), diffuseColor.rgb); reflectedLight.indirectSpecular *= oc * oc; reflectedLight.directDiffuse *= mix(.25, 1.0, smoothstep(.1, .8, oc)); reflectedLight.directSpecular *= oc;`;
// Hai đèn viền sau lưng không đổ bóng: chỉ cho sáng ở sát mép người và chỗ lồi, không thì ánh xanh lọt vào cánh mũi, khóe miệng, kẻ vệt dọc sống lưng
const VEN = `float ven = smoothstep(.88, 1.0, vO) * (1.0 - smoothstep(.02, .2, dot(nonPerturbedNormal, normalize(vViewPosition))));\n` + ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', '$&\n#if UNROLLED_LOOP_INDEX > 0 && UNROLLED_LOOP_INDEX < 3\ndirectLight.color *= ven * VIEN;\n#endif');
// Bóng mềm lấy 16 mẫu thay vì 5, không thì vùng nửa tối lấm tấm
const BONG = ShaderChunk.shadowmap_pars_fragment.replace(/shadow = \(\s+texture\( shadowMap, vec3\([\s\S]*?\) \* 0\.2;/, 'shadow = 0.0; for (int i = 0; i < 16; i++) shadow += texture(shadowMap, vec3(shadowCoord.xy + vogelDiskSample(i, 16, 0.0) * radius, shadowCoord.z)) / 16.0;');
// Đèn chính ôm quá đường sáng tối một đoạn cho khối chuyển mềm, không thì cơ và nếp vải in thành mảng nâu, mảng đen
const QUANH = (mau, om = '.35') => `float om = ${om}, kl = dot(nonPerturbedNormal, directionalLights[0].direction), qu = max(0.0, (kl + om) / (1.0 + om)) - max(0.0, kl); reflectedLight.directDiffuse += diffuseColor.rgb * ${mau} * directionalLights[0].color * RECIPROCAL_PI * oc;`;
const mixed = (m, key, { vs = '', vm = '', fs = '', map = '#include <map_fragment>', color = '', norm = '#include <normal_fragment_maps>', end = '', vien = '1.0', oc = 'vO', u = {} } = {}) => {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uT, uVan, uTho, uNguc, uDau }, u); // u.uT ghi đè: bóng mờ luôn giữ dáng hôm nay
    s.vertexShader = `attribute vec3 aP; attribute vec3 aN; attribute float aO; uniform float uT, uTho, uNguc; uniform vec4 uDau; centroid varying float vO; mat2 ngoai(float y) { float a = uDau.x * smoothstep(uDau.y, uDau.z, y); return mat2(cos(a), -sin(a), sin(a), cos(a)); }\n${vs}\n` + s.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 objectNormal = mix(normal, aN, uT); objectNormal.xz = ngoai(mix(position.y, aP.y, uT)) * objectNormal.xz;').replace('#include <begin_vertex>', `vec3 transformed = mix(position, aP, uT); transformed += mix(normal, aN, uT) * uTho * exp(-pow((transformed.y - uNguc) * 9.0, 2.0)); vO = aO; ${vm} transformed.xz = ngoai(mix(position.y, aP.y, uT)) * (transformed.xz - vec2(0.0, uDau.w)) + vec2(0.0, uDau.w);`);
    s.fragmentShader = `centroid varying float vO; uniform float uVan;\n${fs}\n` + s.fragmentShader.replace('#include <map_fragment>', map).replace('#include <color_fragment>', `#include <color_fragment>\n${color}`).replace('#include <normal_fragment_maps>', norm).replace('#include <lights_fragment_begin>', VEN.replace('VIEN', vien)).replace('#include <shadowmap_pars_fragment>', BONG).replace('#include <aomap_fragment>', AO.replace('OC', oc) + end);
  };
  m.customProgramCacheKey = () => key;
  return m;
};
// Cẳng tay, bàn tay (aE.z = -1) không đổ bóng: bóng ngón tay trên đùi trông như vết bẩn
const depth = mixed(new MeshDepthMaterial({ depthPacking: RGBADepthPacking }), 'depth', { vs: 'attribute vec3 aE; varying float vTay;', vm: 'vTay = -aE.z;', fs: 'varying float vTay;', map: 'if (vTay > .5) discard;' });

// Da: màu nền mượt theo đỉnh (vC) pha với ảnh da theo độ rõ cơ; mặt, bàn tay, bàn chân (vE.x = 1) luôn giữ nét, gối, rốn, núm vú (tới .5) chỉ giữ màu. vE.y = 0 ở cổ: chỗ đó ảnh vẽ sẵn bóng cằm. loang: da lốm đốm rất nhẹ và chỗ bóng chỗ lì, một màu đều thì nhìn như nhựa. normalScale.y âm vì ảnh da xếp từ trên xuống: để dương thì mọi khối cơ lộn chiều dọc, ngực phẳng, bóng nằm sai bên
const SKIN = (map, normalMap, nep) => mixed(new MeshPhysicalMaterial({ map, normalMap, normalScale: new Vector2(1, -1), roughness: 0.55, sheen: 0.08, sheenRoughness: 0.5, sheenColor: new Color(1, 0.7, 0.58), specularIntensity: 0.5 }), 'da', {
  vs: 'attribute vec3 aE, aC; centroid varying vec3 vE, vC; varying vec3 vP; varying float vLung;', vm: 'vE = aE; vC = aC; vP = transformed; vLung = smoothstep(.1, -.7, objectNormal.z);', fs: `centroid varying vec3 vE, vC; varying vec3 vP; varying float vLung; uniform sampler2D uNep; uniform float uGia, uXuong; float loang; float bam(vec3 p) { p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); } float gon(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(bam(i), bam(i + vec3(1, 0, 0)), f.x), mix(bam(i + vec3(0, 1, 0)), bam(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(bam(i + vec3(0, 0, 1)), bam(i + vec3(1, 0, 1)), f.x), mix(bam(i + vec3(0, 1, 1)), bam(i + vec3(1, 1, 1)), f.x), f.y), f.z); }`, u: { uGia, uXuong, uNep: { value: nep } },
  map: `vec3 g = mix(vC, texture2D(map, vMapUv).rgb, max(min(1.0, vE.x * 1.7), uVan * .35 * vE.y)); g *= mix(vec3(1.0), pow(vec3(texture2D(uNep, (vMapUv - vec2(.02, .05)) / vec2(.34, .32)).r * 2.0), vec3(1.4, 2.25, 2.35)) * 1.15, uGia * vE.x); g = mix(g, vec3(.34, .15, .085), .7 * min(uGia, 1.0) * vE.x * smoothstep(2.9, 4.3, g.r / g.g)); loang = gon(vP * 22.0) * .5 + gon(vP * 58.0 + 7.0) * .3 + gon(vP * 160.0 + 3.0) * .2 - .5; g *= 1.0 + loang * vec3(.09, .22, .26) * (1.0 + uGia * mix(.9, .4, vE.x)); diffuseColor.rgb *= mix(vec3(dot(g, vec3(.3, .55, .15))), g, .6 - .15 * uGia) * mix(vec3(1.18, 1.14, 1.14), vec3(1.17, 1.155, 1.16), uGia); diffuseColor.rgb = mix(vec3(.80, .81, .84), diffuseColor.rgb, max(smoothstep(TAT, TAT + .002, vP.y), step(.19, abs(vP.x))));`.replaceAll('TAT', TAT.toFixed(3)),
  norm: ShaderChunk.normal_fragment_maps.replace('mapN.xy *= normalScale;', 'float noi = max(max(smoothstep(.55, .95, vE.x) * .6, uVan * (.6 + .9 * uVan + .4 * vLung) * vE.y), .9 * uXuong * smoothstep(.08, .1, vMapUv.x) * (1.0 - smoothstep(.18, .2, vMapUv.x)) * smoothstep(.585, .61, vMapUv.y) * (1.0 - smoothstep(.675, .69, vMapUv.y))), khe = mix(1.0, mapN.z * .35 + .65, noi); mapN.z = sqrt(max(.05, 1.0 - dot(mapN.xy, mapN.xy))); mapN.xy *= normalScale * noi; tbn = mat3(normalize(tbn[0]), normalize(tbn[1]), tbn[2]);') + '\nroughnessFactor = .56 + .3 * loang + .1 * uGia;\nif (uGia > .01) { vec3 q = vP * vec3(32.0, 95.0, 32.0), px = dFdx(vViewPosition), py = dFdy(vViewPosition), r1 = cross(py, normal), r2 = cross(normal, px); float h = (gon(q) + .5 * gon(q * vec3(2.3, 1.9, 2.3) + 9.0)) * .00015 * uGia * (1.0 - vE.x), det = dot(px, r1); normal = normalize(abs(det) * normal + sign(det) * (dFdx(h) * r1 + dFdy(h) * r2)); }\n', oc: 'mix(mix(.35, 1.0, vO), 1.0, .55 * smoothstep(.8, 1.0, vE.x)) * khe',
  vien: 'vec3(.2, .15, .1) * (1.0 - .88 * vE.x)', // kéo đèn viền xanh về trắng ấm, không thì lưng có vệt tím; mặt gần như không nhận, không thì sống mũi có vệt
  end: 'reflectedLight.indirectDiffuse *= vec3(1.06, .97, .9); reflectedLight.indirectSpecular *= vec3(1.0, .82, .68);' + QUANH('(mix(vec3(1.0, .82, .74), vec3(1.0, .88, .82), vLung) * qu + vec3(.10, .028, .014) * (1.0 - .8 * vLung) * exp(-kl * kl * 8.0))', 'mix(.35, .95, vLung)'), // chỗ khuất sáng kéo về nâu ấm: phòng chụp nền xanh nên bóng trên da ngả xám như dính bẩn; da cho ánh sáng lọt qua: chỗ chuyển từ sáng sang tối ửng đỏ nhẹ, không như nhựa
});
// Vải: vE.x = khoảng cách (cm) tới mép (kẻ đường may), vE.y = tới cạp quần hay gấu áo (2,4 cm đầu là dải xanh)
const VAI = () => mixed(new MeshPhysicalMaterial({ roughness: 0.8, sheen: 0.22, sheenRoughness: 0.45, sheenColor: new Color('#aebcff').multiplyScalar(0.35), side: DoubleSide }), 'vai', { vien: '.15', oc: 'mix(.55, 1.0, vO)', end: QUANH('vec3(1.3 * qu)', 'mix(.35, .95, vLung)'), // khe đũng, dưới ngực áo, sau lưng không đen kịt
  vs: 'attribute vec3 aE; attribute float aS; varying vec3 vE; varying float vS, vLung;', vm: 'vE = aE; vS = aS; vLung = smoothstep(.1, -.7, objectNormal.z);', u: { uVai: { value: new Color('#3c4566') }, uCap: { value: new Color('#2F6BF6') } },
  color: `float w = max(fwidth(vE.x), 1e-4), k = vE.y, wk = max(fwidth(k), 1e-4); diffuseColor.rgb = mix(uVai, uCap, 1.0 - smoothstep(2.4 - wk * .7, 2.4 + wk * .7, k)) * (1.0 - .38 * smoothstep(.07 + w, .07 - w * .2, abs(vE.x - 1.0)) * step(2.4, k));`,
  fs: 'varying vec3 vE; varying float vS, vLung; uniform vec3 uVai, uCap;',
});
const EYE = (map) => mixed(new MeshPhysicalMaterial({ map, roughness: 0.25, specularIntensity: 0.3, clearcoat: 0.3, clearcoatRoughness: 0.05, color: new Color(0.9, 0.9, 0.9) }), 'mat');
const DEN = new Color('#3a2920'), BAC = new Color('#e4e0da'), HAIR = (map) => mixed(new MeshPhysicalMaterial({ map, roughness: 0.55, specularIntensity: 0.8, side: DoubleSide }), 'toc', { vien: '.2', norm: '#include <normal_fragment_maps>\nif (vM > .1 && vM < .7) normal = normalize(mix(normal, vec3(0.0, .35, .94), .8));', vs: 'attribute vec3 aE; varying float vM;', vm: 'vM = aE.x;', fs: 'varying float vM; uniform float uGia;', u: { uGia }, color: 'if (vM > .1) { diffuseColor.rgb = vM > .7 ? vec3(.032, .018, .013) : mix(vec3(.05, .029, .02), vec3(.37, .34, .31), min(uGia, 1.0)); soi.g = 1.0; }', map: 'vec4 soi = texture2D(map, vMapUv); float ro = 1.0 - .55 * min(uGia, 1.0); soi.rgb = mix(vec3(.62), soi.rgb, ro); diffuseColor *= soi;', oc: 'vO * mix(mix(1.0, .6, ro), 1.1, smoothstep(.35, .75, soi.g))', end: 'reflectedLight.directSpecular *= .35 + .65 * ro; reflectedLight.indirectSpecular *= .35 + .65 * ro;' }); // tóc, chân mày (vM .5; pháp tuyến quay về máy quay, không thì mép dưới tối đen như miếng dán) và viền mi (vM 1, luôn sậm), bạc dần từ 45 tuổi; tóc bạc xốp hơn, bớt bóng kẻo nhìn như kim loại

// Quầng xanh của dáng hôm nay: vẽ trước, thân người vẽ đè lên sau nên chỉ còn lộ phần đã nhỏ đi. Độ trong = độ sáng để nền trang vẫn thấy qua
const uA = { value: 0 }, AURA = () => mixed(new MeshStandardMaterial({ depthWrite: false, depthTest: false, blending: AdditiveBlending }), 'bong', { u: { uT: { value: 0 }, uA }, fs: 'uniform float uA;', end: 'reflectedLight.directDiffuse = reflectedLight.indirectDiffuse = reflectedLight.directSpecular = reflectedLight.indirectSpecular = vec3(0.0); totalEmissiveRadiance = vec3(.10, .27, 1.0); diffuseColor.a = uA * (.20 + .62 * pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 1.4));' });
// Thước dây: vạch mỗi 1 cm đúng theo chu vi thật; dời gần mắt 3 cm khi so độ sâu để không chìm vào vải, tay che phía trước vẫn che
const TAPE = () => new ShaderMaterial({ side: DoubleSide, uniforms: { uL: { value: 1 }, uW: { value: 0 } },
  vertexShader: 'attribute vec2 aU; varying vec2 vU; varying float vS; uniform float uL; void main() { vU = vec2(aU.x * uL, aU.y); vec4 mv = modelViewMatrix * vec4(position, 1.0); vS = normalize(normalMatrix * normal).z; gl_Position = projectionMatrix * mv; vec4 c = projectionMatrix * (mv + vec4(0.0, 0.0, 0.03, 0.0)); gl_Position.z = c.z / c.w * gl_Position.w; }',
  fragmentShader: `varying vec2 vU; varying float vS; uniform float uL, uW; void main() { if (vU.x > uL * uW) discard; float f = fwidth(vU.x), d = abs(fract(vU.x + .5) - .5), k = floor(vU.x + .5), len = mod(k, 10.0) < .5 ? .95 : mod(k, 5.0) < .5 ? .62 : .36;
    float t = (1.0 - smoothstep(.07 - f * .5, .07 + f * .5, d)) * step(vU.y, len) * (1.0 - smoothstep(.25, .5, f)); vec3 c = mix(vec3(.96, .97, 1.0), vec3(.09, .15, .50), t); c = mix(c, vec3(.27, .49, 1.0), step(uL * uW - 1.6, vU.x) + step(.93, vU.y) * .8); gl_FragColor = vec4(c * (.62 + .38 * abs(vS)), 1.0); }` });

// Bóng mờ quanh hai bàn chân cho người đứng hẳn trên bục. uC: tâm hai bàn chân (x, -z)
const BONGCHAN = (uC) => new ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uC }, vertexShader: 'varying vec2 vP; void main() { vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: 'varying vec2 vP; uniform vec2 uC[2]; void main() { float a = 0.0; for (int i = 0; i < 2; i++) { vec2 d = vP - uC[i]; d.x += d.y * sign(uC[i].x) * .22; a = max(a, exp(-dot(d * d, vec2(260.0, 48.0)))); } gl_FragColor = vec4(0.0, 0.0, 0.02, .85 * a); }' });
const tamChan = (P) => [1, -1].map((s) => { let x = 0, z = 0, n = 0; for (let i = 0; i < P.length; i += 3) if (P[i + 1] < 0.02 && P[i] * s > 0) { x += P[i]; z += P[i + 2]; n++; } return new Vector2(x / n, -z / n); });

const LIN = Float32Array.from({ length: 256 }, (_, i) => { const c = i / 255; return c < 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });

// Dựng một người: solve(số đo) → dáng, put(k, dáng) đổ dáng vào vị trí k (0 hôm nay, 1 mục tiêu)
function person(b, da, van, mat, toc, nep) {
  const { get, faces, nhom, trai, noi, meta } = b, vung = get('d.vung'), goc = get('v.goc'), root = new Group(), g = new BufferGeometry(), e = get('d.e'), n = e.length / 2, E = new Float32Array(n * 3), S = new Float32Array(n).fill(-99), at = (ten, arr, size, chuan) => g.setAttribute(ten, new BufferAttribute(arr, size, chuan));
  for (let i = 0; i < n; i++) { E[i * 3] = e[i * 2]; { const o = noi[i] * 3, x = Math.abs(goc[o]), h = goc[o + 1] / meta.H; E[i * 3 + 1] = e[i * 2 + 1] * (!vung[i] && goc[o + 2] < -2 && h > 0.55 && h < 0.73 && x > (meta.vong.eothat ? 2 : 7) ? 0.25 : 1); } /* bớt múi giả ở lưng dưới */ E[i * 3 + 2] = vung[i] || -(Math.abs(goc[noi[i] * 3]) > 19 && goc[noi[i] * 3 + 1] < meta.H * 0.65); if (vung[i] === 1) { const o = noi[i] * 3, z = goc[o + 2] + 4.5; S[i] = Math.abs(goc[o]) > 7 ? z : Math.sign(z) * 99; } } // S: trước sau (cm) tính từ đường sườn quần, để kẻ sọc
  at('uv', trai(get('d.uv'), 2), 2); at('aO', trai(get('d.ao'), 1), 1, true); at('aC', trai(Float32Array.from(get('d.mau'), (v) => LIN[v]), 3), 3); at('aE', trai(E, 3), 3); at('aS', trai(S, 1), 1); for (const k of ['position', 'aP', 'normal', 'aN']) at(k, new Float32Array(g.attributes.uv.count * 3), 3);
  g.setIndex(new BufferAttribute(faces, 1)); nhom.forEach(([a, len], i) => len && g.addGroup(a, len, i));
  const hair = [0, 1, 2].map(() => HAIR(toc)), ma = AURA(), than = Object.assign(new Mesh(g, [SKIN(da, van, nep), VAI(), EYE(mat), ...hair]), { castShadow: true, receiveShadow: true, customDepthMaterial: depth }), aura = Object.assign(new Mesh(g, nhom.map(() => ma)), { renderOrder: -1, visible: false }); for (const m of [than, aura]) { m.frustumCulled = false; root.add(m); } // hair: mày và mi, tóc trẻ, tóc ép thấp cho người lớn tuổi (chỉ nam có)

  const uC = { value: [new Vector2(), new Vector2()] }, bong = new Mesh(new PlaneGeometry(1.2, 1.1), BONGCHAN(uC)); bong.rotation.x = -Math.PI / 2; bong.position.y = 0.0015; root.add(bong);
  bong.onBeforeRender = () => uC.value.forEach((c, i) => c.lerpVectors(slot[0].chan[i], slot[1].chan[i], uT.value));

  const giay = Object.assign(new Mesh(new BufferGeometry(), new MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: DoubleSide })), { castShadow: true, receiveShadow: true, frustumCulled: false }); root.add(giay);
  const slot = [], solve = (M) => { const { P, N, rings, van, xuong, gia } = b.shape(M, true), c = rings.neck.pts; let y = 0, z = 0; for (let i = 0; i < c.length; i += 3) { y += (c[i + 1] * 3) / c.length; z += (c[i + 2] * 3) / c.length; } return { P, N, M, van, xuong, gia, co: [y, z], chan: tamChan(P), rings: Object.fromEntries(LAB.map(([k]) => [k, rings[k].pts])) }; };
  const put = (k, D) => { slot[k] = D; if (!k) { giay.geometry.dispose(); giay.geometry = giayTap(D.P); } const { position, aP, normal, aN } = g.attributes, [p, q] = k ? [aP, aN] : [position, normal]; p.array.set(D.P); q.array.set(D.N); p.needsUpdate = q.needsUpdate = true; const tuoi = D.M.age || 30, thap = nhom[5][1] > 0 && tuoi >= 60; hair.forEach((m, i) => { m.color.lerpColors(DEN, BAC, clamp((tuoi - 45) / 30, 0, 1)); m.visible = [true, !thap, thap][i]; aura.material[3 + i] = m.visible ? ma : undefined; }); }; // nam từ 60 tuổi tóc ép thấp
  const pha = (A, C, t) => { if (!t) return A; const o = new Float32Array(A.length); for (let i = 0; i < o.length; i++) o[i] = A[i] + (C[i] - A[i]) * t; return o; };
  const blend = (A, C, t) => (!t || A === C ? A : { P: pha(A.P, C.P, t), N: pha(A.N, C.N, t), van: lerp(A.van, C.van, t), xuong: lerp(A.xuong, C.xuong, t), gia: lerp(A.gia, C.gia, t), co: pha(A.co, C.co, t), chan: C.chan, rings: Object.fromEntries(Object.keys(A.rings).map((k) => [k, pha(A.rings[k], C.rings[k], t)])), M: { ...C.M, cm: lerp(A.M.cm, C.M.cm, t) } }); // dáng ở giữa A và C, để chuyển mượt từ dáng đang thấy
  const M4 = root.matrixWorld, v = new Vector3(), ring = (k, t) => { const o = pha(slot[0].rings[k], slot[1].rings[k], t).slice(), d = uDau.value; for (let i = 0; i < o.length; i += 3) { v.fromArray(o, i); const a = d.x * MathUtils.smoothstep(v.y, d.y, d.z), z = v.z - d.w; v.set(v.x * Math.cos(a) + z * Math.sin(a), v.y, d.w + z * Math.cos(a) - v.x * Math.sin(a)).applyMatrix4(M4).toArray(o, i); } return o; }; // vòng đo k ở góc xoay hiện tại, vòng cổ ngoái theo đầu
  return { root, aura, slot, solve, put, blend, ring };
}

// Đôi giày tập ôm ngoài bàn chân của lưới: xếp các lát ngang từ gót (t = 0) tới mũi (t = 1). RO: bề ngang so với chỗ rộng nhất, CAO: cao tới đâu (m). Đế trắng, một đường xanh chạy quanh
const RO = [[0, 0.06], [0.012, 0.32], [0.04, 0.53], [0.1, 0.67], [0.2, 0.74], [0.34, 0.76], [0.52, 0.88], [0.7, 1], [0.82, 0.98], [0.9, 0.85], [0.955, 0.64], [0.985, 0.4], [1, 0.08]], CAO = [[0, 0.05], [0.03, 0.07], [0.14, 0.08], [0.26, 0.095], [0.4, 0.09], [0.56, 0.068], [0.74, 0.051], [0.88, 0.043], [0.96, 0.035], [1, 0.024]];
const noiSuy = (B, t) => { let i = 1; while (i < B.length - 1 && B[i][0] < t) i++; const [a, u] = B[i - 1], [b, v] = B[i], k = (t - a) / (b - a); return u + (v - u) * k * k * (3 - 2 * k); };
function giayTap(P) {
  const V = [], M = [], I = [], LAT = 48, GOC = 40; for (const d of [1, -1]) {
    const L = []; for (let i = 0; i < P.length; i += 3) if (P[i] * d > 0 && P[i + 1] < 0.045 && Math.abs(P[i]) < 0.35) L.push([P[i], P[i + 2]]); let mx = 0, mz = 0, xx = 0, xz = 0, zz = 0; for (const [x, z] of L) { mx += x / L.length; mz += z / L.length; } for (const [x, z] of L) { xx += (x - mx) ** 2; xz += (x - mx) * (z - mz); zz += (z - mz) ** 2; }
    const a = 0.5 * Math.atan2(2 * xz, zz - xx), [ux, uz] = [Math.sin(a), Math.cos(a)], S = L.map(([x, z]) => (x - mx) * ux + (z - mz) * uz), T = L.map(([x, z]) => (x - mx) * uz - (z - mz) * ux), s0 = Math.min(...S) - 0.007, s1 = Math.max(...S) + 0.003, tam = (Math.min(...T) + Math.max(...T)) / 2, rong = (Math.max(...T) - Math.min(...T)) / 2 + 0.003, o = V.length / 3;
    for (let i = 0; i <= LAT; i++) { const t = (1 - Math.cos((Math.PI * i) / LAT)) / 2, w = rong * noiSuy(RO, t), h = noiSuy(CAO, t), s = s0 + (s1 - s0) * t; for (let j = 0; j <= GOC; j++) { const g = (Math.PI * j) / GOC, c = Math.cos(g), n = Math.sin(g), de = j < 4 || j > GOC - 4, y = de ? [0, 0.005, 0.014, 0.019][Math.min(j, GOC - j)] : 0.019 + (h - 0.019) * Math.min(1, ((n - Math.sin((Math.PI * 4) / GOC)) / (1 - Math.sin((Math.PI * 4) / GOC))) ** 0.62), x = de ? Math.sign(c) * w * [0.93, 1.03, 1.05, 1.03][Math.min(j, GOC - j)] : Math.sign(c) * w * Math.abs(c) ** 0.62, k = tam + x; V.push(mx + s * ux + k * uz, y, mz + s * uz - k * ux); const m = de && Math.min(j, GOC - j) === 3 ? [0.02, 0.1, 0.85] : [0.88, 0.89, 0.92]; M.push(...m); } }
    for (let i = 0; i < LAT; i++) for (let j = 0; j < GOC; j++) { const p = o + i * (GOC + 1) + j, q = p + GOC + 1; I.push(p, p + 1, q, p + 1, q + 1, q); }
    for (const i of [0, LAT]) { const p = o + i * (GOC + 1); for (let j = 1; j < GOC; j++) I.push(...(i ? [p, p + j, p + j + 1] : [p, p + j + 1, p + j])); }
  }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(Float32Array.from(V), 3)); g.setAttribute('color', new BufferAttribute(Float32Array.from(M), 3)); g.setIndex(I); g.computeVertexNormals(); return g;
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
  const css = getComputedStyle(document.documentElement), accent = new Color((css.getPropertyValue('--accent') || '#3B76FF').trim());
  const ren = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }), cv = ren.domElement;
  ren.setPixelRatio(Math.min(2, devicePixelRatio)); ren.shadowMap.enabled = true; ren.shadowMap.type = PCFShadowMap; ren.toneMapping = NeutralToneMapping; ren.toneMappingExposure = 1.18;
  box.append(cv); cv.className = 'bf-cv'; cv.tabIndex = 0; cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', 'Người 3D theo chỉ số đã nhập. Kéo ngang hoặc bấm phím mũi tên để xoay');
  const scene = new Scene(), cam = new PerspectiveCamera(20, 1, 0.5, 30), home = cam.clone(), turn = new Group(), band = tapeMesh(); scene.add(turn, band);

  // Phòng chụp: các tấm hắt sáng quanh người (chỉ dùng làm ánh sáng môi trường, không hiện ra)
  const room = new Scene(), panel = (c, i, w, h, x, y, z) => { const m = new Mesh(new BoxGeometry(w, h, 0.05), new MeshBasicMaterial({ color: new Color(c).multiplyScalar(i) })); m.position.set(x, y, z); m.lookAt(0, 1.2, 0); room.add(m); };
  room.add(new Mesh(new SphereGeometry(12, 24, 16), new MeshBasicMaterial({ color: new Color('#1b2450').multiplyScalar(1.1), side: BackSide })));
  panel('#fff3e6', 9, 3.4, 3.4, -3.6, 4.2, 4.2); panel('#dfe8ff', 3.2, 3, 4, 5, 2, 3.5); panel('#5f8dff', 10, 1.2, 4.5, 4.6, 2.4, -4); panel('#5f8dff', 8, 1.2, 4.5, -4.8, 2.4, -3.6); panel('#ffffff', 4, 5, 2, 0, 7, 0); panel('#a08a86', 1, 8, 8, 0, -3, 0);
  const pm = new PMREMGenerator(ren); scene.environment = pm.fromScene(room, 0.03).texture; scene.environmentIntensity = 0.38; pm.dispose();
  const light = (c, i, x, y, z) => { const l = new DirectionalLight(c, i); l.position.set(x, y, z); l.target.position.set(0, 0.95, 0); scene.add(l, l.target); return l; };
  const key = light('#fff4ea', 5.2, -3.3, 3.2, 1.7); key.castShadow = true; key.shadow.mapSize.setScalar(1024); Object.assign(key.shadow.camera, { left: -1.25, right: 1.25, top: 1.35, bottom: -1.35, near: 1, far: 8 }); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.02; key.shadow.radius = 11; key.shadow.intensity = 0.5; // bóng mềm và nhạt: bóng ngón tay trên đùi không thành vệt
  light('#86aaff', 4.6, 2.6, 2.1, -3); light('#a3bcff', 2.8, -2.8, 1.8, -2.6); light('#ffe6d2', 1.15, 2.2, 1.5, 3.2); // hai đèn viền sau lưng, một đèn phụ trước mặt bên phải

  // Bục tròn với vành sáng
  const disc = new Mesh(new CylinderGeometry(0.62, 0.66, 0.06, 96), new MeshStandardMaterial({ color: '#0f1c52', roughness: 0.46, metalness: 0.7, envMapIntensity: 0.6 })); disc.position.y = -0.03; disc.receiveShadow = true; scene.add(disc);
  const halo = new Mesh(new TorusGeometry(0.625, 0.005, 8, 128), new MeshBasicMaterial({ color: accent.clone().multiplyScalar(1.6) })); halo.rotation.x = Math.PI / 2; halo.position.y = -0.002; scene.add(halo);

  // Lớp chữ trên hình: thước chiều cao bên trái, số đo từng vòng bên phải (bấm vào thì thước dây quấn đúng chỗ đo)
  const rule = document.createElement('div'); rule.className = 'bf-rule'; rule.innerHTML = `<svg aria-hidden="true"><g class="ax"></g>${LAB.map(([k]) => `<g class="ld" data-k="${k}"><path/><circle r="3"/></g>`).join('')}</svg><div class="bf-so" role="group" aria-label="Số đo các vòng, đơn vị cm">${LAB.map(([k, t]) => `<button type="button" data-k="${k}" aria-pressed="false"><span>${t}</span><b></b></button>`).join('')}</div>`; box.append(rule);
  const axis = rule.querySelector('.ax'), svg = rule.firstChild, tag = Object.fromEntries(LAB.map(([k]) => [k, { btn: rule.querySelector(`button[data-k=${k}]`), num: rule.querySelector(`button[data-k=${k}] b`), line: rule.querySelector(`.ld[data-k=${k}] path`), dot: rule.querySelector(`.ld[data-k=${k}] circle`), y: 0 }]));

  let P = null, sex = '', H = 1.7, W = 0, HH = 0, rot = still ? 0.35 : -0.75, spin = 0, intro = !still, drag = null, moved = 0, raf = 0, last = 0, clock = 0, vis = true, t = 0, view = [0.5, 0], aimAt = [0.5, 0], sel = '', wrap = 0, tween = null, next = null, seq = 0, busy = 0, dirty = true, until = 0;
  const REST = 24000, kick = (ms = REST) => { until = Math.max(until, performance.now() + ms); if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  const fit = () => {
    const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return false;
    if (w !== W || h !== HH) { ren.setSize(w, h, false); svg.setAttribute('viewBox', `0 0 ${w} ${h}`); W = w; HH = h; dirty = true; }
    const need = (H * 1.215) / (2 * Math.tan((cam.fov * Math.PI) / 360)), z = Math.max(need, (need / (w / h)) * 0.62), k = view[1];
    const dx = w < 700 ? 0.05 : 0; // màn hẹp: lúc phóng gần, hình dời sang trái để bàn tay không nằm dưới nhãn
    for (const [c, m] of [[home, 0], [cam, k]]) { c.aspect = w / h; c.position.set(dx * m, H * lerp(0.55, view[0] + 0.03, m), lerp(z, z * 0.32, m)); c.lookAt(dx * m, H * lerp(0.462, view[0], m), 0); c.updateProjectionMatrix(); c.updateMatrixWorld(); }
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
  // Chấm nằm trên mặt trước của thân, cách mép một chút; đường kẻ chéo tới nhãn nên hai chỗ sát nhau (ngực, bắp tay) không chồng lên nhau
  const lines = () => { for (const [k] of LAB) { const g = tag[k]; if (sel && sel !== k) continue; const r = P.ring(k, uT.value), n = r.length / 3; let cx = 0, cz = 0, hi = -1, D = 1e9, x = 0, y = 0; for (let i = 0; i < r.length; i += 3) { cx += r[i] / n; cz += r[i + 2] / n; hi = Math.max(hi, r[i]); } const to = cx + (hi - cx) * ({ neck: 0.45, chest: 0.6, hip: 0.7, thigh: 0.2 }[k] ?? 0.8);
    for (let i = 0; i < r.length; i += 3) if (r[i + 2] >= cz && Math.abs(r[i] - to) < D) { D = Math.abs(r[i] - to); [x, y] = px(cam, r[i], r[i + 1], r[i + 2]); }
    const xe = W - g.w - 6; g.line.setAttribute('d', `M${f1(x)} ${f1(y)}L${f1(Math.max(x, xe - 12))} ${f1(g.y)}H${f1(Math.max(x, xe))}`); g.dot.setAttribute('cx', f1(x)); g.dot.setAttribute('cy', f1(y)); } };
  const numbers = () => { const [A, C] = goal(), M = A.M, G = C.M; for (const [k] of LAB) { const v = lerp(M[k], G[k], t), real = M.real[k] && !t; tag[k].num.textContent = real ? n1(v) : `~${Math.round(v)}`; } };
  const goal = () => (tween ? tween.then : P.slot);

  const pick = (k) => { if (k === sel) return; sel = k || ''; wrap = still ? 1 : 0; rule.classList.toggle('sel', !!sel); for (const [q] of LAB) { tag[q].btn.setAttribute('aria-pressed', q === sel); rule.querySelector(`.ld[data-k=${q}]`).classList.toggle('on', q === sel); }
    if (sel && P) { const r = P.ring(sel, uT.value); let s = 0; for (let i = 1; i < r.length; i += 3) s += r[i]; aimAt = [(s * 3) / r.length / H, 0.6]; } else aimAt = [aimAt[0], 0]; kick(); };
  rule.addEventListener('click', (e) => { const k = e.target.closest('button')?.dataset.k; if (k) pick(k === sel ? '' : k); });

  new ResizeObserver(() => kick()).observe(box);
  cv.addEventListener('pointerdown', (e) => { drag = e.clientX; moved = 0; spin = 0; intro = false; cv.setPointerCapture(e.pointerId); kick(); });
  cv.addEventListener('pointermove', (e) => { if (drag !== null) { const d = (e.clientX - drag) * 0.011; rot += d; spin = d * 60; moved += Math.abs(e.clientX - drag); drag = e.clientX; } kick(); });
  const end = (e) => { if (drag !== null && moved < 5 && e.type === 'pointerup') pick(''); drag = null; if (still) spin = 0; }; cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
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
    if (P) H = lerp(P.slot[0].M.cm, P.slot[1].M.cm, uT.value) / 100; // khung hình cao lên cùng lúc với người
    clock += dt; const e = Math.min(1, dt * 6), calm = clamp((until - now) / 2500, 0, 1);
    view = still ? [...aimAt] : view.map((v, i) => v + (aimAt[i] - v) * e);
    if (!P || !fit()) return;
    if (tween) { tween.k += dt / 0.42; if (tween.k >= 1) settle(); else uT.value = 1 - (1 - tween.k) ** 3; } if (!tween) uT.value = t;
    if (intro) { rot += (0.35 - rot) * Math.min(1, dt * 2.6); if (Math.abs(0.35 - rot) < 0.004) intro = false; } else if (drag === null && spin) { rot += spin * dt; spin *= Math.exp(-4 * dt); if (Math.abs(spin) < 0.02) spin = 0; }
    turn.rotation.y = rot; turn.updateMatrixWorld(); uVan.value = lerp(P.slot[0].van, P.slot[1].van, uT.value); uXuong.value = lerp(P.slot[0].xuong, P.slot[1].xuong, uT.value); uGia.value = lerp(P.slot[0].gia, P.slot[1].gia, uT.value); uTho.value = still ? 0 : 0.0022 * Math.sin(clock * 1.5) * calm; uNguc.value = H * 0.72;
    const [y, z] = P.slot[0].co.map((v, i) => lerp(v, P.slot[1].co[i], uT.value)); uDau.value.set(0, ...vungCo(H, [y, z]));
    uA.value = tween ? 0 : clamp(t * 4, 0, 1); P.aura.visible = uA.value > 0;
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
