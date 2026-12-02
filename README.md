
/************************************************************
 * HỆ THỐNG NHẬN DIỆN VĂN BẢN NƯỚC NGOÀI
 * PHỤC VỤ CHỨNG THỰC BẢN SAO TẠI CẤP XÃ
 *
 * Nền tảng: Google Apps Script + Google Sheets
 *
 * CÁC CHỨC NĂNG:
 * 1. Thống kê văn bản
 * 2. Quản lý danh mục văn bản
 * 3. Quản lý quốc gia và Apostille
 * 4. Đối chiếu giấy tờ
 * 5. Lưu lịch sử tra cứu
 * 6. Lưu ảnh/PDF trên Google Drive
 ************************************************************/

const CONFIG = {
  SHEETS: {
    DOCUMENTS: 'DANH_MUC_VAN_BAN',
    COUNTRIES: 'QUOC_GIA',
    LEGAL: 'CAN_CU_PHAP_LY',
    HISTORY: 'LICH_SU_TRA_CUU'
  },

  UPLOAD_FOLDER: 'HO_SO_VAN_BAN_NUOC_NGOAI',

  MAX_RESULTS: 300
};

const HEADERS = {
  DOCUMENTS: [
    'ID',
    'TEN_VIET_NAM',
    'TEN_NUOC_NGOAI',
    'TU_KHOA',
    'QUOC_GIA',
    'CO_QUAN_CAP',
    'NHOM_CHUNG_THUC',
    'PHAM_VI_APOSTILLE',
    'YEU_CAU_HOP_PHAP_HOA',
    'DIEU_KIEN',
    'TRUONG_HOP_KHONG_CHUNG_THUC',
    'CAN_CU_PHAP_LY',
    'GHI_CHU',
    'TRANG_THAI',
    'NGAY_CAP_NHAT'
  ],

  COUNTRIES: [
    'ID',
    'QUOC_GIA',
    'QUAN_HE_APOSTILLE',
    'NGAY_HIEU_LUC',
    'GHI_CHU',
    'NGUON_THAM_KHAO',
    'TRANG_THAI'
  ],

  LEGAL: [
    'ID',
    'TEN_VAN_BAN',
    'SO_KY_HIEU',
    'DIEU_KHOAN',
    'NGAY_HIEU_LUC',
    'DUONG_DAN',
    'GHI_CHU'
  ],

  HISTORY: [
    'THOI_GIAN',
    'NGUOI_TRA_CUU',
    'TEN_GIAY_TO',
    'QUOC_GIA',
    'CO_APOSTILLE',
    'KET_QUA',
    'LY_DO',
    'FILE_DINH_KEM'
  ]
};


/* =====================================================
   1. KHỞI TẠO HỆ THỐNG
===================================================== */

function doGet() {
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('Tra cứu văn bản nước ngoài - Chứng thực')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.DEFAULT);
}


function setupSystem() {

  const ss = SpreadsheetApp.getActiveSpreadsheet();

  if (!ss) {
    throw new Error(
      'Hãy mở Apps Script từ Google Sheets cần sử dụng.'
    );
  }

  PropertiesService.getScriptProperties()
    .setProperty('SPREADSHEET_ID', ss.getId());

  createSheet_(ss, CONFIG.SHEETS.DOCUMENTS, HEADERS.DOCUMENTS);
  createSheet_(ss, CONFIG.SHEETS.COUNTRIES, HEADERS.COUNTRIES);
  createSheet_(ss, CONFIG.SHEETS.LEGAL, HEADERS.LEGAL);
  createSheet_(ss, CONFIG.SHEETS.HISTORY, HEADERS.HISTORY);

  seedCountries_();
  seedLegal_();

  return 'Đã khởi tạo hệ thống thành công!';
}


function createSheet_(ss, name, headers) {

  let sheet = ss.getSheetByName(name);

  if (!sheet) {
    sheet = ss.insertSheet(name);
  }

  if (sheet.getLastRow() === 0) {

    sheet.getRange(1, 1, 1, headers.length)
      .setValues([headers]);

    sheet.getRange(1, 1, 1, headers.length)
      .setFontWeight('bold')
      .setBackground('#0bdbb1')
      .setFontColor('#073c36');

    sheet.setFrozenRows(1);
    sheet.autoResizeColumns(1, headers.length);
  }

  return sheet;
}


