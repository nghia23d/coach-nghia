// Khóa web bằng mật khẩu (web tĩnh, không có server): mã hóa từng trang HTML trong dist bằng ChaCha20,
// khóa sinh từ mật khẩu bằng PBKDF2. Trình duyệt chỉ giải mã khi nhập đúng; không có mật khẩu thì mã nguồn trang chỉ là chữ đã mã hóa.
// Nhập đúng 1 lần: khóa đã sinh được nhớ trong localStorage, các trang khác tự mở.
// Mật khẩu: biến SITE_PASSWORD hoặc file .mat-khau (đã gitignore, KHÔNG commit vì repo public). Không có mật khẩu thì không khóa.
// Chạy: node tools/khoa-web.mjs dist   (deploy.sh / deploy-cf.sh tự gọi sau khi build)
// Gỡ khóa: xóa file .mat-khau rồi deploy lại.
import { webcrypto as crypto, createHash, createCipheriv, randomBytes } from 'node:crypto';
import { readFile, writeFile, readdir, rm } from 'node:fs/promises';
import { join } from 'node:path';

const ITER = 310000;
const b64 = (u8) => Buffer.from(u8).toString('base64');

// ChaCha20 viết tay (đồng bộ): trang mở bằng khóa đã nhớ được giải mã ngay lúc trình duyệt đọc <head> rồi document.write vào luồng đọc,
// y như trang thường: CSS chặn hiển thị như bình thường, không nháy trang khóa, không mất CSS, không lắc. (WebCrypto chỉ có hàm bất đồng bộ.)
const CC = `(k,n,d)=>{const K=new Uint32Array(k.buffer,k.byteOffset,8),N=new Uint32Array(n.buffer,n.byteOffset,3),s=new Uint32Array(16),x=new Uint32Array(16),b=new Uint8Array(x.buffer);s.set([1634760805,857760878,2036477234,1797285236]);s.set(K,4);s.set(N,13);
const R=(a,b,c,d)=>{x[a]+=x[b];x[d]=(x[d]^=x[a])<<16|x[d]>>>16;x[c]+=x[d];x[b]=(x[b]^=x[c])<<12|x[b]>>>20;x[a]+=x[b];x[d]=(x[d]^=x[a])<<8|x[d]>>>24;x[c]+=x[d];x[b]=(x[b]^=x[c])<<7|x[b]>>>25};
for(let i=0;i<d.length;i+=64){s[12]=i/64;x.set(s);for(let r=0;r<10;r++){R(0,4,8,12);R(1,5,9,13);R(2,6,10,14);R(3,7,11,15);R(0,5,10,15);R(1,6,11,12);R(2,7,8,13);R(3,4,9,14)}for(let j=0;j<16;j++)x[j]+=s[j];for(let j=0;j<64&&i+j<d.length;j++)d[i+j]^=b[j]}return d}`;
const cc = new Function(`return ${CC}`)();

export function khoaTrang(html, raw, salt) {
  // CSP của trang thật gắn lên trang khóa (phải đứng trước script), thêm mã băm của script mở khóa; bỏ bản trong trang để khỏi trùng
  const csp = html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)"/)?.[1];
  const icon = html.match(/<link rel="icon"[^>]*>/)?.[0] || '';
  html = html.replace(/<meta http-equiv="Content-Security-Policy"[^>]*>/, '');
  const n = randomBytes(12);
  const c = createCipheriv('chacha20', raw, Buffer.concat([Buffer.alloc(4), n]));
  const ct = Buffer.concat([c.update(html, 'utf8'), c.final()]);
  // tự kiểm: bản giải mã trong trình duyệt phải ra đúng trang gốc
  if (Buffer.from(cc(new Uint8Array(raw), new Uint8Array(n), new Uint8Array(ct))).toString('utf8') !== html) throw new Error('khoa-web: ChaCha20 lệch với Node');
  return vo({ salt: b64(salt), n: b64(n), iter: ITER }, b64(ct), csp, icon);
}

export async function sinhKhoa(pass, salt) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveBits']);
  return Buffer.from(await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: ITER, hash: 'SHA-256' }, base, 256));
}

// Trang khóa chỉ có <head> + 1 script: có khóa đã nhớ thì viết trang thật vào, chưa có thì viết form mật khẩu. Không lộ nội dung, noindex.
const vo = (d, ct, csp, icon) => { const js = moKhoa(d, icon); const h = createHash('sha256').update(js).digest('base64');
  return `<!DOCTYPE html><html lang="vi"><head><meta charset="utf-8"><meta name="robots" content="noindex, nofollow">${csp ? `<meta http-equiv="Content-Security-Policy" content="${csp.replace("script-src ", `script-src 'sha256-${h}' `)}">` : ''}<script type="text/plain" id="khoa-ct">${ct}</script><script>${js}</script>`; };

