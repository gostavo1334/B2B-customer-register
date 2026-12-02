/**
 * Google Apps Script backend for Potential B2B Customer Register
 *
 * Setup:
 * 1. Create a Google Sheet.
 * 2. Open Extensions -> Apps Script.
 * 3. Paste this entire file into Code.gs and save.
 * 4. Click Deploy -> New deployment -> Web app:
 *    - Execute as: Me
 *    - Who has access: Anyone
 * 5. Copy the Web app URL and paste it into GOOGLE_SHEET_URL in index.html.
 */

const DEPTS_SHEET = 'Depts';
const CUSTOMERS_SHEET = 'Customers';
const TABLE_SHEET = 'Register Table';

const DEPT_HEADERS = ['id', 'name', 'group', 'order', 'createdAt', 'by'];
const CUSTOMER_HEADERS = [
  'id', 'dept', 'company', 'contact', 'phone', 'products',
  'usingMfx', 'focal', 'note', 'createdAt', 'updatedAt',
  'by', 'empId', 'enteredBy', 'editedById', 'editedBy', 'relationship'
];
const TABLE_HEADERS = [
  '#', 'Group', 'Department', 'Customer / Company Name', 'Contact Person',
  'Phone Number', 'Products / Goods Traded', 'Using Metfone Express?',
  'Relationship with Metfone / Mối quan hệ với Metfone',
  'Focal Person (Dept)', 'Notes', 'Employee ID', 'Entered By',
  'Last Edited By', 'Last Updated'
];

const SEED_DEPTS = [
  { id: 'd101', name: 'HR Department', group: 'MANAGEMENT GROUP', order: 101 },
  { id: 'd102', name: 'Finance Department', group: 'MANAGEMENT GROUP', order: 102 },
  { id: 'd103', name: 'Purchasing & Investment Department', group: 'MANAGEMENT GROUP', order: 103 },
  { id: 'd104', name: 'Asset Management Department', group: 'MANAGEMENT GROUP', order: 104 },
  { id: 'd105', name: 'Legal & Risk Management Department', group: 'MANAGEMENT GROUP', order: 105 },
  { id: 'd106', name: 'Strategy Department', group: 'MANAGEMENT GROUP', order: 106 },
  { id: 'd107', name: 'Administration & External Relations Department', group: 'MANAGEMENT GROUP', order: 107 },
  { id: 'd201', name: 'B2B Group BOD', group: 'B2B GROUP', order: 201 },
  { id: 'd202', name: 'IT Solution Department', group: 'B2B GROUP', order: 202 },
  { id: 'd203', name: 'International Business Department', group: 'B2B GROUP', order: 203 },
  { id: 'd204', name: 'Government Client Department', group: 'B2B GROUP', order: 204 },
  { id: 'd205', name: 'Corporate Sale Department', group: 'B2B GROUP', order: 205 },
  { id: 'd301', name: 'Product Policy Department', group: 'B2C GROUP', order: 301 },
  { id: 'd302', name: 'Brand & Communication Department', group: 'B2C GROUP', order: 302 },
  { id: 'd303', name: 'Business Operation Center', group: 'B2C GROUP', order: 303 },
  { id: 'd304', name: 'Customer Care Center', group: 'B2C GROUP', order: 304 },
  { id: 'd305', name: 'Content Business Department', group: 'B2C GROUP', order: 305 },
  { id: 'd306', name: 'Television Service Department', group: 'B2C GROUP', order: 306 },
  { id: 'd401', name: 'Software Development Department', group: 'IT GROUP', order: 401 },
  { id: 'd402', name: 'IT Infrastructure Department', group: 'IT GROUP', order: 402 },
  { id: 'd403', name: 'IT Application Department', group: 'IT GROUP', order: 403 },
  { id: 'd501', name: 'Technical Center BOD', group: 'TECHNICAL GROUP', order: 501 },
  { id: 'd502', name: 'Network Operating Department', group: 'TECHNICAL GROUP', order: 502 },
  { id: 'd503', name: 'Electro Department', group: 'TECHNICAL GROUP', order: 503 },
  { id: 'd504', name: 'Transmission Department', group: 'TECHNICAL GROUP', order: 504 },
  { id: 'd505', name: 'Core Network Department', group: 'TECHNICAL GROUP', order: 505 },
  { id: 'd506', name: 'IP Department', group: 'TECHNICAL GROUP', order: 506 },
  { id: 'd507', name: 'Fixed Broadband Department', group: 'TECHNICAL GROUP', order: 507 },
  { id: 'd508', name: 'Radio Department', group: 'TECHNICAL GROUP', order: 508 },
  { id: 'd509', name: 'Infrastructure Department', group: 'TECHNICAL GROUP', order: 509 }
];

