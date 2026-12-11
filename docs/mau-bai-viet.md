# Mẫu bài viết (copy vào src/content/blog/<slug>.md rồi sửa)

```markdown
---
title: "Creatine có hại thận không? Nghiên cứu nói gì"
description: "Creatine không hại thận ở người khỏe khi dùng 3–5 g/ngày. Xem nghiên cứu, ai nên tránh, cách dùng an toàn và dấu hiệu cần đi khám."
category: thuc-pham-bo-sung
date: 2026-12-12
pose: shaker          # tùy chọn: id trong src/data/nhan-vat.json, để trống thì tự chọn
# cover: /assets/blog/<slug>/cover.webp   # chỉ khi đã chạy npm run anh tạo ảnh bìa riêng
featured: false
---
Câu trả lời ngắn cho câu hỏi chính trong 2–3 câu, có từ khóa chính.

> **Tóm nhanh:**
> - Ý 1
> - Ý 2
> - Ý 3

## Phần chính 1 (chứa từ khóa phụ)
Nội dung, số liệu có nguồn (Tên tác giả, năm).

![Mô tả nội dung ảnh](/assets/blog/<slug>/ten-anh.webp)

## Phần chính 2
### Phần con
| Cột | Cột |
|---|---|
| … | … |

## Làm ngay hôm nay
1. Bước 1
2. Bước 2

Muốn có lịch tập riêng thì thử [giáo án miễn phí](/cong-cu/giao-an/). Xem thêm [bài liên quan](/blog/<slug-khac>/).

## Câu hỏi thường gặp
### Câu hỏi 1?
Trả lời 2–4 câu.
### Câu hỏi 2?
Trả lời.
### Câu hỏi 3?
Trả lời.

## Nguồn tham khảo
- Tên tác giả, năm. Tên bài. Tạp chí. [Link](https://…)

*Bài viết không thay thế tư vấn y tế.*
```

Sau khi viết: `npm run kiem-tra <slug>` (phải đạt), `npm run build && npm run seo` (không lỗi). Chi tiết quy tắc: `docs/viet-blog.md`.
