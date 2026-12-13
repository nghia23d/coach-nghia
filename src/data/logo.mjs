// Logo duy nhất của web: chữ N ghép từ thanh tạ (2 bánh tạ + thanh đòn chéo), chấm = "AI".
// Đổi logo: sửa MARK (khung 64×64). Đổi màu: sửa --accent, --logo-ink trong src/styles/tokens.css.
// Dùng ở: Logo.astro (menu, chân trang), khung ảnh trong bài blog và ảnh bìa (CoverArt.astro).
// public/assets/favicon.svg tự sinh lại mỗi lần build từ MARK + màu trong tokens.css (astro.config.mjs).
export const MARK = `<rect width="64" height="64" rx="16" style="fill:var(--accent)"/><g style="fill:var(--logo-ink)"><rect x="13" y="14" width="9" height="36" rx="3"/><rect x="42" y="14" width="9" height="36" rx="3"/><rect x="8" y="22" width="5" height="20" rx="2"/><rect x="51" y="22" width="5" height="20" rx="2"/><circle cx="51" cy="13" r="4.5"/></g><path d="M20 18 44 46" style="stroke:var(--logo-ink)" stroke-width="6" stroke-linecap="round"/>`;
export const logoSvg = (size = 34, cls = 'logo-mark') => `<svg class="${cls}" width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true">${MARK}</svg>`;
// Favicon là file riêng, không đọc được biến CSS: thay biến bằng mã màu thật
export const faviconSvg = (vars) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">${MARK.replace(/var\((--[\w-]+)\)/g, (m, k) => vars[k] || m)}</svg>\n`;
