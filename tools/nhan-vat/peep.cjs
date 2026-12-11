// Nhân vật "Gym Nghĩa" ghép từ bộ Open Peeps (CC0) qua react-peeps. Đừng vẽ tay SVG nhân vật.
// Open Peeps không có thân cơ bắp, nên chỉnh dáng bằng cách co/nới ngang phần thân (buff) và phóng đầu (head).
// Chủ web chốt dáng thon (buff 0.88) cho mọi ảnh, giữ đồng bộ. Mặc định đeo kính tròn.
// peep({ body, face, hair, accessory, stroke, fill, buff, head }) → chuỗi <svg> hoàn chỉnh.
// Danh sách dáng: node_modules/react-peeps/lib/peeps/{pose/standing,pose/sitting,pose/bust,face,hair,accessories}
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const Peep = require('react-peeps').default;
const HEAD_PIVOT = '474 508'; // gáy của nhân vật (đầu luôn nằm ở translate(225 0))
exports.peep = ({ body, face = 'Smile', hair = 'ShortVolumed', accessory = 'GlassRound', stroke = '#0E1116', fill = '#F2EFE8', buff = 0.88, head = 1 }) =>
  renderToStaticMarkup(React.createElement(Peep, { style: {}, strokeColor: stroke, backgroundColor: fill, body, face, hair, accessory }))
    .replace(/^(<svg[^>]*><g>)<g transform="([^"]+)">/, `$1<g transform="translate(450 0) scale(${buff} 1) translate(-450 0) $2">`)
    .replace('<g transform="translate(225 0)">', `<g transform="translate(${HEAD_PIVOT}) scale(${head}) translate(-${HEAD_PIVOT.replace(' ', ' -')}) translate(225 0)">`);
