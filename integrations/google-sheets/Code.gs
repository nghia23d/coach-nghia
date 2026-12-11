/**
 * Nhận dữ liệu từ website Nghĩa PT → ghi vào Google Sheet, và phục vụ trang quản trị /admin/.
 * - Form liên hệ (/lien-he/, cuối trang chủ): tab đầu tiên, email báo nếu điền NOTIFY_EMAIL.
 * - Lượt tạo giáo án (/cong-cu/giao-an/): tab "Giáo án". Có email (action=plan-mail) thì gửi giáo án qua email
 *   bằng MailApp (Gmail thường: khoảng 100 mail/ngày) và ghi email vào tab "Giáo án".
 * - doGet ?report=1: số liệu tổng hợp (không có thông tin cá nhân), ai cũng xem được.
 * - doGet ?admin=1&key=...: danh sách khách để chăm sóc. Chỉ trả khi đúng mã ADMIN_KEY.
 * - doPost action=update&key=...: cập nhật trạng thái, ghi chú, ngày hẹn liên hệ lại.
 * ADMIN_KEY đặt trong Cài đặt dự án → Thuộc tính tập lệnh (không ghi vào code). Cách cài: README.md cùng thư mục.
 */
const NOTIFY_EMAIL = '';
// Địa chỉ web (link trong email giáo án). Đổi tên miền thì sửa ở đây hoặc đặt SITE_URL trong Thuộc tính tập lệnh.
const SITE_URL_DEFAULT = 'https://nghia23d.github.io/coach-nghia';
const ZALO = 'https://zalo.me/0907754718';
const PLAN_HEADERS = ['Thời gian', 'Mục tiêu', 'Giới tính', 'Tuổi', 'Buổi/tuần', 'Phút/buổi', 'Tháng', 'Nơi tập', 'Vấn đề', 'Email', 'Tên', 'Nhận mẹo', 'Mã giáo án'];
const HEADERS = ['Thời gian', 'Họ tên', 'SĐT', 'Mục tiêu', 'Hình thức', 'Ghi chú', 'Trang', 'Trạng thái', 'Ghi chú chăm sóc', 'Hẹn liên hệ lại'];
const STATUS = ['Mới', 'Đã liên hệ', 'Hẹn tư vấn', 'Đang tập', 'Tạm dừng', 'Không phù hợp'];

function doPost(e) {
  const p = (e && e.parameter) || {};
  if (p.website) return ok_(); // bẫy spam
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const clean = (v, n) => String(v || '').slice(0, n || 300);
  if (p.action === 'update') {
    if (!isAdmin_(p.key)) return json_({ ok: false, error: 'Sai mã quản trị' });
    const sheet = ss.getSheets()[0], row = Number(p.row);
    if (!(row >= 2 && row <= sheet.getLastRow())) return json_({ ok: false, error: 'Không có dòng này' });
    ensureHeaders_(sheet);
    if (p.status && STATUS.indexOf(p.status) > -1) sheet.getRange(row, 8).setValue(p.status);
    if (p.careNote !== undefined) sheet.getRange(row, 9).setValue(clean(p.careNote, 1000));
    if (p.followup !== undefined) sheet.getRange(row, 10).setValue(/^\d{4}-\d{2}-\d{2}$/.test(p.followup) ? p.followup : '');
    return json_({ ok: true });
  }
  if (p.type === 'giao-an') { logPlan_(ss, p, clean); return ok_(); }
  if (p.action === 'plan-mail') return planMail_(ss, p, clean);
  const phone = String(p.phone || '').replace(/[^\d+]/g, '');
  if (!p.name || !/^(0|\+?84)\d{9}$/.test(phone)) return ok_();
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sheet = ss.getSheets()[0];
    ensureHeaders_(sheet);
    sheet.appendRow([new Date(), clean(p.name, 80), "'" + phone, clean(p.goal, 40), clean(p.mode, 40), clean(p.note, 500), clean(p.page, 80), 'Mới', '', '']);
  } finally { lock.releaseLock(); }
  if (NOTIFY_EMAIL) MailApp.sendEmail(NOTIFY_EMAIL, 'Khách mới: ' + p.name, 'SĐT: ' + phone + '\nMục tiêu: ' + (p.goal || '') + '\nHình thức: ' + (p.mode || '') + '\nGhi chú: ' + (p.note || ''));
  return ok_();
}