function getSheet_(name) {

  const id = PropertiesService.getScriptProperties()
    .getProperty('SPREADSHEET_ID');

  if (!id) {
    throw new Error('Chưa khởi tạo hệ thống. Hãy chạy setupSystem().');
  }

  const ss = SpreadsheetApp.openById(id);
  const sheet = ss.getSheetByName(name);

  if (!sheet) {
    throw new Error('Không tìm thấy trang tính: ' + name);
  }

  return sheet;
}


/* =====================================================
   2. DỮ LIỆU QUỐC GIA KHỞI TẠO
===================================================== */

function seedCountries_() {

  const sheet = getSheet_(CONFIG.SHEETS.COUNTRIES);

  if (sheet.getLastRow() > 1) return;

  const data = [
    [
      Utilities.getUuid(),
      'Đức',
      'KHONG_AP_DUNG',
      '',
      'Không có quan hệ áp dụng Công ước Apostille với Việt Nam theo thông báo ngày 11/9/2026.',
      'https://dichvucong.mofa.gov.vn/',
      'ACTIVE'
    ],
    [
      Utilities.getUuid(),
      'Áo',
      'KHONG_AP_DUNG',
      '',
      'Không có quan hệ áp dụng Công ước Apostille với Việt Nam theo thông báo ngày 11/9/2026.',
      'https://dichvucong.mofa.gov.vn/',
      'ACTIVE'
    ],
    [
      Utilities.getUuid(),
      'Cộng hòa Séc',
      'KHONG_AP_DUNG',
      '',
      'Không có quan hệ áp dụng Công ước Apostille với Việt Nam theo thông báo ngày 11/9/2026.',
      'https://dichvucong.mofa.gov.vn/',
      'ACTIVE'
    ],
    [
      Utilities.getUuid(),
      'Thái Lan',
      'CHUA_AP_DUNG',
      '28/02/2027',
      'Theo thông báo, Công ước có hiệu lực giữa Việt Nam và Thái Lan từ ngày 28/02/2027.',
      'https://dichvucong.mofa.gov.vn/',
      'ACTIVE'
    ],
    [
      Utilities.getUuid(),
      'Hoa Kỳ',
      'CAN_XAC_MINH',
      '',
      'Cần xác minh quan hệ áp dụng và phạm vi lãnh thổ tại thời điểm tiếp nhận.',
      'https://www.hcch.net/en/instruments/conventions/status-table/?cid=41',
      'ACTIVE'
    ],
    [
      Utilities.getUuid(),
      'Pháp',
      'CAN_XAC_MINH',
      '',
      'Cần cập nhật theo danh sách quốc gia có quan hệ áp dụng chính thức.',
      'https://www.hcch.net/en/instruments/conventions/status-table/?cid=41',
      'ACTIVE'
    ],
    [
      Utilities.getUuid(),
      'Nhật Bản',
      'CAN_XAC_MINH',
      '',
      'Cần cập nhật theo danh sách quốc gia có quan hệ áp dụng chính thức.',
      'https://www.hcch.net/en/instruments/conventions/status-table/?cid=41',
      'ACTIVE'
    ],
    [
      Utilities.getUuid(),
      'Hàn Quốc',
      'CAN_XAC_MINH',
      '',
      'Cần cập nhật theo danh sách quốc gia có quan hệ áp dụng chính thức.',
      'https://www.hcch.net/en/instruments/conventions/status-table/?cid=41',
      'ACTIVE'
    ]
  ];

  sheet.getRange(2, 1, data.length, data[0].length)
    .setValues(data);
}


/* =====================================================
   3. CĂN CỨ PHÁP LÝ KHỞI TẠO
===================================================== */

