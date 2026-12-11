import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';
import CATS from './data/categories.json';

// Bài blog: src/content/blog/<slug>.md. Ảnh để ở public/assets/blog/<slug>/.
const blog = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/blog' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    category: z.enum(CATS.map((c) => c.id)),
    date: z.coerce.date(),
    cover: z.string(), // /assets/blog/<slug>/cover.webp
    coverAlt: z.string(),
    featured: z.boolean().default(false),
  }),
});

export const collections = { blog };
