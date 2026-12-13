// robots.txt: cho Google/Bing index bình thường; chặn bot thu thập để HUẤN LUYỆN AI hoặc sao chép,
// nhưng cho bot TÌM KIẾM của AI (ChatGPT Search, Claude, Perplexity) đọc để web được trích dẫn trong câu trả lời.
// Bot tìm kiếm được phép (không chặn): OAI-SearchBot, ChatGPT-User, Claude-SearchBot, Claude-User, PerplexityBot, Perplexity-User.
// Google AI Overviews dùng Googlebot thường; Google-Extended chỉ là quyền dùng nội dung để huấn luyện Gemini nên vẫn chặn.
const AI_BOTS = ['GPTBot', 'ClaudeBot', 'Claude-Web', 'anthropic-ai', 'Google-Extended', 'CCBot', 'Bytespider', 'Amazonbot', 'Applebot-Extended', 'meta-externalagent', 'FacebookBot', 'cohere-ai', 'cohere-training-data-crawler', 'Diffbot', 'ImagesiftBot', 'Omgilibot', 'YouBot', 'Timpibot', 'img2dataset'];
export const GET = ({ site }) => {
  const sitemap = new URL(import.meta.env.BASE_URL.replace(/\/?$/, '/') + 'sitemap-index.xml', site);
  const body = [...AI_BOTS.map((b) => `User-agent: ${b}\nDisallow: /\n`), 'User-agent: *\nAllow: /\nDisallow: /admin/\n', `Sitemap: ${sitemap}`].join('\n');
  return new Response(body + '\n');
};