function seedLegal_() {

  const sheet = getSheet_(CONFIG.SHEETS.LEGAL);

  if (sheet.getLastRow() > 1) return;

  const data = [
    [
      Utilities.getUuid(),
      'Nghị định về chứng thực',
      '23/2015/NĐ-CP',
      'Các quy định về chứng thực bản sao từ bản chính',
      '',
      'https://vanban.chinhphu.vn/',
      'Đọc cùng các văn bản sửa đổi, bổ sung và văn bản hiện hành.'
    ],
    [
      Utilities.getUuid(),
      'Nghị định sửa đổi, bổ sung',
      '07/2025/NĐ-CP',
      'Sửa đổi, bổ sung các quy định về chứng thực',
      '09/01/2025',
      'https://vanban.chinhphu.vn/?classid=1&docid=212416&pageid=27160',
      'Cần đối chiếu văn bản hợp nhất và các sửa đổi tiếp theo.'
    ],
    [
      Utilities.getUuid(),
      'Nghị định sửa đổi về chứng thực',
      '280/2025/NĐ-CP',
      'Sửa đổi Nghị định 23/2015/NĐ-CP',
      '01/11/2025',
      'https://vanban.chinhphu.vn/?classid=0&docid=215722&pageid=27160',
      'Văn bản có hiệu lực từ ngày 01/11/2025.'
    ],
    [
      Utilities.getUuid(),
      'Nghị định hướng dẫn Công ước Apostille',
      '293/2026/NĐ-CP',
      'Hướng dẫn thực thi Công ước Apostille',
      '11/09/2026',
      'https://mofa.gov.vn/',
      'Cần cập nhật toàn văn và các văn bản hướng dẫn liên quan.'
    ],
    [
      Utilities.getUuid(),
      'Công ước La Hay năm 1961',
      'Apostille Convention',
      'Miễn hợp pháp hóa đối với giấy tờ công của nước ngoài',
      '11/09/2026',
      'https://www.hcch.net/en/instruments/conventions/full-text/?cid=41',
      'Apostille xác nhận chữ ký, chức danh và con dấu; không xác nhận nội dung giấy tờ.'
    ]
  ];

  sheet.getRange(2, 1, data.length, data[0].length)
    .setValues(data);
}


/* =====================================================
   4. ĐỌC DANH MỤC
===================================================== */

function getRecords_(sheetName) {

  const sheet = getSheet_(sheetName);
  const values = sheet.getDataRange().getValues();

  if (values.length < 2) return [];

  const headers = values[0];

  return values.slice(1)
    .filter(row => row.some(v => v !== ''))
    .map(row => {

      const obj = {};

      headers.forEach((header, i) => {
        obj[header] = row[i] instanceof Date
          ? Utilities.formatDate(
              row[i],
              Session.getScriptTimeZone(),
              'dd/MM/yyyy'
            )
          : row[i];
      });

      return obj;
    });
}


function getInitialData() {

  const docs = getRecords_(CONFIG.SHEETS.DOCUMENTS)
    .filter(x => x.TRANG_THAI !== 'INACTIVE');

  const countries = getRecords_(CONFIG.SHEETS.COUNTRIES)
    .filter(x => x.TRANG_THAI !== 'INACTIVE');

  const legal = getRecords_(CONFIG.SHEETS.LEGAL);

  const stats = {
    total: docs.length,
    noCondition: docs.filter(
      x => x.NHOM_CHUNG_THUC === 'KHONG_DIEU_KIEN'
    ).length,
    conditional: docs.filter(
      x => x.NHOM_CHUNG_THUC === 'CO_DIEU_KIEN'
    ).length,
    apostille: docs.filter(
      x => x.PHAM_VI_APOSTILLE === 'TRONG_PHAM_VI'
    ).length,
    pending: docs.filter(
      x => x.NHOM_CHUNG_THUC === 'CAN_XAC_MINH'
    ).length
  };

  return {
    stats: stats,
    documents: docs,
    countries: countries,
    legal: legal
  };
}


/* =====================================================
   5. CHUẨN HÓA TỪ KHÓA
===================================================== */