const FORM = `<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#141A17"><title>Nghĩa PT</title>
<style>*{box-sizing:border-box}html,body{margin:0;min-height:100%;background:#141A17;color:#F2F5EE;font:16px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif}main{min-height:100vh;display:grid;place-items:center;padding:24px}form{width:100%;max-width:360px;display:grid;gap:14px;padding:32px 26px;border:1px solid rgba(255,255,255,.1);border-radius:24px;background:#202823}b{font:italic 800 26px/1 system-ui,sans-serif;letter-spacing:.02em}b i{color:#34E27F;font-style:normal}p{margin:0;color:#A9B3AC;font-size:15px}input,button{font:inherit;min-height:50px;border-radius:999px;padding:0 20px}input{border:1px solid rgba(255,255,255,.16);background:#141A17;color:#F2F5EE}input:focus{outline:2px solid #34E27F;outline-offset:2px}button{border:0;background:#34E27F;color:#111311;font-weight:700;cursor:pointer}button:focus-visible{outline:2px solid #F2F5EE;outline-offset:3px}#e{color:#FF8A80;min-height:1.5em;font-size:14px}.pw{position:relative;display:grid}.pw input{padding-right:84px}#x{position:absolute;right:6px;top:6px;bottom:6px;min-height:0;padding:0 14px;background:rgba(255,255,255,.08);color:#F2F5EE;font-weight:600;font-size:14px}</style></head>
<body><main><form id="f"><b>NGHĨA PT<i>.</i></b><p>Web đang khóa tạm thời. Nhập mật khẩu để xem.</p><label for="p" style="position:absolute;left:-9999px">Mật khẩu</label><div class="pw"><input id="p" type="password" autocomplete="current-password" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="Mật khẩu" required autofocus><button type="button" id="x" aria-label="Hiện mật khẩu" aria-pressed="false">Hiện</button></div><button id="ok">Mở khóa</button><p id="e" role="alert"></p></form></main></body></html>`;

const moKhoa = (d, icon) => `(()=>{const D=${JSON.stringify(d)},cc=${CC},u=(s)=>Uint8Array.from(atob(s),(c)=>c.charCodeAt(0)),K='khoa-web-'+D.salt,ct=u(document.getElementById('khoa-ct').textContent);
const mo=(raw)=>{const h=new TextDecoder().decode(cc(raw,u(D.n),ct.slice()));return h.startsWith('<!DOCTYPE')?h:''};
let luu=null;try{luu=localStorage.getItem(K)}catch{}const h=luu&&mo(u(luu));if(h)return document.write(h.replace(/^<!DOCTYPE html>/i,''));
document.write(${JSON.stringify(icon + FORM)});
addEventListener('DOMContentLoaded',()=>{const f=document.getElementById('f'),e=document.getElementById('e'),n=document.getElementById('ok'),x=document.getElementById('x'),pi=document.getElementById('p'),S=crypto.subtle;
x.onclick=()=>{const an=pi.type==='password';pi.type=an?'text':'password';x.textContent=an?'Ẩn':'Hiện';x.setAttribute('aria-pressed',an);x.setAttribute('aria-label',an?'Ẩn mật khẩu':'Hiện mật khẩu');pi.focus()};if(!S){e.textContent='Trình duyệt này chưa hỗ trợ, mở bằng Chrome hoặc Safari.';return}
f.onsubmit=async(ev)=>{ev.preventDefault();e.textContent='';n.disabled=true;n.textContent='Đang mở…';const b=await S.importKey('raw',new TextEncoder().encode(pi.value.trim()),'PBKDF2',false,['deriveBits']);
const raw=new Uint8Array(await S.deriveBits({name:'PBKDF2',salt:u(D.salt),iterations:D.iter,hash:'SHA-256'},b,256));
if(mo(raw)){try{localStorage.setItem(K,btoa(String.fromCharCode(...raw)))}catch{}return location.reload()}
n.disabled=false;n.textContent='Mở khóa';const moi=await fetch(location.href,{cache:'reload'}).then((r)=>r.text()).catch(()=>'');if(moi&&!moi.includes(D.salt)){e.textContent='Web vừa cập nhật, đang tải lại…';setTimeout(()=>location.reload(),600)}else e.textContent='Sai mật khẩu, thử lại.'}})})()`;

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
  for (const f of files) await writeFile(join(dir, f), khoaTrang(await readFile(join(dir, f), 'utf8'), key, salt));
  // Khóa thì không cho tìm kiếm lập chỉ mục, bỏ sitemap (danh sách mọi trang)
  await writeFile(join(dir, 'robots.txt'), 'User-agent: *\nDisallow: /\n');
  for (const f of (await readdir(dir)).filter((f) => /^sitemap.*\.xml$/.test(f))) await rm(join(dir, f));
  console.log(`Đã khóa ${files.length} trang bằng mật khẩu.`);
}
