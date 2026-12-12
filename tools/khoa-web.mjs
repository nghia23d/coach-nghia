// Khóa web bằng mật khẩu (web tĩnh, không có server): mã hóa từng trang HTML trong dist bằng AES-256-GCM,
// khóa sinh từ mật khẩu bằng PBKDF2. Trình duyệt chỉ giải mã khi nhập đúng; không có mật khẩu thì mã nguồn trang chỉ là chữ đã mã hóa.
// Nhập đúng 1 lần: khóa đã sinh được nhớ trong localStorage, các trang khác tự mở.
// Mật khẩu: biến SITE_PASSWORD hoặc file .mat-khau (đã gitignore, KHÔNG commit vì repo public). Không có mật khẩu thì không khóa.
// Chạy: node tools/khoa-web.mjs dist   (deploy.sh / deploy-cf.sh tự gọi sau khi build)
// Gỡ khóa: xóa file .mat-khau rồi deploy lại.
import { webcrypto as crypto, createHash } from 'node:crypto';
import { readFile, writeFile, readdir, rm } from 'node:fs/promises';
import { join } from 'node:path';

const ITER = 310000;
const b64 = (u8) => Buffer.from(u8).toString('base64');

export async function khoaTrang(html, key, salt) {
  // CSP của trang thật để trong <meta> sẽ bị bỏ qua sau document.write, nên gắn lên trang khóa (vẫn còn hiệu lực sau khi mở),
  // thêm mã băm của đoạn script mở khóa
  const csp = html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)"/)?.[1];
  const icon = html.match(/<link rel="icon"[^>]*>/)?.[0] || '';
  html = html.replace(/<meta http-equiv="Content-Security-Policy"[^>]*>/, ''); // trùng với CSP ở trang khóa, để lại thì Chrome báo lỗi
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(html)));
  return vo({ salt: b64(salt), iv: b64(iv), ct: b64(ct), iter: ITER }, csp, icon);
}

export async function sinhKhoa(pass, salt) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: ITER, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']);
}

