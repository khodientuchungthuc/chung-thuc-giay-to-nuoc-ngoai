const { google } = require('googleapis');

const TAB = {
  DOCUMENTS: '02_DANH_MUC_VAN_BAN',
  COUNTRIES: '01_QUOC_GIA',
  CONDITIONS: '03_DIEU_KIEN_CHUNG_THUC',
  LEGAL: '04_CAN_CU_PHAP_LY',
  SOURCES: '05_TAI_LIEU_NGUON',
  AUTHORITIES: '05_CO_QUAN_THAM_QUYEN',
  HISTORY: '06_LICH_SU_TRA_CUU',
  EXEMPTIONS: '06_MIEN_HOP_PHAP_HOA',
  UPDATE_HISTORY: '07_LICH_SU_CAP_NHAT',
  PENDING: '09_CHO_DUYET'
};

const HEADERS = {
  [TAB.DOCUMENTS]: ['ID','TEN_VIET_NAM','TEN_NUOC_NGOAI','TU_KHOA','QUOC_GIA','CO_QUAN_CAP','NHOM_CHUNG_THUC','PHAM_VI_APOSTILLE','YEU_CAU_HOP_PHAP_HOA','DIEU_KIEN','TRUONG_HOP_KHONG_CHUNG_THUC','CAN_CU_PHAP_LY','GHI_CHU','TRANG_THAI','NGAY_CAP_NHAT','ID_QUOC_GIA','LOAI_GIAY_TO','TINH_CHAT_GIAY_TO_CONG','ID_TAI_LIEU_NGUON','TRANG_THAI_PHE_DUYET','NGAY_HIEU_LUC','NGAY_HET_HIEU_LUC'],
  [TAB.COUNTRIES]: ['ID','QUOC_GIA','QUAN_HE_APOSTILLE','NGAY_HIEU_LUC','NGAY_HET_HIEU_LUC','GHI_CHU','NGUON_THAM_KHAO','TRANG_THAI','MA_ISO2','MA_ISO3','THANH_VIEN_CONG_UOC','NGAY_GIA_NHAP','NGAY_HIEU_LUC_TAI_QUOC_GIA','PHAN_DOI_TUYEN_BO','PHAM_VI_LANH_THO','CO_QUAN_CO_THAM_QUYEN','NGUON_HCCH','NGAY_KIEM_TRA','DRIVE_FILE_ID'],
  [TAB.CONDITIONS]: ['ID','ID_VAN_BAN','ID_QUOC_GIA','MA_DIEU_KIEN','NHOM_DIEU_KIEN','NOI_DUNG_DIEU_KIEN','KIEU_KIEM_TRA','GIA_TRI_YEU_CAU','BAT_BUOC','NHOM_LOGIC','KET_QUA_KHI_KHONG_DAT','ID_CAN_CU_PHAP_LY','ID_TAI_LIEU_NGUON','NGAY_HIEU_LUC','NGAY_HET_HIEU_LUC','TRANG_THAI','GHI_CHU'],
  [TAB.LEGAL]: ['ID','TEN_VAN_BAN','SO_KY_HIEU','DIEU_KHOAN','NGAY_HIEU_LUC','NGAY_HET_HIEU_LUC','DUONG_DAN','GHI_CHU','ID_TAI_LIEU_NGUON','LOAI_CAN_CU','PHAM_VI_AP_DUNG','TRANG_THAI_PHE_DUYET','NGAY_KIEM_TRA'],
  [TAB.SOURCES]: ['ID','TEN_TAI_LIEU','LOAI_TAI_LIEU','ID_QUOC_GIA','ID_VAN_BAN','ID_CAN_CU_PHAP_LY','DRIVE_FILE_ID','TEN_FILE','MIME_TYPE','URL_DRIVE','URL_NGUON_CHINH_THUC','NGAY_BAN_HANH','NGAY_TAI_LEN','NGAY_KIEM_TRA','NGUOI_KIEM_TRA','TRANG_THAI','GHI_CHU'],
  [TAB.AUTHORITIES]: ['ID','ID_QUOC_GIA','TEN_CO_QUAN','CAP_CO_QUAN','CHUC_NANG','PHAM_VI_THAM_QUYEN','DIA_CHI','WEBSITE_CHINH_THUC','EMAIL_CONG_VU','URL_XAC_MINH','NGAY_KIEM_TRA','TRANG_THAI_PHE_DUYET','GHI_CHU'],
  [TAB.HISTORY]: ['THOI_GIAN','NGUOI_TRA_CUU','TEN_GIAY_TO','QUOC_GIA','CO_APOSTILLE','KET_QUA','LY_DO','FILE_DINH_KEM','ID_QUOC_GIA','ID_VAN_BAN','MA_KET_QUA','DRIVE_FILE_ID_HO_SO'],
  [TAB.EXEMPTIONS]: ['ID','ID_QUOC_GIA','QUOC_GIA','LOAI_GIAY_TO','PHAM_VI_MIEN','DIEU_KIEN_AP_DUNG','NGAY_BAT_DAU','NGAY_KET_THUC','CAN_CU_PHAP_LY','URL_NGUON_CHINH_THUC','NGAY_KIEM_TRA','TRANG_THAI_PHE_DUYET','GHI_CHU'],
  [TAB.UPDATE_HISTORY]: ['THOI_GIAN','ADMIN','LOAI_DU_LIEU','ID_BAN_GHI','HANH_DONG','GIA_TRI_CU','GIA_TRI_MOI','NGUON_CAP_NHAT','GHI_CHU'],
  [TAB.PENDING]: ['ID','TEN_BAN_GHI','TEN_TRANG_TINH','LOAI_DU_LIEU','NOI_DUNG_CHO_DUYET','NGUON_KIEM_CHUNG','NGUOI_DE_XUAT','NGAY_DE_XUAT','TRANG_THAI','NGUOI_PHE_DUYET','NGAY_PHE_DUYET','LY_DO_TU_CHOI','GHI_CHU']
};

