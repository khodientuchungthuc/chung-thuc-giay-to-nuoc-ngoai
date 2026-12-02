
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

# Hệ thống tra cứu văn bản nước ngoài – GitHub + Vercel + Google Sheets

## Cấu hình Admin theo yêu cầu hiện tại

Trong Vercel → Project → Settings → Environment Variables, khai báo:

- `ADMIN_USERNAME` = `Adminchungthuc`
- `ADMIN_PASSWORD` = `B@nco123#`
- `JWT_SECRET` = chuỗi bí mật ngẫu nhiên tối thiểu 32 ký tự

Không ghi ID/mật khẩu vào `index.html` hoặc đưa vào GitHub. Hai giá trị đăng nhập được kiểm tra ở API máy chủ. Có thể sử dụng `ADMIN_PASSWORD_HASH` thay cho `ADMIN_PASSWORD` nếu muốn dùng bcrypt.

## Lưu ý quan trọng về cấu trúc triển khai Vercel

Giải nén ZIP và đưa **toàn bộ nội dung bên trong** lên thư mục gốc của repository GitHub. `index.html`, `package.json`, `vercel.json`, `api/` và `lib/` phải nằm cùng cấp. Trong Vercel, đặt Root Directory là `./` (thư mục gốc repository), không chọn thư mục con khác. Đây là điều kiện để Vercel nhận diện các Serverless Functions trong `api/` và tránh lỗi `/api/data` trả về 404.

Trang chủ đã được chỉnh để kiểm tra phiên và tải dữ liệu ở chế độ im lặng khi khởi động. Nếu API chưa sẵn sàng, trang không bật hộp thoại lỗi khi vừa truy cập. Thông báo yêu cầu Admin chỉ xuất hiện khi người dùng bấm tab **Quản lý dữ liệu**. Việc ẩn thông báo khởi động không thay thế việc cấu hình API: cần kiểm tra `/api/data` sau khi Deploy để xác nhận dữ liệu thực sự tải được.


Bộ mã nguồn này chuyển website từ Google Apps Script HTML Service sang website tĩnh trên Vercel, đồng thời chuyển các thao tác đọc/ghi Google Sheets sang Vercel Serverless Functions.

## 1. Kiến trúc và phân quyền

- `index.html`: giao diện tra cứu, danh mục, OCR và màn hình quản trị.
- `api/data.js`: API đọc dữ liệu công khai từ Google Sheets.
- `api/compare.js`: API đối chiếu và ghi lịch sử tra cứu.
- `api/admin/*`: API quản trị. Mọi thao tác ghi/sửa/ngừng sử dụng đều yêu cầu phiên Admin hợp lệ ở máy chủ.
- `api/upload.js`: tải tệp lên Google Drive; chỉ Admin đã đăng nhập mới sử dụng được.
- `lib/sheets.js`: kết nối Google Sheets bằng tài khoản dịch vụ.
- `lib/auth.js`: xác thực Admin bằng bcrypt và phiên JWT lưu trong cookie `HttpOnly`, `Secure`, `SameSite=Strict`.
- `brandmark.svg`, `favicon.svg`: logo và biểu tượng trình duyệt riêng của website.

Người dùng thông thường chỉ đọc dữ liệu và sử dụng tra cứu/đối chiếu. Mục “Quản lý dữ liệu” luôn hiển thị trên thanh điều hướng. Khi người dùng bấm vào mục này mà chưa đăng nhập, website hiển thị thông báo “Chỉ có admin mới có quyền truy cập” và nút để mở màn hình đăng nhập Admin. Sau khi đăng nhập thành công, website tự chuyển vào màn hình quản lý dữ liệu. Quan trọng hơn, API ghi dữ liệu cũng kiểm tra cookie phiên tại máy chủ; ẩn nút trên trình duyệt không phải là lớp bảo vệ duy nhất.

## 2. Chuẩn bị Google Sheets

### 2.1. Dùng lại bảng tính hiện tại

