/**
 * Nhận dữ liệu từ website Coach Nghĩa → ghi vào Google Sheet, và phục vụ trang quản trị /admin/.
 * - Form liên hệ (/lien-he/, cuối trang chủ): tab đầu tiên, email báo nếu điền NOTIFY_EMAIL.
 * - Lượt tạo giáo án (/cong-cu/giao-an/): tab "Giáo án", chỉ số liệu chung, không tên/SĐT.
 * - doGet ?report=1: số liệu tổng hợp (không có thông tin cá nhân), ai cũng xem được.
 * - doGet ?admin=1&key=...: danh sách khách để chăm sóc. Chỉ trả khi đúng mã ADMIN_KEY.
 * - doPost action=update&key=...: cập nhật trạng thái, ghi chú, ngày hẹn liên hệ lại.
 * ADMIN_KEY đặt trong Cài đặt dự án → Thuộc tính tập lệnh (không ghi vào code). Cách cài: README.md cùng thư mục.
 */
const NOTIFY_EMAIL = '';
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
