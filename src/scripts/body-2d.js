// Nhân vật trong công cụ phân tích cơ thể: tranh phẳng, không phải 3D. Mỗi dáng mẫu (MAU ở body-figure.js) có sáu tranh quanh người ở public/assets/nguoi/, làm bằng tools/3d/ve/.
// Người xem ít khi trùng dáng mẫu: lấy tranh của dáng gần nhất rồi kéo giãn theo bảng số đi kèm (<mã>.json), nên cổ, tay, eo, đùi to nhỏ đúng tỉ lệ số đo. WebGL chỉ để kéo giãn tấm ảnh; máy không có thì hiện ảnh nguyên.
import { xepNhan, MAU, ANH, DO, dangMau, measures, mix } from './body-figure.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
const { W, H, cot, hang } = ANH, NUT = cot * hang, TAI = `${(document.documentElement.dataset.base || '').replace(/\/$/, '')}/assets/nguoi/`, V = `?v=${import.meta.env.PUBLIC_BUILD}`; // ảnh và bảng số phải cùng bản với code này
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
// Sáu góc theo chiều xoay: [đuôi tên ảnh, thứ tự trong bảng số, tên đọc cho người dùng trình đọc màn hình]
const GOC = [['', 0, 'phía trước'], ['-cheophai', 5, 'chếch phải'], ['-phai', 3, 'bên phải'], ['-sau', 1, 'sau lưng'], ['-ben', 2, 'bên trái'], ['-cheo', 4, 'chếch trái']];
const LAB = [['neck', 'Cổ'], ['arm', 'Bắp tay'], ['chest', 'Ngực'], ['waist', 'Eo'], ['hip', 'Mông'], ['thigh', 'Đùi'], ['calf', 'Bắp chân']];
const n1 = (v) => (Math.round(v * 10) / 10).toLocaleString('vi-VN'), f1 = (v) => v.toFixed(1);

// Chỗ của điểm cao f, lệch ngang x (phần của chiều cao người) trên khung hình W × H, đúng máy quay lúc vẽ tranh
const chieu = (f, x = 0) => { const k = H / 0.35266 / (3.4443 - 0.02553 * (f - 0.55)); return [W / 2 + x * k, H / 2 - (0.99967 * (f - 0.55) + 0.08796) * k]; };