function doGet(e) {
  const p = (e && e.parameter) || {};
  const ss = SpreadsheetApp.getActiveSpreadsheet(), now = Date.now(), DAY = 86400000;
  const rows = (sh) => (sh && sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, Math.max(sh.getLastColumn(), 10)).getValues() : []);
  const count = (list, i) => list.reduce((m, r) => { const k = String(r[i] || '—'); m[k] = (m[k] || 0) + 1; return m; }, {});
  const within = (list, d) => list.filter((r) => now - new Date(r[0]).getTime() <= d * DAY).length;
  const lead = rows(ss.getSheets()[0]), plan = rows(ss.getSheetByName('Giáo án'));
  const report = {
    updated: new Date().toISOString(),
    lead: { total: lead.length, d7: within(lead, 7), d30: within(lead, 30), goal: count(lead, 3), mode: count(lead, 4), status: count(lead, 7) },
    plan: { total: plan.length, d7: within(plan, 7), goal: count(plan, 1), months: count(plan, 6), place: count(plan, 7) },
  };
  if (p.admin) {
    if (!isAdmin_(p.key)) return json_({ ok: false, error: 'Sai mã quản trị' });
    const leads = lead.map((r, i) => ({ row: i + 2, time: r[0], name: r[1], phone: String(r[2]).replace(/^'/, ''), goal: r[3], mode: r[4], note: r[5], page: r[6], status: r[7] || 'Mới', careNote: r[8] || '', followup: r[9] ? Utilities.formatDate(new Date(r[9]), 'GMT+7', 'yyyy-MM-dd') : '' })).reverse();
    return json_({ ok: true, report: report, leads: leads, statuses: STATUS });
  }
  if (p.report) return json_(report);
  return ok_();
}

// Mã quản trị đặt trong Thuộc tính tập lệnh, tối thiểu 12 ký tự
function isAdmin_(key) {
  const real = PropertiesService.getScriptProperties().getProperty('ADMIN_KEY');
  return !!real && real.length >= 12 && key === real;
}
function ensureHeaders_(sheet) {
  if (sheet.getLastRow() === 0) sheet.appendRow(HEADERS);
  else if (sheet.getLastColumn() < HEADERS.length) sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);
}
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function ok_() { return ContentService.createTextOutput('ok'); }

// ---------- Giáo án qua email ----------
function logPlan_(ss, p, clean, extra) {
  const t = ss.getSheetByName('Giáo án') || ss.insertSheet('Giáo án');
  if (t.getLastRow() === 0 || t.getLastColumn() < PLAN_HEADERS.length) t.getRange(1, 1, 1, PLAN_HEADERS.length).setValues([PLAN_HEADERS]);
  t.appendRow([new Date(), clean(p.goal, 20), clean(p.sex, 5), Number(p.age) || '', Number(p.sessions) || '', Number(p.minutes) || '', Number(p.months) || '', clean(p.place, 10), clean(p.issues, 60)].concat(extra || []));
}

function planMail_(ss, p, clean) {
  const email = String(p.email || '').trim().toLowerCase();
  if (!/^[^\s@<>"']{1,64}@[^\s@<>"']{1,180}\.[a-z]{2,}$/i.test(email) || email.length > 120) return ok_();
  // Mã chỉ gồm chữ thường, số, "_", "-", "." (giống trang web tạo ra); link do script tự ghép, không nhận link từ ngoài
  const code = String(p.g || '');
  if (!/^[a-z0-9_.\-]{15,90}$/.test(code)) return ok_();
  // Chống lạm dụng: mỗi email tối đa 3 lần/6 giờ, giữ lại ít nhất 5 lượt gửi trong ngày
  const cache = CacheService.getScriptCache(), ck = 'm:' + email, n = Number(cache.get(ck) || 0);
  if (n >= 3 || MailApp.getRemainingDailyQuota() < 5) return ok_();
  cache.put(ck, String(n + 1), 21600);
  let d; try { d = JSON.parse(String(p.data || '{}').slice(0, 20000)); } catch (err) { return ok_(); }
  // Tên mục tiêu lấy từ bảng cố định, không lấy chữ từ trình duyệt
  d.goal = { giam: 'Giảm mỡ', tang: 'Tăng cơ', lung: 'Khỏe lưng, đẹp tư thế', khoe: 'Khỏe tổng thể' }[p.goal] || 'tập luyện';
  const ten = clean(p.ten, 40).trim();
  logPlan_(ss, p, clean, [email, ten, p.tips ? 'Có' : '', code]);
  const site = PropertiesService.getScriptProperties().getProperty('SITE_URL') || SITE_URL_DEFAULT;
  const link = site + '/cong-cu/giao-an/?g=' + encodeURIComponent(code);
  const subject = 'Giáo án ' + txt_(d.goal, 40) + ' ' + (Number(d.months) || 3) + ' tháng' + (ten ? ' của ' + ten : '') + ' · Nghĩa PT';
  MailApp.sendEmail({ to: email, name: 'Nghĩa PT', subject: subject, htmlBody: planHtml_(d, link, ten), body: planText_(d, link, ten) });
  if (NOTIFY_EMAIL) MailApp.sendEmail(NOTIFY_EMAIL, 'Có người nhận giáo án: ' + email, subject + '\n' + link);
  return ok_();
}

// Chuỗi từ trình duyệt: cắt độ dài, bỏ ký tự lạ (chặn chèn link/HTML vào mail)
// Bỏ cả chữ dạng tên miền (vd abc.com) vì Gmail tự biến thành link
function txt_(v, n) { return String(v == null ? '' : v).replace(/[<>{}\[\]\\]|https?:|www\./gi, '').replace(/[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}\S*/gi, '').slice(0, n || 80); }
function esc_(v, n) { return txt_(v, n).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'); }
function list_(a, n) { return Array.isArray(a) ? a.slice(0, n) : []; }

function planHtml_(d, link, ten) {
  const G = '#1FAF5F', INK = '#141A17', MUTED = '#5B6660', LINE = '#E3E8E4';
  const h = (t) => '<h2 style="margin:28px 0 10px;font:800 17px/1.3 Arial,sans-serif;color:' + INK + ';text-transform:uppercase;letter-spacing:.02em">' + t + '</h2>';
  const stat = (k, v, sub) => '<td style="padding:12px;border:1px solid ' + LINE + ';border-radius:10px;width:25%;vertical-align:top"><div style="font:12px Arial;color:' + MUTED + '">' + k + '</div><div style="font:800 22px Arial;color:' + INK + ';margin:4px 0">' + v + '</div><div style="font:12px Arial;color:' + MUTED + '">' + sub + '</div></td>';
  const days = list_(d.days, 7).map(function (day) {
    const rows = list_(day.ex, 8).map(function (e, i) {
      return '<tr><td style="padding:8px 0;border-top:1px solid ' + LINE + ';font:14px Arial;color:' + INK + '"><b>' + (i + 1) + '. ' + esc_(e.n, 60) + '</b><br><span style="color:' + MUTED + ';font-size:13px">' + esc_(e.vi, 80) + '</span></td><td style="padding:8px 0 8px 12px;border-top:1px solid ' + LINE + ';font:700 13px Arial;color:' + G + ';text-align:right;white-space:nowrap">' + esc_(e.dose, 40) + '</td></tr>';
    }).join('');
    return '<div style="margin:0 0 14px;padding:14px 16px;border:1px solid ' + LINE + ';border-radius:12px"><div style="font:800 15px Arial;color:' + INK + ';margin-bottom:6px">' + esc_(day.when, 20) + ' · ' + esc_(day.name, 50) + '</div><table width="100%" cellpadding="0" cellspacing="0">' + rows + '</table></div>';
  }).join('');
  const phases = list_(d.phases, 4).map(function (p) { return '<li style="margin:0 0 8px"><b>Tháng ' + esc_(p.months, 20) + ': ' + esc_(p.name, 30) + '.</b> Bài chính ' + esc_(p.main, 60) + '. Nghỉ: ' + esc_(p.rest, 60) + '.</li>'; }).join('');
  const fixes = list_(d.fixes, 4).map(function (x) { return '<li style="margin:0 0 6px">' + esc_(x.n, 50) + ': ' + esc_(x.d, 40) + '</li>'; }).join('');
  const issues = list_(d.issues, 7).map(function (x) { return esc_(x, 30); }).join(', ');
  const btn = function (href, label, bg, fg) { return '<a href="' + href + '" style="display:inline-block;padding:14px 22px;border-radius:999px;background:' + bg + ';color:' + fg + ';font:800 15px Arial;text-decoration:none">' + label + '</a>'; };
  return '<!doctype html><html><body style="margin:0;background:#F2F4F1;padding:24px 12px">'
    + '<table width="100%" cellpadding="0" cellspacing="0"><tr><td align="center"><table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#fff;border-radius:16px;overflow:hidden">'
    + '<tr><td style="background:' + INK + ';padding:22px 28px;font:italic 900 22px Arial;color:#fff">NGHĨA PT<span style="color:#34E27F">.</span></td></tr>'
    + '<tr><td style="padding:28px;font:15px/1.6 Arial,sans-serif;color:' + INK + '">'
    + '<p style="margin:0 0 6px;font:700 13px Arial;color:' + G + ';text-transform:uppercase;letter-spacing:.08em">Giáo án của bạn</p>'
    + '<h1 style="margin:0 0 10px;font:900 26px/1.2 Arial;color:' + INK + '">' + esc_(d.goal, 40) + ' · ' + (Number(d.months) || 3) + ' tháng</h1>'
    + '<p style="margin:0 0 4px">Chào ' + (ten ? esc_(ten, 40) : 'bạn') + ', đây là giáo án mình soạn theo câu trả lời của bạn.</p>'
    + '<p style="margin:0;color:' + MUTED + '">' + esc_(d.who, 80) + ' · ' + esc_(d.split, 60) + ', ' + (Number(d.minutes) || 60) + ' phút/buổi · ' + esc_(d.place, 20) + (issues ? ' · Ưu tiên: ' + issues : '') + '</p>'
    + '<p style="margin:22px 0">' + btn(link, 'Mở giáo án đầy đủ', '#34E27F', INK) + '</p>'
    + '<p style="margin:-10px 0 0;font:13px Arial;color:' + MUTED + '">Có clip động tác từng bài, thực đơn mẫu và nút tải PDF. Lưu email này để mở lại khi cần.</p>'
    + h('1. Phân tích nhanh')
    + '<table width="100%" cellpadding="0" cellspacing="6"><tr>' + stat('BMI (châu Á)', esc_(d.bmi, 6), esc_(d.bmiClass, 30)) + stat('Calo mỗi ngày', esc_(d.kcal, 6), 'TDEE ~' + esc_(d.tdee, 6)) + stat('Đạm', esc_(d.protein, 5) + ' g', 'chia 3–4 bữa') + stat('Nước', esc_(d.water, 4) + ' lít', 'béo ' + esc_(d.fat, 4) + ' g · tinh bột ' + esc_(d.carb, 4) + ' g') + '</tr></table>'
    + '<p style="margin:8px 0 0;font:13px Arial;color:' + MUTED + '">Số ước tính theo công thức Mifflin-St Jeor và mức vận động bạn chọn. Cân trung bình mỗi tuần, chỉnh 100–200 kcal nếu 2 tuần không đổi.</p>'
    + h('2. Lịch tập mỗi tuần (tháng đầu)') + days
    + (fixes ? h('3. Bài sửa tư thế (làm lúc khởi động)') + '<ul style="margin:0;padding-left:20px">' + fixes + '</ul>' : '')
    + h((fixes ? '4' : '3') + '. Lộ trình') + '<ul style="margin:0;padding-left:20px">' + phases + '</ul>'
    + '<div style="margin:28px 0 0;padding:20px;border-radius:14px;background:' + INK + ';color:#fff"><div style="font:800 17px Arial;margin-bottom:6px">Muốn có người đứng cạnh sửa từng rep?</div><div style="font:14px/1.5 Arial;color:#C9D1CC;margin-bottom:14px">Buổi đầu mình xem tư thế và chỉnh giáo án này theo cơ thể bạn. Kèm 1-1 tại Phú Nhuận hoặc online. Không ép mua gói.</div>' + btn(ZALO, 'Nhắn Zalo hẹn buổi đầu', '#34E27F', INK) + '</div>'
    + '<p style="margin:24px 0 0;font:12px/1.5 Arial;color:' + MUTED + '">Giáo án tạo tự động theo nguyên tắc tập phổ biến, không thay thế tư vấn y tế. Có bệnh tim mạch, huyết áp, tiểu đường, thoát vị đĩa đệm hoặc đang mang thai: hỏi bác sĩ trước khi tập. Bạn nhận email này vì đã yêu cầu giáo án trên web Nghĩa PT. Không muốn nhận thêm: trả lời "hủy".</p>'
    + '</td></tr></table></td></tr></table></body></html>';
}

function planText_(d, link, ten) {
  const days = list_(d.days, 7).map(function (day) { return txt_(day.when, 20) + ' · ' + txt_(day.name, 50) + '\n' + list_(day.ex, 8).map(function (e, i) { return '  ' + (i + 1) + '. ' + txt_(e.n, 60) + ' (' + txt_(e.vi, 80) + '): ' + txt_(e.dose, 40); }).join('\n'); }).join('\n\n');
  return 'Chào ' + (ten || 'bạn') + ',\n\nGiáo án ' + txt_(d.goal, 40) + ' ' + (Number(d.months) || 3) + ' tháng của bạn. Mở bản đầy đủ (clip động tác, thực đơn, PDF):\n' + link
    + '\n\nPHÂN TÍCH: BMI ' + txt_(d.bmi, 6) + ' (' + txt_(d.bmiClass, 30) + '), calo ' + txt_(d.kcal, 6) + ' kcal/ngày, đạm ' + txt_(d.protein, 5) + ' g, nước ' + txt_(d.water, 4) + ' lít.\n\nLỊCH TẬP:\n' + days
    + '\n\nMuốn có người sửa từng rep: ' + ZALO + '\n\nNghĩa PT';
}
