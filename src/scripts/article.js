// Trang bài viết: thanh tiến độ đọc, đánh dấu mục lục đang đọc, lời mời giữa bài trên điện thoại.
export function initArticle() {
  const bar = document.getElementById('readBar'), body = document.querySelector('.art-body');
  if (!bar || !body) return;
  const links = [...document.querySelectorAll('.toc nav a')];
  const hs = links.map((a) => document.getElementById(decodeURIComponent(a.hash.slice(1)))).filter(Boolean);
  // Điện thoại không thấy mục lục bên cạnh nên không có lời mời nào giữa bài: chép nút ở mục lục vào trước mục nằm giữa (kiểu .moi-giua, chỉ hiện dưới 1024px)
  const moi = document.querySelector('.toc-cta')?.cloneNode(true), giua = hs[Math.ceil(hs.length / 2)];
  if (moi && giua) { const p = document.createElement('p'); p.className = 'moi-giua'; p.append('Muốn có lịch tập xếp sẵn theo giờ làm của bạn?', document.createElement('br'), moi); giua.before(p); }
  const upd = () => {
    const r = body.getBoundingClientRect();
    bar.style.width = `${Math.min(100, Math.max(0, (-r.top / (r.height - innerHeight)) * 100))}%`;
    let i = hs.findLastIndex((h) => h.getBoundingClientRect().top < 140);
    links.forEach((a, j) => a.classList.toggle('on', j === i));
  };
  addEventListener('scroll', upd, { passive: true }); upd();
}