Nếu bảng tính đang được Apps Script sử dụng đã có đủ bốn trang tính sau thì tiếp tục dùng chính bảng tính đó, không cần tạo bảng mới:

1. `DANH_MUC_VAN_BAN`
2. `QUOC_GIA`
3. `CAN_CU_PHAP_LY`
4. `LICH_SU_TRA_CUU`

Hàng đầu tiên phải có đúng các tên cột và đúng thứ tự dưới đây. Không đổi tên trang tính hoặc tên cột nếu chưa cập nhật tương ứng trong `lib/sheets.js`.

**DANH_MUC_VAN_BAN**

`ID | TEN_VIET_NAM | TEN_NUOC_NGOAI | TU_KHOA | QUOC_GIA | CO_QUAN_CAP | NHOM_CHUNG_THUC | PHAM_VI_APOSTILLE | YEU_CAU_HOP_PHAP_HOA | DIEU_KIEN | TRUONG_HOP_KHONG_CHUNG_THUC | CAN_CU_PHAP_LY | GHI_CHU | TRANG_THAI | NGAY_CAP_NHAT`

**QUOC_GIA**

`ID | QUOC_GIA | QUAN_HE_APOSTILLE | NGAY_HIEU_LUC | GHI_CHU | NGUON_THAM_KHAO | TRANG_THAI`

**CAN_CU_PHAP_LY**

`ID | TEN_VAN_BAN | SO_KY_HIEU | DIEU_KHOAN | NGAY_HIEU_LUC | DUONG_DAN | GHI_CHU`

**LICH_SU_TRA_CUU**

`THOI_GIAN | NGUOI_TRA_CUU | TEN_GIAY_TO | QUOC_GIA | CO_APOSTILLE | KET_QUA | LY_DO | FILE_DINH_KEM`

Nếu chưa có trang tính, tạo trang tính và nhập hàng tiêu đề theo đúng cấu trúc trên. Không xóa các dòng dữ liệu hiện có. Trước khi chuyển hệ thống, nên sao lưu toàn bộ Google Sheets.

### 2.2. Tạo tài khoản dịch vụ Google

1. Mở Google Cloud Console và tạo/chọn một dự án.
2. Bật **Google Sheets API** và **Google Drive API**.
3. Tạo **Service Account**, tạo khóa JSON và tải tệp JSON về máy.
4. Mở Google Sheets đang sử dụng, chọn **Chia sẻ**, cấp quyền **Người chỉnh sửa** cho địa chỉ email `client_email` trong JSON của Service Account.
5. Nếu muốn dùng chức năng lưu tệp Drive, tạo một thư mục Drive riêng. Chia sẻ thư mục đó với `client_email` của Service Account với quyền phù hợp. Sao chép ID thư mục từ URL để cấu hình `DRIVE_FOLDER_ID`.

Không đưa tệp JSON Service Account lên GitHub, không gửi công khai và không đặt nội dung khóa trong `index.html`.

### 2.3. Lấy Spreadsheet ID

Mở URL Google Sheets có dạng:

`https://docs.google.com/spreadsheets/d/SPREADSHEET_ID/edit`

Sao chép phần `SPREADSHEET_ID` ở giữa `/d/` và `/edit`.

## 3. Tạo thông tin Admin

Yêu cầu Node.js 20 trở lên.

Tại thư mục dự án, cài thư viện:

```bash
npm install
```

Tạo chuỗi băm mật khẩu Admin bằng bcrypt:

```bash
node scripts/hash-password.js "MatKhauAdminDaiItNhat12KyTu"
```

Sao chép chuỗi kết quả để đặt làm `ADMIN_PASSWORD_HASH`. Không đặt mật khẩu gốc trong mã nguồn hoặc trong GitHub. Dùng mật khẩu dài, riêng biệt và không dùng chung với tài khoản công vụ khác.

Tạo JWT secret ngẫu nhiên:

```bash
openssl rand -base64 48
```

