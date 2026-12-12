// Thông tin chung của web. Sửa ở đây, không viết cứng vào trang.
export const SITE = {
  name: 'Nghĩa PT',
  tagline: 'PT cho dân văn phòng',
  description: 'Nghĩa PT: từng làm lập trình viên AI hơn 10 năm, giờ là PT cho dân văn phòng. Kèm 1-1 tại Phú Nhuận, Tân Bình, Bình Thạnh, Quận 3 và coaching online.',
  url: 'https://nghia23d.github.io',
  phone: '0907754718',
  zalo: 'https://zalo.me/0907754718',
  facebook: 'https://www.facebook.com/nghia23d/', // để trống thì ẩn
  instagram: 'https://www.instagram.com/nghiaxpt.dd/',
  area: 'Phú Nhuận, TP.HCM',
  // Khu vực kèm 1-1 trực tiếp (Phú Nhuận và các quận giáp ranh, tên quận cũ vì khách vẫn tìm theo tên này)
  areas: ['Phú Nhuận', 'Tân Bình', 'Bình Thạnh', 'Gò Vấp', 'Quận 3', 'Quận 1'],
  // Google Apps Script nhận form đăng ký, xem integrations/google-sheets/README.md. Để trống thì form chỉ mở Zalo.
  sheetEndpoint: '',
};

// Menu chính. id dùng để đánh dấu trang đang xem.
export const NAV = [
  { id: 'home', href: '/', label: 'Trang chủ' },
  { id: 'gioi-thieu', href: '/gioi-thieu/', label: 'Về Nghĩa' },
  { id: 'ket-qua', href: '/ket-qua/', label: 'Kết quả' },
  { id: 'bang-gia', href: '/bang-gia/', label: 'Bảng giá' },
  { id: 'blog', href: '/blog/', label: 'Blog' },
  { id: 'cong-cu', href: '/cong-cu/', label: 'Công cụ', badge: 'Free' },
  { id: 'lien-he', href: '/lien-he/', label: 'Liên hệ' },
];
