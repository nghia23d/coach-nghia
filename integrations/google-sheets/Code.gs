/**
 * Nhận dữ liệu từ website Coach Nghĩa → ghi vào Google Sheet.
 * - Form liên hệ (/lien-he/): tab đầu tiên, có email báo nếu điền NOTIFY_EMAIL.
 * - Lượt tạo giáo án (/cong-cu/giao-an/): tab "Giáo án", chỉ số liệu chung, không tên/SĐT.
 * - doGet ?report=1: số liệu tổng hợp cho trang quản trị sau này.
 * Cách cài: xem README.md cùng thư mục.
 */
const NOTIFY_EMAIL = '';
const HEADERS = ['Thời gian', 'Họ tên', 'SĐT', 'Mục tiêu', 'Hình thức', 'Ghi chú', 'Trang', 'Trạng thái'];

function doPost(e) {
  const p = (e && e.parameter) || {};
  if (p.website) return ok_(); // bẫy spam
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const clean = (v, n) => String(v || '').slice(0, n || 300);
  if (p.type === 'giao-an') {
    const t = ss.getSheetByName('Giáo án') || ss.insertSheet('Giáo án');
    if (t.getLastRow() === 0) t.appendRow(['Thời gian', 'Mục tiêu', 'Giới tính', 'Tuổi', 'Buổi/tuần', 'Phút/buổi', 'Tháng', 'Nơi tập', 'Vấn đề']);
    t.appendRow([new Date(), clean(p.goal, 20), clean(p.sex, 5), Number(p.age) || '', Number(p.sessions) || '', Number(p.minutes) || '', Number(p.months) || '', clean(p.place, 10), clean(p.issues, 60)]);
    return ok_();
  }
  const phone = String(p.phone || '').replace(/[^\d+]/g, '');
  if (!p.name || !/^(0|\+?84)\d{9}$/.test(phone)) return ok_();
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sheet = ss.getSheets()[0];
    if (sheet.getLastRow() === 0) sheet.appendRow(HEADERS);
    sheet.appendRow([new Date(), clean(p.name, 80), "'" + phone, clean(p.goal, 40), clean(p.mode, 40), clean(p.note, 500), clean(p.page, 80), 'Mới']);
  } finally { lock.releaseLock(); }
  if (NOTIFY_EMAIL) MailApp.sendEmail(NOTIFY_EMAIL, 'Khách mới: ' + p.name, 'SĐT: ' + phone + '\nMục tiêu: ' + (p.goal || '') + '\nHình thức: ' + (p.mode || '') + '\nGhi chú: ' + (p.note || ''));
  return ok_();
}

function doGet(e) {
  if (!e || !e.parameter || !e.parameter.report) return ok_();
  const ss = SpreadsheetApp.getActiveSpreadsheet(), now = Date.now(), DAY = 86400000;
  const rows = (sh) => (sh && sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, sh.getLastColumn()).getValues() : []);
  const count = (list, i) => list.reduce((m, r) => { const k = String(r[i] || '—'); m[k] = (m[k] || 0) + 1; return m; }, {});
  const within = (list, d) => list.filter((r) => now - new Date(r[0]).getTime() <= d * DAY).length;
  const lead = rows(ss.getSheets()[0]), plan = rows(ss.getSheetByName('Giáo án'));
  return ContentService.createTextOutput(JSON.stringify({
    updated: new Date().toISOString(),
    lead: { total: lead.length, d7: within(lead, 7), d30: within(lead, 30), goal: count(lead, 3), mode: count(lead, 4), status: count(lead, 7) },
    plan: { total: plan.length, d7: within(plan, 7), goal: count(plan, 1), months: count(plan, 6), place: count(plan, 7) },
  })).setMimeType(ContentService.MimeType.JSON);
}

function ok_() { return ContentService.createTextOutput('ok'); }
