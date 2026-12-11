// Trang bài viết: thanh tiến độ đọc và đánh dấu mục lục đang đọc.
export function initArticle() {
  const bar = document.getElementById('readBar'), body = document.querySelector('.art-body');
  if (!bar || !body) return;
  const links = [...document.querySelectorAll('.toc nav a')];
  const hs = links.map((a) => document.getElementById(decodeURIComponent(a.hash.slice(1)))).filter(Boolean);
  const upd = () => {
    const r = body.getBoundingClientRect();
    bar.style.width = `${Math.min(100, Math.max(0, (-r.top / (r.height - innerHeight)) * 100))}%`;
    let i = hs.findLastIndex((h) => h.getBoundingClientRect().top < 140);
    links.forEach((a, j) => a.classList.toggle('on', j === i));
  };
  addEventListener('scroll', upd, { passive: true }); upd();
}