function doGet(e) {
  try {
    const params = (e && e.parameter) || {};
    const action = params.action || 'depts';
    ensureSetup_();

    if (action === 'depts') {
      const depts = readRows_(DEPTS_SHEET, DEPT_HEADERS);
      const customers = readRows_(CUSTOMERS_SHEET, CUSTOMER_HEADERS);
      const counts = {};
      for (let i = 0; i < customers.length; i++) {
        const d = customers[i].dept;
        if (d) counts[d] = (counts[d] || 0) + 1;
      }
      return jsonResponse_({ ok: true, depts: depts, counts: counts });
    }

    if (action === 'customers') {
      const dept = params.dept || '';
      let customers = readRows_(CUSTOMERS_SHEET, CUSTOMER_HEADERS);
      if (dept) {
        customers = customers.filter(function (c) { return String(c.dept) === String(dept); });
      }
      return jsonResponse_({ ok: true, customers: customers });
    }

    return jsonResponse_({ ok: false, error: 'Unknown action: ' + action });
  } catch (err) {
    return jsonResponse_({ ok: false, error: String(err && err.message ? err.message : err) });
  }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    ensureSetup_();
    const raw = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    const body = JSON.parse(raw);
    const action = body.action;

    if (action === 'addDept') {
      const sheet = getSheet_(DEPTS_SHEET);
      const d = body.data || {};
      const id = body.id || ('d' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5));
      const row = DEPT_HEADERS.map(function (h) {
        if (h === 'id') return id;
        return d[h] !== undefined && d[h] !== null ? d[h] : '';
      });
      sheet.appendRow(row);
      return jsonResponse_({ ok: true, id: id });
    }

    if (action === 'setCustomer') {
      const sheet = getSheet_(CUSTOMERS_SHEET);
      const d = body.data || {};
      const id = body.id || ('c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6));
      const existingRow = findRowIndexById_(sheet, id);
      const row = CUSTOMER_HEADERS.map(function (h) {
        if (h === 'id') return id;
        return d[h] !== undefined && d[h] !== null ? String(d[h]) : '';
      });
      if (existingRow > 1) {
        const range = sheet.getRange(existingRow, 1, 1, CUSTOMER_HEADERS.length);
        range.setNumberFormat('@');
        range.setValues([row]);
      } else {
        const nextRow = sheet.getLastRow() + 1;
        const range = sheet.getRange(nextRow, 1, 1, CUSTOMER_HEADERS.length);
        range.setNumberFormat('@');
        range.setValues([row]);
      }
      syncRegisterTable_();
      return jsonResponse_({ ok: true, id: id });
    }

    if (action === 'updateCustomer') {
      const sheet = getSheet_(CUSTOMERS_SHEET);
      const id = body.id;
      const d = body.data || {};
      const rowIdx = findRowIndexById_(sheet, id);
      if (rowIdx < 2) {
        return jsonResponse_({ ok: false, error: 'Customer not found: ' + id });
      }
      const current = sheet.getRange(rowIdx, 1, 1, CUSTOMER_HEADERS.length).getValues()[0];
      const updated = CUSTOMER_HEADERS.map(function (h, idx) {
        if (h === 'id') return id;
        return d[h] !== undefined && d[h] !== null ? String(d[h]) : String(current[idx] || '');
      });
      const range = sheet.getRange(rowIdx, 1, 1, CUSTOMER_HEADERS.length);
      range.setNumberFormat('@');
      range.setValues([updated]);
      syncRegisterTable_();
      return jsonResponse_({ ok: true, id: id });
    }

    if (action === 'deleteCustomer') {
      const sheet = getSheet_(CUSTOMERS_SHEET);
      const id = body.id;
      const rowIdx = findRowIndexById_(sheet, id);
      if (rowIdx >= 2) {
        sheet.deleteRow(rowIdx);
      }
      syncRegisterTable_();
      return jsonResponse_({ ok: true, id: id });
    }

    return jsonResponse_({ ok: false, error: 'Unknown action: ' + action });
  } catch (err) {
    return jsonResponse_({ ok: false, error: String(err && err.message ? err.message : err) });
  } finally {
    lock.releaseLock();
  }
}

function getSheet_(name) {
  return SpreadsheetApp.getActiveSpreadsheet().getSheetByName(name);
}