// Phần vẽ: mỗi lớp là một tranh trên lưới cot × hang nút, d là độ dời từng nút. Các lớp cộng vào nhau (tổng phần = 1) nên lúc chuyển tranh người không bị trong đi; quầng xanh và bục nằm sau cùng
function hoaSi(cv, lai) {
  const gl = cv.getContext('webgl2', { antialias: false }); if (!gl) { const c = cv.getContext('2d'); return { ve(L) { c.clearRect(0, 0, cv.width, cv.height); for (const { anh, o, a, quang } of [...L].reverse()) if (!quang && anh) { c.globalAlpha = a; c.drawImage(anh, ...o.map((v, i) => v * (i % 2 ? cv.height : cv.width))); } } }; }
  let U, bd, kho; const VS = '#version 300 es\nin vec2 p, d; uniform vec4 o; uniform float z; out vec2 u; void main() { u = p; vec2 q = o.xy + (p + d) * o.zw; gl_Position = vec4(q.x * 2.0 - 1.0, 1.0 - q.y * 2.0, z, 1.0); }';
  // Quầng: bóng xanh của dáng hôm nay, đậm dần ra mép. Bóng dưới chân, hình soi trên sàn trong suốt hơn 0,9 nên không dính vào
  const FS = '#version 300 es\nprecision highp float; in vec2 u; uniform sampler2D t; uniform float a, quang; out vec4 c; void main() { c = texture(t, u, -0.4) * a; if (quang > 0.0) { float k = smoothstep(.9, 1.0, c.a / a) * (.30 + .85 * (1.0 - textureLod(t, u, 4.5).a)) * a; c = vec4(vec3(.25, .47, 1.0) * k, k * .7); } }';
  const khoi = () => {
    const P = gl.createProgram(); for (const [k, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const h = gl.createShader(k); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(P, h); } gl.bindAttribLocation(P, 0, 'p'); gl.bindAttribLocation(P, 1, 'd'); gl.linkProgram(P); if (!gl.getProgramParameter(P, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(P)); gl.useProgram(P); U = Object.fromEntries(['o', 'z', 'a', 'quang'].map((k) => [k, gl.getUniformLocation(P, k)]));
    const p = [], I = []; for (let r = 0; r < hang; r++) for (let c = 0; c < cot; c++) { p.push(c / (cot - 1), r / (hang - 1)); if (r && c) { const i = r * cot + c; I.push(i - cot - 1, i - cot, i - 1, i - 1, i - cot, i); } }
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(p), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ARRAY_BUFFER, (bd = gl.createBuffer())); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(I), gl.STATIC_DRAW); gl.enable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); kho = new Map();
  }; khoi(); cv.addEventListener('webglcontextlost', (e) => e.preventDefault()); cv.addEventListener('webglcontextrestored', () => { khoi(); lai(); });
  // Độ sâu z: số đo trái ngược nhau (đùi 100, mông 60) làm lưới gấp lên chính nó, chỗ gấp chỉ tô một lần cho khỏi cháy sáng
  // Tranh đã đưa lên GPU: giữ mười tấm dùng gần nhất (mỗi tấm ~6 MB)
  const tam = (anh) => { let t = kho.get(anh); kho.delete(anh); if (!t) { t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, anh); gl.generateMipmap(gl.TEXTURE_2D); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); } kho.set(anh, t); if (kho.size > 10) { const [cu, x] = kho.entries().next().value; gl.deleteTexture(x); kho.delete(cu); } return t; };
  const khong = new Float32Array(NUT * 2);
  return { ve(L) { if (gl.isContextLost()) return; gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); L.forEach(({ anh, d, o, a, sau, quang = 0 }, i) => { if (sau) gl.blendFunc(gl.ONE_MINUS_DST_ALPHA, gl.ONE); else gl.blendFunc(gl.ONE, gl.ONE); gl.bindTexture(gl.TEXTURE_2D, tam(anh)); gl.bufferData(gl.ARRAY_BUFFER, d || khong, gl.DYNAMIC_DRAW); gl.uniform4fv(U.o, o); gl.uniform1f(U.z, 0.9 - i * 0.02); gl.uniform1f(U.a, a); gl.uniform1f(U.quang, quang); gl.drawElements(gl.TRIANGLES, (cot - 1) * (hang - 1) * 6, gl.UNSIGNED_SHORT, 0); }); } };
}

