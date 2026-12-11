// robots.txt: cho Google/Bing index bình thường, chặn bot thu thập dữ liệu để huấn luyện AI hoặc sao chép
const AI_BOTS = ['GPTBot', 'ChatGPT-User', 'OAI-SearchBot', 'ClaudeBot', 'Claude-Web', 'anthropic-ai', 'Google-Extended', 'CCBot', 'PerplexityBot', 'Perplexity-User', 'Bytespider', 'Amazonbot', 'Applebot-Extended', 'meta-externalagent', 'FacebookBot', 'cohere-ai', 'Diffbot', 'ImagesiftBot', 'Omgilibot', 'YouBot', 'Timpibot', 'img2dataset'];
export const GET = ({ site }) => {
  const sitemap = new URL(import.meta.env.BASE_URL.replace(/\/?$/, '/') + 'sitemap-index.xml', site);
  const body = [...AI_BOTS.map((b) => `User-agent: ${b}\nDisallow: /\n`), 'User-agent: *\nAllow: /\nDisallow: /admin/\n', `Sitemap: ${sitemap}`].join('\n');
  return new Response(body + '\n');
};