function ensureSetup_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  let deptsSheet = ss.getSheetByName(DEPTS_SHEET);
  if (!deptsSheet) {
    deptsSheet = ss.insertSheet(DEPTS_SHEET);
  }
  if (deptsSheet.getLastRow() === 0) {
    deptsSheet.appendRow(DEPT_HEADERS);
    deptsSheet.getRange(1, 1, 1, DEPT_HEADERS.length).setFontWeight('bold');
    const now = new Date().toISOString();
    const seedRows = SEED_DEPTS.map(function (d) {
      return [d.id, d.name, d.group, d.order, now, 'seed'];
    });
    deptsSheet.getRange(2, 1, seedRows.length, DEPT_HEADERS.length).setValues(seedRows);
  }

  let custSheet = ss.getSheetByName(CUSTOMERS_SHEET);
  if (!custSheet) {
    custSheet = ss.insertSheet(CUSTOMERS_SHEET);
  }
  if (custSheet.getLastRow() === 0) {
    custSheet.appendRow(CUSTOMER_HEADERS);
    custSheet.getRange(1, 1, 1, CUSTOMER_HEADERS.length).setFontWeight('bold');
  } else {
    const existingLastCol = custSheet.getLastColumn();
    const existingHeaders = existingLastCol > 0
      ? custSheet.getRange(1, 1, 1, existingLastCol).getValues()[0].map(String)
      : [];
    for (let i = 0; i < CUSTOMER_HEADERS.length; i++) {
      if (existingHeaders.indexOf(CUSTOMER_HEADERS[i]) === -1) {
        const colIdx = i + 1;
        if (colIdx > custSheet.getMaxColumns()) {
          custSheet.insertColumnsAfter(custSheet.getMaxColumns(), colIdx - custSheet.getMaxColumns());
        }
        if (!custSheet.getRange(1, colIdx).getValue()) {
          custSheet.getRange(1, colIdx).setValue(CUSTOMER_HEADERS[i]).setFontWeight('bold');
        }
      }
    }
  }

  let tableSheet = ss.getSheetByName(TABLE_SHEET);
  if (!tableSheet || tableSheet.getLastRow() === 0 || tableSheet.getLastColumn() !== TABLE_HEADERS.length) {
    syncRegisterTable_();
  }
}

function syncRegisterTable_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let tableSheet = ss.getSheetByName(TABLE_SHEET);
  if (!tableSheet) {
    tableSheet = ss.insertSheet(TABLE_SHEET, 0);
  }

  const depts = readRows_(DEPTS_SHEET, DEPT_HEADERS);
  const deptMap = {};
  for (let i = 0; i < depts.length; i++) {
    deptMap[String(depts[i].id)] = depts[i];
  }

  const customers = readRows_(CUSTOMERS_SHEET, CUSTOMER_HEADERS);
  customers.sort(function (a, b) {
    const da = deptMap[String(a.dept)] || {};
    const db = deptMap[String(b.dept)] || {};
    const oa = Number(da.order) || 999999;
    const ob = Number(db.order) || 999999;
    if (oa !== ob) return oa - ob;
    return String(a.createdAt || '').localeCompare(String(b.createdAt || ''));
  });

  tableSheet.clearContents();
  if (TABLE_HEADERS.length > tableSheet.getMaxColumns()) {
    tableSheet.insertColumnsAfter(tableSheet.getMaxColumns(), TABLE_HEADERS.length - tableSheet.getMaxColumns());
  }
  tableSheet.getRange(1, 1, 1, TABLE_HEADERS.length).setValues([TABLE_HEADERS]);
  const headerRange = tableSheet.getRange(1, 1, 1, TABLE_HEADERS.length);
  headerRange
    .setFontWeight('bold')
    .setBackground('#e8362f')
    .setFontColor('#ffffff');
  tableSheet.setFrozenRows(1);

  if (!customers.length) return;

  const rows = customers.map(function (c, idx) {
    const d = deptMap[String(c.dept)] || {};
    const editedBy = c.editedBy
      ? String(c.editedBy) + (c.editedById ? ' (' + c.editedById + ')' : '')
      : '';
    const updated = c.updatedAt
      ? Utilities.formatDate(new Date(c.updatedAt), Session.getScriptTimeZone(), 'yyyy-MM-dd HH:mm')
      : '';
    return [
      idx + 1,
      d.group || 'OTHER',
      d.name || String(c.dept || ''),
      String(c.company || ''),
      String(c.contact || ''),
      String(c.phone || ''),
      String(c.products || ''),
      String(c.usingMfx || ''),
      String(c.relationship || ''),
      String(c.focal || ''),
      String(c.note || ''),
      String(c.empId || ''),
      String(c.enteredBy || ''),
      editedBy,
      updated
    ];
  });

  const dataRange = tableSheet.getRange(2, 1, rows.length, TABLE_HEADERS.length);
  // Keep phone (col 6) and employee ID (col 12) as plain text so leading zeros are preserved
  tableSheet.getRange(2, 6, rows.length, 1).setNumberFormat('@');
  tableSheet.getRange(2, 12, rows.length, 1).setNumberFormat('@');
  dataRange.setValues(rows);
}

function readRows_(sheetName, headers) {
  const sheet = getSheet_(sheetName);
  if (!sheet || sheet.getLastRow() < 2) return [];
  const values = sheet.getRange(2, 1, sheet.getLastRow() - 1, headers.length).getValues();
  const out = [];
  for (let i = 0; i < values.length; i++) {
    const row = values[i];
    if (!row[0]) continue;
    const obj = {};
    for (let j = 0; j < headers.length; j++) {
      obj[headers[j]] = row[j] === undefined || row[j] === null ? '' : row[j];
    }
    out.push(obj);
  }
  return out;
}

function findRowIndexById_(sheet, id) {
  const last = sheet.getLastRow();
  if (last < 2) return -1;
  const ids = sheet.getRange(2, 1, last - 1, 1).getValues();
  for (let i = 0; i < ids.length; i++) {
    if (String(ids[i][0]) === String(id)) {
      return i + 2;
    }
  }
  return -1;
}

function jsonResponse_(payload) {
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}
