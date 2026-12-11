// Mỗi module tự thoát nếu trang không có phần tử của nó.
import { initNav } from './nav.js';
import { initReveal } from './reveal.js';
import { initHome } from './home.js';
import { initTracks } from './track.js';
import { initGlow } from './glow.js';
initNav(); initReveal(); initGlow(); initTracks(); initHome();
import { initArticle } from './article.js';
initArticle();
import { initGiaoAn } from './giao-an.js';
import { initCalc } from './tools.js';
initGiaoAn(); initCalc();
import { initLead } from './lead.js';
import { initCompare } from './compare.js';
initLead(); initCompare();
import { initFx } from './fx.js';
initFx();
import { initScan } from './scan.js';
initScan();