// Các dáng mẫu của một giới. cho: chỗ của dáng trên mặt phẳng khối mỡ – khối nạc, để tìm dáng gần nhất; người từ 57 tuổi dùng bộ tranh tóc bạc
const cho = (M) => { const h = (M.cm / 100) ** 2, mo = (M.kg * M.bf) / 100 / h; return [Math.log(mo + 3) * 8, M.kg / h - mo]; }, bo = {};
const dang = (nu) => { const sex = nu ? 'nu' : 'nam'; return (bo[sex] ||= MAU[sex].map((m) => { const M = dangMau(sex, m, ANH.cm[sex]); return { ma: `${sex}-${m[0]}`, x: m[4] || {}, M, cho: cho(M), gia: M.age > 57, tranh: [] }; })); };
const chon = (M, cu) => { const [x, y] = cho(M), xa = (e) => Math.hypot(e.cho[0] - x, e.cho[1] - y) - (e === cu ? 0.3 : 0); return dang(M.nu).filter((e) => e.gia === M.age > 57).reduce((m, e) => (xa(e) < xa(m) ? e : m)); }; // cu: tranh đang hiện, hơn hẳn mới đổi để kéo thanh không nhấp nháy
// Vòng chỉ ước tính thì hình theo nét của các dáng mẫu ở gần: ít mỡ, nhiều cơ thì vai rộng, tay to như dáng V-shape, không bị kéo về mức trung bình. Vòng đã đo (that) thì hình đúng theo số. Chữ số bên cạnh luôn lấy từ measures(), không qua đây
const net = (M, that) => {
  if (M.mau) return M; const [x, y] = cho(M), U = measures({ sex: M.nu ? 'nu' : 'nam', age: M.age, cm: M.cm, kg: M.kg, bf: M.bf }, 0), T = {}, o = { ...M }; let s = 0;
  for (const e of dang(M.nu)) if (e.gia === M.age > 57 && e.ma !== 'nu-dongho') { const w = ((e.cho[0] - x) ** 2 + (e.cho[1] - y) ** 2 + 0.3) ** -2; s += w; for (const k in e.x) T[k] = (T[k] || 0) + w * (e.x[k] - 1); } // đồng hồ cát là nét riêng, không suy ra từ cân nặng, % mỡ
  for (const k of DO.slice(0, 8)) if (!that[k]) o[k] = U[k] * (1 + (T[k] || 0) / s); o.cangTay = U.cangTay * (o.arm / U.arm) ** 0.6; return o;
};
const lay = (url) => fetch(TAI + url + V).then((r) => { if (!r.ok) throw new Error(`${url}: ${r.status}`); return r; });
const taiSo = (e) => (e.taiSo ||= lay(`${e.ma}.json`).then((r) => r.json()).then((L) => { e.so = L.map(({ s, d, v }) => ({ s, v, d: Int8Array.from(atob(d), (c) => c.charCodeAt(0)) })); }).catch((x) => { e.taiSo = null; throw x; }));
const anhMoi = async (ten) => { const i = new Image(); i.src = `${TAI}${ten}.webp${V}`; await i.decode(); return i; };
const tai = (e, g) => ((e.tranh[g] ||= {}).tai ||= Promise.all([anhMoi(e.ma + GOC[g][0]), taiSo(e)]).then(([i]) => { e.tranh[g].anh = i; }).catch((x) => { e.tranh[g].tai = null; throw x; }));

// Độ dời của từng nút (phần của ảnh) khi dáng mẫu e nhìn ở góc g phải mang số đo M
function doi(e, g, M) {
  const { s, d } = e.so[GOC[g][1]], o = new Float32Array(NUT * 2), L = DO.map((k) => (k === 'FMI' || k === 'FFMI' ? clamp(M[k] - e.M[k], -6, 6) : k === 'cm' ? clamp(Math.log(M.cm / e.M.cm), -0.2, 0.2) : clamp(Math.log(M[k] / M.cm / (e.M[k] / e.M.cm)), ...(k === 'hip' ? [-0.15, 0.15] : [-0.25, 0.25])))); // chặn số đo gõ nhầm: hông 60 cm thì vẫn ra người
  L.forEach((l, k) => { const a = (l * s[k * 2]) / ANH.w, b = (l * s[k * 2 + 1]) / ANH.h, p = k * 2 * NUT; for (let i = 0; i < NUT; i++) { o[i * 2] += a * d[p + i]; o[i * 2 + 1] += b * d[p + NUT + i]; } });
  return o;
}
// Vòng đo k nhìn thấy ở góc g: các điểm trên khung hình, đã dời theo d (doan: từng đoạn liền, phan: bằng bao nhiêu phần cả vòng); vòng khuất thì không có
function vong(e, g, k, d) {
  const [phan, ...L] = e.so[GOC[g][1]].v[k] || [], doan = L.map((L) => { const o = []; for (let i = 0; i < L.length; i += 2) { const u = clamp((L[i] / ANH.w) * (cot - 1), 0, cot - 1.001), v = clamp((L[i + 1] / ANH.h) * (hang - 1), 0, hang - 1.001), a = u | 0, b = v | 0, p = u - a, q = v - b, j = b * cot + a, lech = (c) => lerp(lerp(d[j * 2 + c], d[j * 2 + 2 + c], p), lerp(d[(j + cot) * 2 + c], d[(j + cot) * 2 + 2 + c], p), q); o.push([ANH.x + L[i] + lech(0) * ANH.w, ANH.y + L[i + 1] + lech(1) * ANH.h]); } return o; });
  return Object.assign(doan.flat(), { phan, doan });
}
const cong = (P) => P.reduce((s, p, i) => { if (!i) return `M${f1(p[0])} ${f1(p[1])}`; const a = P[i - 2] || P[i - 1], b = P[i - 1], c = P[i + 1] || p; return `${s}C${[b[0] + (p[0] - a[0]) / 6, b[1] + (p[1] - a[1]) / 6, p[0] - (c[0] - b[0]) / 6, p[1] - (c[1] - b[1]) / 6, ...p].map(f1).join(' ')}`; }, ''); // đường cong mượt qua các điểm