// Trang khóa: tự chứa (CSS + JS nội tuyến), không lộ nội dung, không cho Google lập chỉ mục.
const vo = (d, csp, icon) => { const js = moKhoa(d); const h = createHash('sha256').update(js).digest('base64');
  return `<!DOCTYPE html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex, nofollow"><meta name="theme-color" content="#141A17">${csp ? `<meta http-equiv="Content-Security-Policy" content="${csp.replace("script-src ", `script-src 'sha256-${h}' `)}">` : ''}${icon}<title>Nghĩa PT</title>
<style>*{box-sizing:border-box}[hidden]{display:none!important}html,body{margin:0;min-height:100%;background:#141A17;color:#F2F5EE;font:16px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif}main{min-height:100vh;display:grid;place-items:center;padding:24px}form{width:100%;max-width:360px;display:grid;gap:14px;padding:32px 26px;border:1px solid rgba(255,255,255,.1);border-radius:24px;background:#202823}b{font:italic 800 26px/1 system-ui,sans-serif;letter-spacing:.02em}b i{color:#34E27F;font-style:normal}p{margin:0;color:#A9B3AC;font-size:15px}input,button{font:inherit;min-height:50px;border-radius:999px;padding:0 20px}input{border:1px solid rgba(255,255,255,.16);background:#141A17;color:#F2F5EE}input:focus{outline:2px solid #34E27F;outline-offset:2px}button{border:0;background:#34E27F;color:#111311;font-weight:700;cursor:pointer}button:focus-visible{outline:2px solid #F2F5EE;outline-offset:3px}#e{color:#FF8A80;min-height:1.5em;font-size:14px}.pw{position:relative;display:grid}.pw input{padding-right:84px}#x{position:absolute;right:6px;top:6px;bottom:6px;min-height:0;padding:0 14px;background:rgba(255,255,255,.08);color:#F2F5EE;font-weight:600;font-size:14px}</style></head>
<body><main><form id="f" hidden><b>NGHĨA PT<i>.</i></b><p>Web đang khóa tạm thời. Nhập mật khẩu để xem.</p><label for="p" style="position:absolute;left:-9999px">Mật khẩu</label><div class="pw"><input id="p" type="password" autocomplete="current-password" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="Mật khẩu" required autofocus><button type="button" id="x" aria-label="Hiện mật khẩu" aria-pressed="false">Hiện</button></div><button>Mở khóa</button><p id="e" role="alert"></p></form></main>
<script>${js}</script></body></html>`; };
// Chờ đọc xong trang khóa rồi mới document.open: giải mã bằng khóa đã nhớ xong quá nhanh, lúc trình duyệt còn đọc dở trang
// thì Chrome bỏ qua document.open, nội dung thật bị chèn thêm vào dưới form khóa.
const moKhoa = (d) => `(async()=>{if(document.readyState==='loading')await new Promise((r)=>addEventListener('DOMContentLoaded',r,{once:true}));const D=${JSON.stringify(d)},S=crypto.subtle,u=(s)=>Uint8Array.from(atob(s),(c)=>c.charCodeAt(0)),K='khoa-web-'+D.salt;
const mo=async(raw)=>{const k=await S.importKey('raw',raw,'AES-GCM',false,['decrypt']);const h=new TextDecoder().decode(await S.decrypt({name:'AES-GCM',iv:u(D.iv)},k,u(D.ct)));document.open();document.write(h);document.close()};
const luu=localStorage.getItem(K);if(luu){try{return await mo(u(luu))}catch{localStorage.removeItem(K)}}
const f=document.getElementById('f'),e=document.getElementById('e');f.hidden=false;
const n=f.querySelector('button:not(#x)'),x=document.getElementById('x'),pi=document.getElementById('p');x.onclick=()=>{const an=pi.type==='password';pi.type=an?'text':'password';x.textContent=an?'Ẩn':'Hiện';x.setAttribute('aria-pressed',an);x.setAttribute('aria-label',an?'Ẩn mật khẩu':'Hiện mật khẩu');pi.focus()};if(!S){e.textContent='Trình duyệt này chưa hỗ trợ, mở bằng Chrome hoặc Safari.';return}
f.onsubmit=async(ev)=>{ev.preventDefault();e.textContent='';n.disabled=true;n.textContent='Đang mở…';const b=await S.importKey('raw',new TextEncoder().encode(pi.value.trim()),'PBKDF2',false,['deriveKey']);
const k=await S.deriveKey({name:'PBKDF2',salt:u(D.salt),iterations:D.iter,hash:'SHA-256'},b,{name:'AES-GCM',length:256},true,['decrypt']);const raw=new Uint8Array(await S.exportKey('raw',k));
try{await mo(raw);localStorage.setItem(K,btoa(String.fromCharCode(...raw)))}catch{n.disabled=false;n.textContent='Mở khóa';const moi=await fetch(location.href,{cache:'reload'}).then((r)=>r.text()).catch(()=>'');if(moi&&!moi.includes(D.salt)){e.textContent='Web vừa cập nhật, đang tải lại…';setTimeout(()=>location.reload(),600)}else e.textContent='Sai mật khẩu, thử lại.'}}})()`;

async function matKhau() {
  if (process.env.SITE_PASSWORD) return process.env.SITE_PASSWORD;
  return (await readFile(new URL('../.mat-khau', import.meta.url), 'utf8').catch(() => '')).trim();
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) {
  const dir = process.argv[2] || 'dist';
  const pass = await matKhau();
  if (!pass) { console.log('Không có mật khẩu (.mat-khau / SITE_PASSWORD): web để mở.'); process.exit(0); }
  // salt cố định theo mật khẩu: deploy lại không bắt nhập lại; đổi mật khẩu thì máy nào cũng phải nhập mật khẩu mới
  const salt = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`nghia-pt-khoa:${pass}`))).slice(0, 16);
  const key = await sinhKhoa(pass, salt);
  const files = (await readdir(dir, { recursive: true })).filter((f) => f.endsWith('.html'));
  for (const f of files) await writeFile(join(dir, f), await khoaTrang(await readFile(join(dir, f), 'utf8'), key, salt));
  // Khóa thì không cho tìm kiếm lập chỉ mục, bỏ sitemap (danh sách mọi trang)
  await writeFile(join(dir, 'robots.txt'), 'User-agent: *\nDisallow: /\n');
  for (const f of (await readdir(dir)).filter((f) => /^sitemap.*\.xml$/.test(f))) await rm(join(dir, f));
  console.log(`Đã khóa ${files.length} trang bằng mật khẩu.`);
}