## 4. Cấu hình biến môi trường trên Vercel

Vào **Vercel → Project → Settings → Environment Variables**, thêm các biến sau cho Production (và Preview nếu cần):

| Tên biến | Giá trị |
|---|---|
| `SPREADSHEET_ID` | ID Google Sheets ở mục 2.3 |
| `GOOGLE_SERVICE_ACCOUNT_JSON_BASE64` | Toàn bộ JSON Service Account đã mã hóa Base64 thành một dòng |
| `ADMIN_USERNAME` | Tên đăng nhập Admin do đơn vị tự đặt |
| `ADMIN_PASSWORD_HASH` | Chuỗi bcrypt tạo ở mục 3 |
| `JWT_SECRET` | Chuỗi ngẫu nhiên tối thiểu 32 ký tự ở mục 3 |
| `DRIVE_FOLDER_ID` | ID thư mục Drive; chỉ cần nếu dùng chức năng tải tệp lên Drive |

Để mã hóa JSON trên macOS/Linux:

```bash
base64 -i service-account.json | tr -d '\n'
```

Trên Windows PowerShell:

```powershell
[Convert]::ToBase64String([IO.File]::ReadAllBytes("service-account.json"))
```

Dán kết quả vào `GOOGLE_SERVICE_ACCOUNT_JSON_BASE64`. Không dán JSON vào README, không commit JSON vào repository. Sau khi thêm/sửa biến môi trường, phải **Redeploy** để phiên bản triển khai nhận cấu hình mới.

## 5. Đưa mã nguồn lên GitHub và Vercel

1. Tạo một repository GitHub mới, ví dụ `tra-cuu-van-ban-nuoc-ngoai`.
2. Đưa toàn bộ thư mục dự án lên repository. Cấu trúc tối thiểu:

```text
.
├── index.html
├── brandmark.svg
├── favicon.svg
├── package.json
├── vercel.json
├── README.md
├── api/
│   ├── data.js
│   ├── compare.js
│   ├── upload.js
│   └── admin/
│       ├── login.js
│       ├── logout.js
│       ├── me.js
│       ├── documents.js
│       ├── countries.js
│       └── legal.js
├── lib/
│   ├── auth.js
│   ├── data.js
│   └── sheets.js
└── scripts/
    └── hash-password.js
```

3. Trên Vercel, chọn **Add New → Project**, Import repository GitHub.
4. Framework Preset chọn **Other**; Build Command và Output Directory để trống theo cấu hình mặc định cho static site/serverless functions.
5. Thêm các biến môi trường ở mục 4.
6. Nhấn **Deploy**.
7. Sau khi deploy, mở website và kiểm tra dữ liệu, đăng nhập Admin, thêm thử một bản ghi kiểm tra rồi xác nhận dòng mới xuất hiện trong Google Sheets.

Khi cập nhật mã nguồn về sau: commit/push lên nhánh GitHub đã kết nối. Vercel sẽ tự triển khai lại. Khi chỉ cập nhật dữ liệu, không cần sửa code hay deploy lại.

## 6. Cách cập nhật dữ liệu làm cơ sở tra cứu

### 6.1. Cập nhật qua giao diện Admin

1. Mở website và bấm mục **Quản lý dữ liệu** trên thanh điều hướng.
2. Website hiển thị thông báo **“Chỉ có admin mới có quyền truy cập”**. Chọn **Đăng nhập Admin**.
3. Nhập tên đăng nhập và mật khẩu Admin được cấu hình trong biến môi trường Vercel.
3. Chọn **Quản lý dữ liệu**.
4. Cập nhật một trong các nhóm dữ liệu:
   - **Danh mục văn bản:** tên tiếng Việt, tên nước ngoài, từ khóa, quốc gia, cơ quan cấp, nhóm chứng thực, phạm vi Apostille, yêu cầu hợp pháp hóa, điều kiện, trường hợp không chứng thực, căn cứ pháp lý và ghi chú.
   - **Quốc gia và Apostille:** tên quốc gia, quan hệ áp dụng, ngày hiệu lực, nguồn tham khảo và ghi chú.
   - **Căn cứ pháp lý:** tên văn bản, số ký hiệu, điều khoản, ngày hiệu lực, đường dẫn nguồn và ghi chú.