function normalize_(text) {

  return String(text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}


function searchDocuments(keyword) {

  const records = getRecords_(CONFIG.SHEETS.DOCUMENTS)
    .filter(x => x.TRANG_THAI !== 'INACTIVE');

  const terms = normalize_(keyword)
    .split(' ')
    .filter(Boolean);

  if (!terms.length) return records.slice(0, CONFIG.MAX_RESULTS);

  return records.filter(doc => {

    const content = normalize_([
      doc.TEN_VIET_NAM,
      doc.TEN_NUOC_NGOAI,
      doc.TU_KHOA,
      doc.QUOC_GIA,
      doc.CO_QUAN_CAP,
      doc.GHI_CHU
    ].join(' '));

    return terms.every(term => content.includes(term));

  }).slice(0, CONFIG.MAX_RESULTS);
}


/* =====================================================
   6. KIỂM TRA QUỐC GIA
===================================================== */

function findCountry_(countryName) {

  const target = normalize_(countryName);

  const countries = getRecords_(CONFIG.SHEETS.COUNTRIES)
    .filter(x => x.TRANG_THAI !== 'INACTIVE');

  return countries.find(x =>
    normalize_(x.QUOC_GIA) === target
  ) || null;
}


/* =====================================================
   7. ĐỐI CHIẾU VÀ ĐÁNH GIÁ GIẤY TỜ
===================================================== */

function checkDocument(input) {

  if (!input || !input.documentName || !input.country) {
    throw new Error('Vui lòng nhập tên giấy tờ và quốc gia cấp.');
  }

  const name = normalize_(input.documentName);
  const country = String(input.country).trim();

  const documents = getRecords_(CONFIG.SHEETS.DOCUMENTS)
    .filter(x => x.TRANG_THAI !== 'INACTIVE');

  const terms = name.split(' ').filter(x => x.length > 1);

  let best = null;
  let bestScore = 0;

  documents.forEach(doc => {

    const content = normalize_([
      doc.TEN_VIET_NAM,
      doc.TEN_NUOC_NGOAI,
      doc.TU_KHOA
    ].join(' '));

    let score = 0;

    terms.forEach(term => {
      if (content.includes(term)) score++;
    });

    if (terms.length && score > bestScore) {
      bestScore = score;
      best = doc;
    }
  });

  const countryInfo = findCountry_(country);

  let result = {
    verdict: 'CAN_XAC_MINH',
    title: 'CHƯA ĐỦ CƠ SỞ KẾT LUẬN',
    reason: [],
    matchedDocument: best,
    countryInfo: countryInfo,
    conditions: [],
    legalBasis: [],
    apostilleStatus: 'CHƯA XÁC ĐỊNH'
  };

  if (!best || bestScore === 0) {

    result.reason.push(
      'Không tìm thấy giấy tờ tương ứng trong danh mục dữ liệu.'
    );

    result.reason.push(
      'Cần cán bộ kiểm tra loại giấy tờ, cơ quan cấp và căn cứ pháp lý.'
    );

    saveHistory_(input, result);

    return result;
  }

  // Không cho kết quả tự động nếu tên trùng quá ít từ khóa.
  if (bestScore / Math.max(terms.length, 1) < 0.5) {

    result.reason.push(
      'Tên giấy tờ chỉ tương đồng một phần với dữ liệu trong hệ thống.'
    );

    result.reason.push(
      'Cần xác nhận lại tên giấy tờ và loại văn bản.'
    );

    saveHistory_(input, result);

    return result;
  }

  const group = best.NHOM_CHUNG_THUC;
  const scope = best.PHAM_VI_APOSTILLE;
  const legalization = best.YEU_CAU_HOP_PHAP_HOA;

  const countryRelation = countryInfo
    ? countryInfo.QUAN_HE_APOSTILLE
    : 'CAN_XAC_MINH';

  const hasApostille = input.apostille === 'CO';
  const apostilleVerified = input.apostilleVerified === true;

  // Kiểm tra tình trạng bản chính.
  const originalValid = input.originalValid === true;
  const readable = input.readable === true;
  const noSuspicion = input.noSuspicion === true;

  if (!originalValid) {
    result.reason.push(
      'Chưa xác nhận người yêu cầu đã xuất trình bản chính hợp lệ.'
    );
  }

  if (!readable) {
    result.reason.push(
      'Chưa xác nhận bản chính đầy đủ, rõ ràng và có thể đối chiếu.'
    );
  }

  if (!noSuspicion) {
    result.reason.push(
      'Chưa xác nhận không có dấu hiệu sửa chữa, giả mạo hoặc bất thường.'
    );
  }

  if (countryRelation === 'CAN_XAC_MINH') {

    result.reason.push(
      'Quan hệ áp dụng Công ước Apostille của quốc gia chưa được xác minh.'
    );

    result.apostilleStatus = 'CẦN XÁC MINH QUỐC GIA';

  } else if (countryRelation === 'KHONG_AP_DUNG') {

    result.apostilleStatus =
      'KHÔNG ÁP DỤNG - KIỂM TRA HỢP PHÁP HÓA LÃNH SỰ';

    if (hasApostille) {
      result.reason.push(
        'Không thể dùng riêng Apostille để thay thế thủ tục hợp pháp hóa lãnh sự trong quan hệ này.'
      );
    }

  } else if (countryRelation === 'CHUA_AP_DUNG') {

    result.apostilleStatus =
      'CHƯA ĐẾN NGÀY CÓ HIỆU LỰC';

    result.reason.push(
      'Công ước chưa có hiệu lực giữa Việt Nam và quốc gia cấp tại thời điểm kiểm tra.'
    );

  } else if (countryRelation === 'AP_DUNG') {

    if (scope === 'TRONG_PHAM_VI') {

      if (hasApostille && apostilleVerified) {

        result.apostilleStatus =
          'CÓ APOSTILLE - ĐÃ XÁC MINH THEO THÔNG TIN KHAI BÁO';

      } else if (hasApostille) {

        result.apostilleStatus =
          'CÓ APOSTILLE - CHƯA XÁC MINH';

        result.reason.push(
          'Cần kiểm tra tính hợp lệ của Apostille, chữ ký, con dấu và cơ quan cấp.'
        );

      } else {

        result.apostilleStatus = 'CHƯA CÓ APOSTILLE';

        result.reason.push(
          'Giấy tờ thuộc phạm vi áp dụng Apostille nhưng chưa khai báo có chứng nhận Apostille.'
        );
      }

    } else if (scope === 'NGOAI_PHAM_VI') {

      result.apostilleStatus =
        'GIẤY TỜ NGOÀI PHẠM VI APOSTILLE';

      result.reason.push(
        'Cần kiểm tra thủ tục hợp pháp hóa lãnh sự hoặc trường hợp miễn theo quy định.'
      );

    } else {

      result.apostilleStatus =
        'CHƯA XÁC ĐỊNH PHẠM VI GIẤY TỜ';

      result.reason.push(
        'Cần xác minh loại giấy tờ có thuộc phạm vi giấy tờ công của Công ước hay không.'
      );
    }
  }

  if (group === 'CAN_XAC_MINH') {

    result.reason.push(
      'Danh mục chưa có kết luận pháp lý được phê duyệt cho loại giấy tờ này.'
    );

  } else if (group === 'CO_DIEU_KIEN') {

    result.conditions.push(
      best.DIEU_KIEN || 'Cần kiểm tra điều kiện cụ thể trong hồ sơ.'
    );

  }

  if (best.TRUONG_HOP_KHONG_CHUNG_THUC) {
    result.conditions.push(
      'Các trường hợp cần từ chối: ' +
      best.TRUONG_HOP_KHONG_CHUNG_THUC
    );
  }

  if (best.CAN_CU_PHAP_LY) {
    result.legalBasis.push(best.CAN_CU_PHAP_LY);
  }

  const countryNeedsReview =
    !countryInfo ||
    countryRelation === 'CAN_XAC_MINH' ||
    countryRelation === 'CHUA_AP_DUNG';

  const apostilleNeedsReview =
    scope === 'CAN_XAC_MINH' ||
    scope === 'NGOAI_PHAM_VI' ||
    (scope === 'TRONG_PHAM_VI' &&
      (!hasApostille || !apostilleVerified));

  const legalisationNeedsReview =
    legalization === 'CAN_XAC_MINH' ||
    legalization === 'CAN_HOP_PHAP_HOA';

  const basicChecksPass =
    originalValid && readable && noSuspicion;

  const legalChecksPass =
    group !== 'CAN_XAC_MINH' &&
    !countryNeedsReview &&
    !apostilleNeedsReview &&
    !legalisationNeedsReview &&
    (group !== 'CO_DIEU_KIEN' ||
      input.conditionsMet === true);

  if (!basicChecksPass) {

    result.verdict = 'CAN_KIEM_TRA_BAN_CHINH';
    result.title = 'CHƯA ĐỦ ĐIỀU KIỆN KIỂM TRA BẢN CHÍNH';

  } else if (legalChecksPass) {

    result.verdict = 'DU_DIEU_KIEN_SO_BO';
    result.title = 'ĐỦ ĐIỀU KIỆN SƠ BỘ ĐỂ XEM XÉT CHỨNG THỰC';

    result.reason.push(
      'Dữ liệu đã đáp ứng các tiêu chí đối chiếu được khai báo.'
    );

    result.reason.push(
      'Cán bộ có thẩm quyền vẫn phải trực tiếp kiểm tra bản chính và quyết định theo pháp luật.'
    );

  } else {

    result.verdict = 'CAN_XAC_MINH';
    result.title = 'CẦN KIỂM TRA, BỔ SUNG TRƯỚC KHI KẾT LUẬN';

  }

  saveHistory_(input, result);

  return result;
}


/* =====================================================
   8. LƯU LỊCH SỬ TRA CỨU
===================================================== */

function saveHistory_(input, result) {

  const sheet = getSheet_(CONFIG.SHEETS.HISTORY);

  const email = Session.getActiveUser().getEmail() || '';

  sheet.appendRow([
    new Date(),
    email,
    input.documentName || '',
    input.country || '',
    input.apostille || '',
    result.title || '',
    (result.reason || []).join(' | '),
    input.fileUrl || ''
  ]);
}


/* =====================================================
   9. LƯU FILE GOOGLE DRIVE
===================================================== */

function uploadFile(data) {

  if (!data || !data.base64 || !data.name) {
    throw new Error('File không hợp lệ.');
  }

  if (data.base64.length > 12 * 1024 * 1024) {
    throw new Error('File quá lớn. Vui lòng chọn file nhỏ hơn.');
  }

  const allowed = [
    'application/pdf',
    'image/jpeg',
    'image/png',
    'image/webp'
  ];

  if (!allowed.includes(data.mimeType)) {
    throw new Error('Chỉ nhận PDF, JPG, PNG hoặc WEBP.');
  }

  const folders = DriveApp.getFoldersByName(
    CONFIG.UPLOAD_FOLDER
  );

  const folder = folders.hasNext()
    ? folders.next()
    : DriveApp.createFolder(CONFIG.UPLOAD_FOLDER);

  const bytes = Utilities.base64Decode(data.base64);

  const blob = Utilities.newBlob(
    bytes,
    data.mimeType,
    data.name
  );

  const file = folder.createFile(blob);

  // Không công khai file. Người sử dụng cần có quyền Drive phù hợp.
  return {
    id: file.getId(),
    name: file.getName(),
    url: file.getUrl()
  };
}


/* =====================================================
   10. THÊM / CẬP NHẬT DANH MỤC VĂN BẢN
===================================================== */

function saveDocument(data) {

  if (!data || !data.name) {
    throw new Error('Vui lòng nhập tên văn bản.');
  }

  const sheet = getSheet_(CONFIG.SHEETS.DOCUMENTS);

  const rows = sheet.getDataRange().getValues();

  const id = data.id || Utilities.getUuid();

  const row = [
    id,
    data.name || '',
    data.foreignName || '',
    data.keywords || '',
    data.country || '',
    data.authority || '',
    data.group || 'CAN_XAC_MINH',
    data.apostilleScope || 'CAN_XAC_MINH',
    data.legalization || 'CAN_XAC_MINH',
    data.conditions || '',
    data.rejectConditions || '',
    data.legalBasis || '',
    data.notes || '',
    data.status || 'ACTIVE',
    new Date()
  ];

  let targetRow = -1;

  for (let i = 1; i < rows.length; i++) {
    if (String(rows[i][0]) === String(id)) {
      targetRow = i + 1;
      break;
    }
  }

  if (targetRow === -1) {
    sheet.appendRow(row);
  } else {
    sheet.getRange(
      targetRow, 1, 1, row.length
    ).setValues([row]);
  }

  return {
    success: true,
    message: 'Đã lưu danh mục văn bản.'
  };
}


function deleteDocument(id) {

  const sheet = getSheet_(CONFIG.SHEETS.DOCUMENTS);

  const rows = sheet.getDataRange().getValues();

  for (let i = 1; i < rows.length; i++) {

    if (String(rows[i][0]) === String(id)) {

      sheet.getRange(i + 1, 14)
        .setValue('INACTIVE');

      return 'Đã ngừng sử dụng văn bản.';
    }
  }

  throw new Error('Không tìm thấy văn bản.');
}


/* =====================================================
   11. THÊM / CẬP NHẬT QUỐC GIA
===================================================== */

function saveCountry(data) {

  if (!data || !data.name) {
    throw new Error('Vui lòng nhập tên quốc gia.');
  }

  const sheet = getSheet_(CONFIG.SHEETS.COUNTRIES);

  const rows = sheet.getDataRange().getValues();

  const id = data.id || Utilities.getUuid();

  const row = [
    id,
    data.name,
    data.relation || 'CAN_XAC_MINH',
    data.effectiveDate || '',
    data.note || '',
    data.source || '',
    'ACTIVE'
  ];

  let target = -1;

  for (let i = 1; i < rows.length; i++) {
    if (String(rows[i][0]) === String(id)) {
      target = i + 1;
      break;
    }
  }

  if (target === -1) {
    sheet.appendRow(row);
  } else {
    sheet.getRange(target, 1, 1, row.length)
      .setValues([row]);
  }

  return 'Đã cập nhật quốc gia.';
}


/* =====================================================
   12. KIỂM TRA HỆ THỐNG
===================================================== */

function checkSystem() {

  const ss = SpreadsheetApp.openById(
    PropertiesService.getScriptProperties()
      .getProperty('SPREADSHEET_ID')
  );

  return {
    spreadsheet: ss.getName(),
    sheets: ss.getSheets().map(s => s.getName()),
    status: 'OK'
  };
}
