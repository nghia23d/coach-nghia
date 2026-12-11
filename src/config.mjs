// Thông tin chung của web. Sửa ở đây, không viết cứng vào trang.
export const SITE = {
  name: 'Nghĩa PT',
  tagline: 'PT cho dân văn phòng',
  description: 'Nghĩa PT: từng làm lập trình viên AI hơn 10 năm, giờ là PT cho dân văn phòng. Kèm 1-1 tại TP.HCM và coaching online.',
  url: 'https://nghia23d.github.io',
  phone: '0907754718',
  zalo: 'https://zalo.me/0907754718',
  facebook: 'https://www.facebook.com/nghia23d/', // để trống thì ẩn
  instagram: 'https://www.instagram.com/nghiaxpt.dd/',
  area: 'TP. Hồ Chí Minh',
  // Google Apps Script nhận form đăng ký, xem integrations/google-sheets/README.md. Để trống thì form chỉ mở Zalo.
  sheetEndpoint: '',
};

// Menu chính. id dùng để đánh dấu trang đang xem.
export const NAV = [
  { id: 'home', href: '/', label: 'Trang chủ' },
  { id: 'gioi-thieu', href: '/gioi-thieu/', label: 'Về Nghĩa' },
  { id: 'ket-qua', href: '/ket-qua/', label: 'Kết quả' },
  { id: 'giao-an', href: '/cong-cu/giao-an/', label: 'Giáo án', badge: 'Free' },
  { id: 'blog', href: '/blog/', label: 'Blog' },
  { id: 'cong-cu', href: '/cong-cu/', label: 'Công cụ' },
  { id: 'lien-he', href: '/lien-he/', label: 'Liên hệ' },
];