function env(name) {
  const value = process.env[name];
  if (!value) throw new Error(`Thiếu biến môi trường ${name} trên Vercel.`);
  return value;
}
function credentials() {
  const raw = process.env.GOOGLE_SERVICE_ACCOUNT_JSON_BASE64
    ? Buffer.from(process.env.GOOGLE_SERVICE_ACCOUNT_JSON_BASE64, 'base64').toString('utf8')
    : env('GOOGLE_SERVICE_ACCOUNT_JSON');
  return JSON.parse(raw);
}
function auth() {
  const c = credentials();
  const client = new google.auth.JWT({
    email: c.client_email,
    key: c.private_key,
    scopes: ['https://www.googleapis.com/auth/spreadsheets']
  });
  return google.sheets({ version: 'v4', auth: client });
}
// ID mặc định là Google Sheet do người quản trị cung cấp; có thể ghi đè bằng biến môi trường trên Vercel.
const DEFAULT_SPREADSHEET_ID = '1XraLyjrgpg93RNwRe9nnk-4KCqeuYVB-0K_qJjHoo68';
function spreadsheetId() { return process.env.SPREADSHEET_ID || DEFAULT_SPREADSHEET_ID; }

async function readRows(tab) {
  const sheets = auth();
  const result = await sheets.spreadsheets.values.get({
    spreadsheetId: spreadsheetId(),
    range: `'${tab}'!A:AZ`,
    valueRenderOption: 'FORMATTED_VALUE'
  });
  const values = result.data.values || [];
  if (!values.length) return [];
  const headers = values[0].map(h => String(h || '').trim());
  return values.slice(1).filter(row => row.some(v => v !== '')).map(row => {
    const item = {};
    headers.forEach((h, i) => { if (h) item[h] = row[i] ?? ''; });
    return item;
  });
}

async function writeRecord(tab, id, row, idColumn = 0) {
  const sheets = auth();
  const response = await sheets.spreadsheets.values.get({
    spreadsheetId: spreadsheetId(),
    range: `'${tab}'!A:AZ`,
    valueRenderOption: 'FORMATTED_VALUE'
  });
  const values = response.data.values || [];
  if (!values.length) throw new Error(`Trang tính ${tab} chưa có hàng tiêu đề.`);
  let rowNumber = -1;
  for (let i = 1; i < values.length; i++) {
    if (String(values[i][idColumn] || '') === String(id)) { rowNumber = i + 1; break; }
  }
  if (rowNumber > 0) {
    await sheets.spreadsheets.values.update({
      spreadsheetId: spreadsheetId(),
      range: `'${tab}'!A${rowNumber}:${colLetter(row.length)}${rowNumber}`,
      valueInputOption: 'USER_ENTERED',
      requestBody: { values: [row] }
    });
  } else {
    await sheets.spreadsheets.values.append({
      spreadsheetId: spreadsheetId(),
      range: `'${tab}'!A:${colLetter(row.length)}`,
      valueInputOption: 'USER_ENTERED',
      insertDataOption: 'INSERT_ROWS',
      requestBody: { values: [row] }
    });
  }
}
function colLetter(n) {
  let s = '';
  while (n) { const r = (n - 1) % 26; s = String.fromCharCode(65 + r) + s; n = Math.floor((n - 1) / 26); }
  return s;
}
async function updateCell(tab, id, header, value) {
  const sheets = auth();
  const values = (await sheets.spreadsheets.values.get({
    spreadsheetId: spreadsheetId(), range: `'${tab}'!A:AZ`, valueRenderOption: 'FORMATTED_VALUE'
  })).data.values || [];
  if (!values.length) throw new Error(`Trang tính ${tab} chưa có tiêu đề.`);
  const col = values[0].findIndex(x => String(x).trim() === header);
  if (col < 0) throw new Error(`Không tìm thấy cột ${header} trong ${tab}.`);
  const row = values.findIndex((r, i) => i > 0 && String(r[0] || '') === String(id));
  if (row < 1) throw new Error('Không tìm thấy bản ghi cần cập nhật.');
  await sheets.spreadsheets.values.update({
    spreadsheetId: spreadsheetId(),
    range: `'${tab}'!${colLetter(col + 1)}${row + 1}`,
    valueInputOption: 'USER_ENTERED',
    requestBody: { values: [[value]] }
  });
}
async function appendHistory(row) {
  const sheets = auth();
  await sheets.spreadsheets.values.append({
    spreadsheetId: spreadsheetId(),
    range: `'${TAB.HISTORY}'!A:H`,
    valueInputOption: 'USER_ENTERED',
    insertDataOption: 'INSERT_ROWS',
    requestBody: { values: [row] }
  });
}
async function softDelete(tab, id, statusCol) {
  const values = (await auth().spreadsheets.values.get({
    spreadsheetId: spreadsheetId(), range: `'${tab}'!A:AZ`
  })).data.values || [];
  const index = values.findIndex((r, i) => i > 0 && String(r[0] || '') === String(id));
  if (index < 1) throw new Error('Không tìm thấy bản ghi.');
  await auth().spreadsheets.values.update({
    spreadsheetId: spreadsheetId(),
    range: `'${tab}'!${colLetter(statusCol)}${index + 1}`,
    valueInputOption: 'RAW',
    requestBody: { values: [['INACTIVE']] }
  });
}
module.exports = { TAB, HEADERS, readRows, writeRecord, updateCell, appendHistory, softDelete, auth, spreadsheetId };
