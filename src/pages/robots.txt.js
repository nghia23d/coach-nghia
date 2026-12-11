export const GET = ({ site }) => new Response(`User-agent: *\nAllow: /\nSitemap: ${new URL(import.meta.env.BASE_URL.replace(/\/?$/, '/') + 'sitemap-index.xml', site)}\n`);
