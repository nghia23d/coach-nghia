import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';
import CATS from './data/categories.json';
import POSES from './data/nhan-vat.json';

// Bài blog: src/content/blog/<slug>.md. Ảnh để ở public/assets/blog/<slug>/.
const blog = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/blog' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    category: z.enum(CATS.map((c) => c.id)),
    date: z.coerce.date(),
    // Ảnh bìa: có file thì dùng file (/assets/blog/<slug>/cover.webp). Không có thì web tự ghép ảnh nhân vật (pose) + tiêu đề.
    cover: z.string().optional(),
    coverAlt: z.string().optional(),
    pose: z.enum(POSES.map((x) => x.id)).optional(), // id trong src/data/nhan-vat.json; trống thì tự chọn theo danh mục
    featured: z.boolean().default(false),
  }),
});

export const collections = { blog };