5. Nhấn nút **Lưu** tương ứng. Hệ thống ghi dữ liệu vào Google Sheets và tải lại dữ liệu mới.
6. Đăng xuất Admin sau khi hoàn tất.

Khi cần ngừng sử dụng bản ghi văn bản/quốc gia, dùng nút **Ngừng**. Hệ thống đánh dấu `INACTIVE`, không xóa dòng dữ liệu khỏi bảng tính. Bản ghi đã ngừng sẽ không còn được đưa vào tra cứu công khai.

### 6.2. Cập nhật trực tiếp trong Google Sheets

Admin có thể cập nhật trực tiếp các trang tính nếu cần nhập hàng loạt. Phải giữ nguyên hàng tiêu đề và cấu trúc cột. Các giá trị quan trọng:

- `TRANG_THAI`: dùng `ACTIVE` để đưa vào tra cứu; `INACTIVE` để loại khỏi tra cứu.
- `NHOM_CHUNG_THUC`: `KHONG_DIEU_KIEN`, `CO_DIEU_KIEN`, `CAN_XAC_MINH`, `KHONG_DUOC_CHUNG_THUC`.
- `PHAM_VI_APOSTILLE`: `TRONG_PHAM_VI`, `NGOAI_PHAM_VI`, `CAN_XAC_MINH`.
- `YEU_CAU_HOP_PHAP_HOA`: `CAN_XAC_MINH`, `CAN_HOP_PHAP_HOA`, `APOSTILLE`, `MIEN`.
- `QUAN_HE_APOSTILLE`: `AP_DUNG`, `KHONG_AP_DUNG`, `CHUA_AP_DUNG`, `CAN_XAC_MINH`.

Để căn cứ pháp lý trong trang tính `CAN_CU_PHAP_LY` xuất hiện trong kết quả đối chiếu, trường `CAN_CU_PHAP_LY` của bản ghi giấy tờ cần chứa đúng tên văn bản hoặc số ký hiệu tương ứng. Nếu không tìm thấy bản ghi tương ứng, hệ thống hiển thị nội dung trực tiếp trong trường `CAN_CU_PHAP_LY` của giấy tờ.

Mỗi bản ghi văn bản/quốc gia cần có `ID` duy nhất. Khi nhập trực tiếp, có thể dùng UUID làm ID. Không dùng dấu cách thừa hoặc tự đặt giá trị trạng thái khác các mã quy ước trên. Khi thay đổi trực tiếp trên Sheets, website sẽ nhận dữ liệu mới ở lần tải lại trang hoặc lần gọi API kế tiếp; không cần redeploy.

### 6.3. Quy trình kiểm soát dữ liệu trước khi đưa vào sử dụng

1. Xác định đúng loại giấy tờ, tên gọi khác, quốc gia và cơ quan cấp.
2. Kiểm tra nguồn chính thức, phạm vi áp dụng, ngày hiệu lực và tình trạng văn bản.
3. Ghi rõ căn cứ pháp lý, điều khoản và đường dẫn nguồn để người sử dụng có thể kiểm tra.
4. Nếu chưa đủ cơ sở, đặt trạng thái tương ứng là `CAN_XAC_MINH`; không tự suy đoán.
5. Kiểm tra thử bằng phân hệ đối chiếu sau khi lưu; rà soát kết quả và dữ liệu nguồn.
6. Lưu lịch sử thay đổi/nguồn kiểm chứng theo quy trình nội bộ của đơn vị.

## 7. Logo và favicon

- Logo hiển thị trên đầu trang: `brandmark.svg`.
- Biểu tượng tab trình duyệt: `favicon.svg`.