export function mount2D(box) {
  const cv = Object.assign(document.createElement('canvas'), { className: 'bf-cv', tabIndex: 0 }), but = hoaSi(cv, () => kick()), rule = document.createElement('div'); cv.setAttribute('role', 'img'); rule.className = 'bf-rule'; box.append(cv, rule);
  // Lớp chữ trên hình: thước chiều cao bên trái, số đo từng vòng bên phải (bấm vào thì thước dây quấn đúng chỗ đo)
  rule.innerHTML = `<svg aria-hidden="true"><defs><linearGradient id="bfDay" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#8B9BD6"/><stop offset=".28" stop-color="#fff"/><stop offset=".68" stop-color="#F3F5FF"/><stop offset="1" stop-color="#7C8CC9"/></linearGradient><mask id="bfQuan" maskUnits="userSpaceOnUse" x="-999" y="-999" width="9999" height="9999"><path stroke="#fff" fill="none"/></mask></defs><g class="ax"></g><g class="day" mask="url(#bfQuan)"><path class="b"/><path class="n"/><path class="v"/><path class="v5"/></g>${LAB.map(([k]) => `<g class="ld" data-k="${k}"><path/><circle r="3"/></g>`).join('')}</svg><div class="bf-so" role="group" aria-label="Số đo các vòng, đơn vị cm">${LAB.map(([k, t]) => `<button type="button" data-k="${k}" aria-pressed="false"><span>${t}</span><b></b></button>`).join('')}</div><button type="button" class="bf-xoay" aria-label="Xoay người"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 11.5C20.5 9 16.7 7 12 7s-8.5 2-8.5 4.5S7.3 16 12 16h2M11.5 13l3 3-3 3"/></svg></button>`;
  const $ = (q) => rule.querySelector(q), axis = $('.ax'), svg = rule.firstChild, day = $('.day'), tag = Object.fromEntries(LAB.map(([k]) => { const btn = $(`button[data-k=${k}]`), g = $(`.ld[data-k=${k}]`); return [k, { btn, num: btn.lastChild, g, line: g.firstChild, dot: g.lastChild, y: 0 }]; }));
  let A = null, C = null, soA = null, soC = null, t = 0, M0 = null, k0 = 1, g = 0, lop = [], buc = null, ww = 0, hh = 0, gan = 0, ganToi = 0, tamY = H / 2, sel = '', wrap = 0, keo = null, moved = 0, raf = 0, last = 0, vis = true, xep = true, seq = 0;

  // M0 → dáng mới trong 0,42 giây khi vừa nhập số; còn lại là dáng ở vị trí t trên thanh hôm nay → mục tiêu
  const dich = () => mix(A, C, t), hien = () => (M0 && k0 < 1 ? mix(M0, dich(), 1 - (1 - k0) ** 3) : dich());
  const kick = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  const them = (L) => L.forEach((p) => p.then(() => kick(), () => {})); // tải nền, xong tới đâu hiện tới đó
  const can = (v) => new Set([0, 0.25, 0.5, 0.75, 1].map((x) => chon(mix(A, C, x)))), taiQuanh = () => them([...can()].map((e) => tai(e, g)));

  const khung = () => { const s = ((hh / H) * Math.min(1, ww / hh / 0.62)) / lerp(1, 0.32, gan), cx = W / 2 + (ww < 700 ? 42 : 0) * gan, cy = lerp(H / 2, tamY, gan), x = (X) => ww / 2 + (X - cx) * s, y = (Y) => hh / 2 + (Y - cy) * s; return { s, x, y, o: (X, Y, w, h) => [x(X) / ww, y(Y) / hh, (w * s) / ww, (h * s) / hh] }; }; // màn hẹp: lúc phóng gần, hình dời sang trái để bàn tay không nằm dưới nhãn
  const fit = () => { const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return false; if (w !== ww || h !== hh) { const r = Math.min(3, devicePixelRatio || 1); cv.width = Math.round(w * r); cv.height = Math.round(h * r); svg.setAttribute('viewBox', `0 0 ${w} ${h}`); ww = w; hh = h; xep = true; } return true; };

  // Thước chiều cao và nhãn: chỉ tính lại khi dáng, cỡ khung đổi, theo góc nhìn cả người. Nhãn xếp theo ảnh phía trước nên xoay người không nhảy chỗ
  const place = (M, e, d0) => {
    const cu = gan; gan = 0; const K = khung(); gan = cu; const cm = M.cm, y = (h) => K.y(chieu(h / cm)[1]), x0 = Math.max(12, K.x(chieu(0, -62 / cm)[0]) - 26); let o = `<path d="M${f1(x0)} ${f1(y(cm))}V${f1(y(0))}"/>`;
    for (let h = 0; h <= cm - 3; h += 10) { const b = h % 50 === 0; o += `<path d="M${f1(x0)} ${f1(y(h))}h${b ? 9 : 5}"/>${b && h && cm - h > 7 ? `<text x="${f1(x0 + 14)}" y="${f1(y(h) + 4)}">${h}</text>` : ''}`; }
    axis.innerHTML = o + `<path class="top" d="M${f1(x0 - 5)} ${f1(y(cm))}h20"/><text class="top" x="${f1(x0 + 20)}" y="${f1(y(cm) + 5)}">${n1(cm)} cm</text>`;
    const dau = matchMedia('(max-width: 999px)').matches ? 55 : 18, gap = Math.min(matchMedia('(pointer: coarse)').matches ? 44 : 36, (hh - dau - 16) / (LAB.length - 1)), Y = LAB.map(([k]) => { const v = vong(e, 0, k, d0); return K.y(v.reduce((s, p) => s + p[1], 0) / v.length); });
    xepNhan(Y, gap, dau, hh - 16).forEach((v, i) => { const n = tag[LAB[i][0]]; n.y = v; n.w = n.btn.offsetWidth; n.btn.style.transform = `translateY(${f1(v)}px) translateY(-50%)`; }); // màn nhỏ: chừa chỗ cho tiêu đề ở góc trên phải
  };
  // Chấm đo: cánh tay che ngang vòng thì vòng đứt thành nhiều đoạn, chấm vào giữa đoạn bên phải đủ dài để không rơi trúng bàn tay
  const lines = (e, g, d, K) => { for (const [k] of LAB) {
    const n = tag[k]; if (sel && sel !== k) continue; const P = vong(e, g, k, d); n.g.classList.toggle('an', !P.length); if (!P.length) continue;
    const dai = (D) => D.at(-1)[0] - D[0][0], hon = Math.max(...P.doan.map(dai)), S = P.doan.filter((D) => dai(D) > hon * 0.4).at(-1), lo = S[0][0], to = lo + dai(S) * (P.doan.length > 1 ? 0.5 : { neck: 0.72, chest: 0.82, hip: 0.85, thigh: 0.6 }[k] ?? 0.9), p = S.reduce((m, q) => (Math.abs(q[0] - to) < Math.abs(m[0] - to) ? q : m)), x = K.x(p[0]), y = K.y(p[1]), xe = ww - n.w - 6;
    n.line.setAttribute('d', `M${f1(x)} ${f1(y)}L${f1(Math.max(x, Math.min(xe - 12, x + 50)))} ${f1(n.y)}H${f1(Math.max(x, xe))}`); n.dot.setAttribute('cx', f1(x)); n.dot.setAttribute('cy', f1(y)); } };
  // Thước dây: dải rộng 2 cm, vạch mỗi 1 cm đúng theo số đo thật
  const quan = (e, g, d, K, M) => {
    const Q = sel ? vong(e, g, sel, d) : []; day.style.display = Q.length ? '' : 'none'; if (!Q.length) return; const s = Q.doan.map((P) => cong(P.map(([x, y]) => [K.x(x), K.y(y)]))).join(''), dai = f1(M[sel] * Q.phan), r = ((2 * 1436) / M.cm) * K.s, G = rule.querySelector('#bfDay'), m = rule.querySelector('#bfQuan path');
    G.setAttribute('x1', f1(K.x(Q[0][0]))); G.setAttribute('x2', f1(K.x(Q.at(-1)[0]))); m.setAttribute('d', s); m.setAttribute('pathLength', 1); m.style.cssText = `stroke:#fff;stroke-width:${f1(r + 6)};stroke-dasharray:${wrap} 2`;
    [...day.children].forEach((p, i) => { p.setAttribute('d', s); p.setAttribute('pathLength', dai); p.style.strokeWidth = f1(r * [1, 0.86, 0.42, 0.7][i]); });
  };
  const numbers = () => { const M = mix(soA, soC, t); for (const [k] of LAB) tag[k].num.textContent = soA.real[k] && !t ? n1(M[k]) : `~${Math.round(M[k])}`; };
  const ten = () => cv.setAttribute('aria-label', `Người theo chỉ số đã nhập, nhìn ${g === 0 || g === 3 ? '' : 'từ '}${GOC[g][2]}. Bấm phím mũi tên trái, phải để xoay`);

  const pick = (k) => { if (k === sel) return; sel = k || ''; wrap = still ? 1 : 0; rule.classList.toggle('sel', !!sel); for (const [q] of LAB) { tag[q].btn.setAttribute('aria-pressed', q === sel); tag[q].g.classList.toggle('on', q === sel); }
    if (sel && lop.length) { const { e } = lop.at(-1); if (!e.so[GOC[g][1]].v[sel]) xoayToi(0); const P = vong(e, g, sel, doi(e, g, hien())); tamY = P.reduce((s, p) => s + p[1], 0) / P.length; ganToi = 0.6; } else ganToi = 0; kick(); };
  const xoayToi = (n) => { g = n; ten(); if (A) taiQuanh(); kick(); }, xoay = (d = 1) => xoayToi((g + d + GOC.length) % GOC.length);
  rule.addEventListener('click', (e) => { const b = e.target.closest('button'), k = b?.dataset.k; if (k) pick(k === sel ? '' : k); else if (b) xoay(); });
  // Vuốt ngang chừng nào thì người xoay chừng đó, mỗi 52 px sang một góc
  cv.addEventListener('pointerdown', (e) => { keo = e.clientX; moved = 0; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', (e) => { if (keo === null) return; const d = e.clientX - keo; moved = Math.max(moved, Math.abs(d)); if (Math.abs(d) > 52) { keo = e.clientX; xoay(Math.sign(d)); } });
  const tha = (e) => { if (keo !== null && moved < 5 && e.type === 'pointerup') pick(''); keo = null; }; cv.addEventListener('pointerup', tha); cv.addEventListener('pointercancel', tha);
  cv.addEventListener('keydown', (e) => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (e.key === 'Escape') pick(''); if (d) { e.preventDefault(); xoay(d); } });
  new ResizeObserver(() => kick()).observe(box); new IntersectionObserver(([e]) => { vis = e.isIntersecting; if (vis) kick(); }).observe(box);

  function frame(now) {
    raf = 0; const dt = Math.min(0.05, (now - last) / 1000); last = now; if (!A || !fit()) return;
    gan = still || Math.abs(ganToi - gan) < 0.002 ? ganToi : gan + (ganToi - gan) * Math.min(1, dt * 7);
    if (k0 < 1) { k0 = still ? 1 : Math.min(1, k0 + dt / 0.42); xep = true; }
    const M = hien(), tren = lop.at(-1), e = chon(M, tren?.e); if (e.tranh[g]?.anh && (tren?.e !== e || tren.g !== g)) lop.push({ e, g, a: lop.length && !still ? 0 : 1 }); else if (!e.tranh[g]?.tai) them([tai(e, g)]);
    const T = lop.at(-1); if (!T) return; if (T.a < 1) { const a = Math.min(1, T.a + dt / 0.24); for (const l of lop) if (l !== T) l.a *= (1 - a) / (1 - T.a); T.a = a; } if (T.a >= 1) lop = [T];
    const K = khung(), o = K.o(ANH.x, ANH.y, ANH.w, ANH.h), D = lop.map((l) => doi(l.e, l.g, M)), d = D.at(-1);
    const L = lop.map((l, i) => ({ anh: l.e.tranh[l.g].anh, d: D[i], a: l.a, o })), q = clamp(t * 4, 0, 1) * (M0 && k0 < 1 ? 0 : T.a);
    if (q > 0) { const h = chon(A, T.e.tranh[T.g]?.anh && T.e); if (h.tranh[T.g]?.anh) L.push({ anh: h.tranh[T.g].anh, d: doi(h, T.g, A), a: q, o, sau: 1, quang: 1 }); else them([tai(h, T.g)]); }
    if (buc) L.push({ anh: buc, a: 1, o: K.o(0, ANH.buc[0], W, ANH.buc[1]), sau: 1 }); but.ve(L); box.classList.add('co');
    if (xep) { place(M, T.e, T.g === 0 ? d : doi(T.e, 0, M)); xep = false; } rule.classList.toggle('quay', T.a < 1); lines(T.e, T.g, d, K); if (sel) wrap = Math.min(1, wrap + dt / 0.6); quan(T.e, T.g, d, K, mix(soA, soC, t));
    if (vis && (T.a < 1 || k0 < 1 || gan !== ganToi || (sel && wrap < 1))) raf = requestAnimationFrame(frame);
  }
  ten(); anhMoi('buc').then((i) => { buc = i; kick(); }, () => {});
  return {
    // Dáng hôm nay M và mục tiêu G. Tranh của hôm nay phải tải xong mới đổi hình; các tranh trên đường tới mục tiêu tải sau
    set(M, G) { const lan = ++seq, e = chon(M, lop.at(-1)?.e); return tai(e, g).then(() => { if (lan !== seq) return; if (A && !!A.nu === !!M.nu) { M0 = hien(); k0 = 0; } else { M0 = null; k0 = 1; } soA = M; soC = G || M; A = net(M, M.real); C = G ? net(G, M.real) : A; numbers(); xep = true; taiQuanh(); if (!navigator.connection?.saveData) setTimeout(() => { if (lan === seq) for (const d of [1, 5]) them([tai(chon(dich()), (g + d) % 6)]); }, 1500); kick(); }); }, // chỉ giữ lần nhập mới nhất; rảnh thì tải sẵn hai góc kề bên
    at(v) { if (v === t) return; t = v; k0 = 1; if (A) { numbers(); xep = true; } kick(); },
    ring: pick, xoay,
  };
}
