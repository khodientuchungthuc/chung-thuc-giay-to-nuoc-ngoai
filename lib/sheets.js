const { google } = require('googleapis');

const TAB = {
  DOCUMENTS: 'DANH_MUC_VAN_BAN',
  COUNTRIES: 'QUOC_GIA',
  LEGAL: 'CAN_CU_PHAP_LY',
  HISTORY: 'LICH_SU_TRA_CUU'
};
const HEADERS = {
  [TAB.DOCUMENTS]: ['ID','TEN_VIET_NAM','TEN_NUOC_NGOAI','TU_KHOA','QUOC_GIA','CO_QUAN_CAP','NHOM_CHUNG_THUC','PHAM_VI_APOSTILLE','YEU_CAU_HOP_PHAP_HOA','DIEU_KIEN','TRUONG_HOP_KHONG_CHUNG_THUC','CAN_CU_PHAP_LY','GHI_CHU','TRANG_THAI','NGAY_CAP_NHAT'],
  [TAB.COUNTRIES]: ['ID','QUOC_GIA','QUAN_HE_APOSTILLE','NGAY_HIEU_LUC','NGAY_HET_HIEU_LUC','GHI_CHU','NGUON_THAM_KHAO','TRANG_THAI'],
  [TAB.LEGAL]: ['ID','TEN_VAN_BAN','SO_KY_HIEU','DIEU_KHOAN','NGAY_HIEU_LUC','NGAY_HET_HIEU_LUC','DUONG_DAN','GHI_CHU'],
  [TAB.HISTORY]: ['THOI_GIAN','NGUOI_TRA_CUU','TEN_GIAY_TO','QUOC_GIA','CO_APOSTILLE','KET_QUA','LY_DO','FILE_DINH_KEM']
};

function env(name) {
  const value = process.env[name];
  if (!value) throw new Error(`Thiếu biến môi trường ${name} trên Vercel.`);
  return value;
}
function auth() {
  let raw = env('GOOGLE_SERVICE_ACCOUNT_JSON');
  if (process.env.GOOGLE_SERVICE_ACCOUNT_JSON_BASE64) {
    raw = Buffer.from(process.env.GOOGLE_SERVICE_ACCOUNT_JSON_BASE64, 'base64').toString('utf8');
  }
  const credentials = JSON.parse(raw);
  const client = new google.auth.JWT({
    email: credentials.client_email,
    key: credentials.private_key,
    scopes: ['https://www.googleapis.com/auth/spreadsheets']
  });
  return google.sheets({ version: 'v4', auth: client });
}
function spreadsheetId() { return env('SPREADSHEET_ID'); }
async function readRows(tab) {
  const sheets = auth();
  const result = await sheets.spreadsheets.values.get({
    spreadsheetId: spreadsheetId(), range: `'${tab}'!A:Z`, valueRenderOption: 'FORMATTED_VALUE'
  });
  const values = result.data.values || [];
  if (!values.length) return [];
  const headers = values[0];
  return values.slice(1).filter(row => row.some(v => v !== '')).map(row => {
    const item = {};
    headers.forEach((h, i) => { item[h] = row[i] ?? ''; });
    return item;
  });
}
async function writeRecord(tab, id, row, idColumn = 0) {
  const sheets = auth();
  const response = await sheets.spreadsheets.values.get({
    spreadsheetId: spreadsheetId(), range: `'${tab}'!A:Z`, valueRenderOption: 'FORMATTED_VALUE'
  });
  const values = response.data.values || [];
  if (!values.length) throw new Error(`Trang tính ${tab} chưa có hàng tiêu đề. Hãy khởi tạo theo README.`);
  let rowNumber = -1;
  for (let i = 1; i < values.length; i++) {
    if (String(values[i][idColumn] || '') === String(id)) { rowNumber = i + 1; break; }
  }
  if (rowNumber > 0) {
    await sheets.spreadsheets.values.update({
      spreadsheetId: spreadsheetId(), range: `'${tab}'!A${rowNumber}:${colLetter(row.length)}${rowNumber}`,
      valueInputOption: 'USER_ENTERED', requestBody: { values: [row] }
    });
  } else {
    await sheets.spreadsheets.values.append({
      spreadsheetId: spreadsheetId(), range: `'${tab}'!A:${colLetter(row.length)}`,
      valueInputOption: 'USER_ENTERED', insertDataOption: 'INSERT_ROWS', requestBody: { values: [row] }
    });
  }
}
function colLetter(n) {
  let s = '';
  while (n) { const r = (n - 1) % 26; s = String.fromCharCode(65 + r) + s; n = Math.floor((n - 1) / 26); }
  return s;
}
async function appendHistory(row) {
  const sheets = auth();
  await sheets.spreadsheets.values.append({
    spreadsheetId: spreadsheetId(), range: `'${TAB.HISTORY}'!A:H`,
    valueInputOption: 'USER_ENTERED', insertDataOption: 'INSERT_ROWS', requestBody: { values: [row] }
  });
}
async function softDelete(tab, id, statusCol) {
  const rows = await readRows(tab);
  const found = rows.find(x => String(x.ID) === String(id));
  if (!found) throw new Error('Không tìm thấy bản ghi.');
  const sheets = auth();
  const values = (await sheets.spreadsheets.values.get({ spreadsheetId: spreadsheetId(), range: `'${tab}'!A:Z` })).data.values || [];
  const index = values.findIndex((r, i) => i > 0 && String(r[0]) === String(id));
  if (index < 1) throw new Error('Không tìm thấy dòng dữ liệu.');
  const rowNumber = index + 1;
  await sheets.spreadsheets.values.update({
    spreadsheetId: spreadsheetId(), range: `'${tab}'!${colLetter(statusCol)}${rowNumber}`,
    valueInputOption: 'RAW', requestBody: { values: [['INACTIVE']] }
  });
}
module.exports = { TAB, HEADERS, readRows, writeRecord, appendHistory, softDelete, auth, spreadsheetId };