Muốn thay logo, thay nội dung hai tệp SVG bằng logo được đơn vị phê duyệt, giữ nguyên tên tệp hoặc cập nhật đường dẫn trong `index.html`. Commit/push để Vercel triển khai phiên bản mới. Biểu tượng Vercel ở giao diện quản trị dự án Vercel không phải favicon của website; người truy cập website sẽ thấy favicon riêng sau khi trình duyệt làm mới cache.

## 8. Lưu ý kỹ thuật và bảo mật

- API đọc dữ liệu và đối chiếu là công khai theo yêu cầu vận hành website. API thêm/sửa/ngừng dữ liệu và API tải tệp Drive yêu cầu Admin.
- Không chia sẻ Google Sheets quyền chỉnh sửa cho người dùng thông thường. Chỉ cấp quyền cho Service Account và người quản trị dữ liệu được đơn vị cho phép.
- Cookie Admin là cookie `HttpOnly`, `Secure`, `SameSite=Strict`, hết hạn sau 8 giờ. Khi hết hạn, Admin cần đăng nhập lại.
- Giới hạn tải tệp qua giao diện là 3 MB để phù hợp giới hạn request body của Vercel Functions. Chức năng lưu Drive chỉ dành cho Admin; OCR tại trình duyệt vẫn có thể dùng để nhận diện nội dung.
- Không tải lên hệ thống giấy tờ có dữ liệu cá nhân, bí mật nhà nước, bí mật công tác hoặc dữ liệu mà cơ quan không cho phép xử lý trên nền tảng này. Việc lưu tệp vào Google Drive cần được đơn vị cho phép và cấu hình quyền truy cập phù hợp.
- Nên bật xác thực nhiều yếu tố cho tài khoản Google quản lý bảng tính và tài khoản GitHub/Vercel; hạn chế số người có quyền Admin; thay mật khẩu và `JWT_SECRET` khi có sự cố.
- Bản mã nguồn này chưa tích hợp cơ chế rate limiting đăng nhập ở tầng ứng dụng. Nên bật Vercel Firewall/Rate Limiting hoặc lớp bảo vệ tương đương nếu triển khai cho phạm vi truy cập rộng; theo dõi Runtime Logs để phát hiện đăng nhập bất thường.
- Không đưa khóa Service Account, mật khẩu, `JWT_SECRET` hoặc file `.env` lên GitHub.
- Dữ liệu pháp luật, quan hệ Apostille, điều kiện chứng thực phải được cán bộ có trách nhiệm kiểm tra nguồn chính thức và thời điểm hiệu lực trước khi nhập. Kết quả website chỉ hỗ trợ đối chiếu, không thay thế kiểm tra bản chính, xác minh và quyết định của người có thẩm quyền.

## 9. Xử lý lỗi thường gặp

| Hiện tượng | Kiểm tra |
|---|---|
| API báo thiếu `SPREADSHEET_ID` | Kiểm tra biến môi trường Vercel và Redeploy. |
| `The caller does not have permission` | Chia sẻ Google Sheets cho `client_email` của Service Account với quyền Editor. |
| Không tìm thấy trang tính | Kiểm tra đúng tên bốn tab và hàng tiêu đề. |
| Đăng nhập Admin luôn thất bại | Kiểm tra `ADMIN_USERNAME`, `ADMIN_PASSWORD_HASH`; tạo lại hash nếu cần. |
| Đăng nhập được nhưng bị báo hết phiên | Kiểm tra `JWT_SECRET`, đồng hồ hệ thống và cookie; Redeploy sau khi đổi biến. |
| Lưu Drive thất bại | Bật Google Drive API, đặt `DRIVE_FOLDER_ID` và chia sẻ thư mục cho Service Account. |
| Dữ liệu cập nhật chưa hiển thị | Tải lại trang, kiểm tra `TRANG_THAI` và ID; xem Vercel Runtime Logs. |


