const { TAB, readRows, appendHistory } = require('./sheets');

function normalize(value) {
  return String(value || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
}
async function getInitialData() {
  const [documentsAll, countriesAll, legal] = await Promise.all([
    readRows(TAB.DOCUMENTS), readRows(TAB.COUNTRIES), readRows(TAB.LEGAL)
  ]);
  const documents = documentsAll.filter(x => x.TRANG_THAI !== 'INACTIVE');
  const countries = countriesAll.filter(x => x.TRANG_THAI !== 'INACTIVE');
  const stats = {
    total: documents.length,
    noCondition: documents.filter(x => x.NHOM_CHUNG_THUC === 'KHONG_DIEU_KIEN').length,
    conditional: documents.filter(x => x.NHOM_CHUNG_THUC === 'CO_DIEU_KIEN').length,
    apostille: documents.filter(x => x.PHAM_VI_APOSTILLE === 'TRONG_PHAM_VI').length,
    pending: documents.filter(x => x.NHOM_CHUNG_THUC === 'CAN_XAC_MINH').length
  };
  return { stats, documents, countries, legal };
}
async function checkDocument(input, requestIp = '') {
  if (!input || !input.documentName || !input.country) throw new Error('Vui lòng nhập tên giấy tờ và quốc gia cấp.');
  const [allDocs, allCountries, legalRecords] = await Promise.all([readRows(TAB.DOCUMENTS), readRows(TAB.COUNTRIES), readRows(TAB.LEGAL)]);
  const documents = allDocs.filter(x => x.TRANG_THAI !== 'INACTIVE');
  const countries = allCountries.filter(x => x.TRANG_THAI !== 'INACTIVE');
  const terms = normalize(input.documentName).split(' ').filter(x => x.length > 1);
  let best = null, bestScore = 0;
  for (const doc of documents) {
    const content = normalize([doc.TEN_VIET_NAM, doc.TEN_NUOC_NGOAI, doc.TU_KHOA].join(' '));
    const score = terms.filter(t => content.includes(t)).length;
    if (terms.length && score > bestScore) { bestScore = score; best = doc; }
  }
  const countryInfo = countries.find(x => normalize(x.QUOC_GIA) === normalize(input.country)) || null;
  const result = { verdict: 'CAN_XAC_MINH', title: 'CHƯA ĐỦ CƠ SỞ KẾT LUẬN', reason: [], matchedDocument: best, countryInfo, conditions: [], legalBasis: [], apostilleStatus: 'CHƯA XÁC ĐỊNH' };
  if (!best || bestScore === 0) {
    result.reason.push('Không tìm thấy giấy tờ tương ứng trong danh mục dữ liệu.', 'Cần cán bộ kiểm tra loại giấy tờ, cơ quan cấp và căn cứ pháp lý.');
    await saveHistory(input, result, requestIp); return result;
  }
  if (bestScore / Math.max(terms.length, 1) < 0.5) {
    result.reason.push('Tên giấy tờ chỉ tương đồng một phần với dữ liệu trong hệ thống.', 'Cần xác nhận lại tên giấy tờ và loại văn bản.');
    await saveHistory(input, result, requestIp); return result;
  }
  const group = best.NHOM_CHUNG_THUC;
  const scope = best.PHAM_VI_APOSTILLE;
  const legalization = best.YEU_CAU_HOP_PHAP_HOA;
  const relation = countryInfo ? countryInfo.QUAN_HE_APOSTILLE : 'CAN_XAC_MINH';
  const hasApostille = input.apostille === 'CO';
  const apostilleVerified = input.apostilleVerified === true;
  const originalValid = input.originalValid === true;
  const readable = input.readable === true;
  const noSuspicion = input.noSuspicion === true;
  if (!originalValid) result.reason.push('Chưa xác nhận người yêu cầu đã xuất trình bản chính hợp lệ.');
  if (!readable) result.reason.push('Chưa xác nhận bản chính đầy đủ, rõ ràng và có thể đối chiếu.');
  if (!noSuspicion) result.reason.push('Chưa xác nhận không có dấu hiệu sửa chữa, giả mạo hoặc bất thường.');
  if (relation === 'CAN_XAC_MINH') {
    result.reason.push('Quan hệ áp dụng Công ước Apostille của quốc gia chưa được xác minh.'); result.apostilleStatus = 'CẦN XÁC MINH QUỐC GIA';
  } else if (relation === 'KHONG_AP_DUNG') {
    result.apostilleStatus = 'KHÔNG ÁP DỤNG - KIỂM TRA HỢP PHÁP HÓA LÃNH SỰ';
    if (hasApostille) result.reason.push('Không thể dùng riêng Apostille để thay thế thủ tục hợp pháp hóa lãnh sự trong quan hệ này.');
  } else if (relation === 'CHUA_AP_DUNG') {
    result.apostilleStatus = 'CHƯA ĐẾN NGÀY CÓ HIỆU LỰC'; result.reason.push('Công ước chưa có hiệu lực giữa Việt Nam và quốc gia cấp tại thời điểm kiểm tra.');
  } else if (relation === 'AP_DUNG') {
    if (scope === 'TRONG_PHAM_VI') {
      if (hasApostille && apostilleVerified) result.apostilleStatus = 'CÓ APOSTILLE - ĐÃ XÁC MINH THEO THÔNG TIN KHAI BÁO';
      else if (hasApostille) { result.apostilleStatus = 'CÓ APOSTILLE - CHƯA XÁC MINH'; result.reason.push('Cần kiểm tra tính hợp lệ của Apostille, chữ ký, con dấu và cơ quan cấp.'); }
      else { result.apostilleStatus = 'CHƯA CÓ APOSTILLE'; result.reason.push('Giấy tờ thuộc phạm vi áp dụng Apostille nhưng chưa khai báo có chứng nhận Apostille.'); }
    } else if (scope === 'NGOAI_PHAM_VI') {
      result.apostilleStatus = 'GIẤY TỜ NGOÀI PHẠM VI APOSTILLE'; result.reason.push('Cần kiểm tra thủ tục hợp pháp hóa lãnh sự hoặc trường hợp miễn theo quy định.');
    } else { result.apostilleStatus = 'CHƯA XÁC ĐỊNH PHẠM VI GIẤY TỜ'; result.reason.push('Cần xác minh loại giấy tờ có thuộc phạm vi giấy tờ công của Công ước hay không.'); }
  }
  if (group === 'CAN_XAC_MINH') result.reason.push('Danh mục chưa có kết luận pháp lý được phê duyệt cho loại giấy tờ này.');
  else if (group === 'CO_DIEU_KIEN') result.conditions.push(best.DIEU_KIEN || 'Cần kiểm tra điều kiện cụ thể trong hồ sơ.');
  if (best.TRUONG_HOP_KHONG_CHUNG_THUC) result.conditions.push('Các trường hợp cần từ chối: ' + best.TRUONG_HOP_KHONG_CHUNG_THUC);
  if (best.CAN_CU_PHAP_LY) {
    const declaredBasis = normalize(best.CAN_CU_PHAP_LY);
    const linkedLegal = legalRecords.filter(item => {
      const title = normalize(item.TEN_VAN_BAN);
      const number = normalize(item.SO_KY_HIEU);
      return (title && declaredBasis.includes(title)) || (number && declaredBasis.includes(number));
    });
    if (linkedLegal.length) {
      linkedLegal.forEach(item => {
        const citation = [item.TEN_VAN_BAN, item.SO_KY_HIEU, item.DIEU_KHOAN].filter(Boolean).join(' – ');
        result.legalBasis.push(citation + (item.DUONG_DAN ? ` | Nguồn: ${item.DUONG_DAN}` : ''));
      });
    } else {
      result.legalBasis.push(best.CAN_CU_PHAP_LY);
    }
  }
  const countryNeedsReview = !countryInfo || relation === 'CAN_XAC_MINH' || relation === 'CHUA_AP_DUNG';
  const apostilleNeedsReview = scope === 'CAN_XAC_MINH' || scope === 'NGOAI_PHAM_VI' || (scope === 'TRONG_PHAM_VI' && (!hasApostille || !apostilleVerified));
  const legalizationNeedsReview = legalization === 'CAN_XAC_MINH' || legalization === 'CAN_HOP_PHAP_HOA';
  const basicChecksPass = originalValid && readable && noSuspicion;
  const legalChecksPass = group !== 'CAN_XAC_MINH' && !countryNeedsReview && !apostilleNeedsReview && !legalizationNeedsReview && (group !== 'CO_DIEU_KIEN' || input.conditionsMet === true);
  if (!basicChecksPass) { result.verdict = 'CAN_KIEM_TRA_BAN_CHINH'; result.title = 'CHƯA ĐỦ ĐIỀU KIỆN KIỂM TRA BẢN CHÍNH'; }
  else if (legalChecksPass) {
    result.verdict = 'DU_DIEU_KIEN_SO_BO'; result.title = 'ĐỦ ĐIỀU KIỆN SƠ BỘ ĐỂ XEM XÉT CHỨNG THỰC';
    result.reason.push('Dữ liệu đã đáp ứng các tiêu chí đối chiếu được khai báo.', 'Cán bộ có thẩm quyền vẫn phải trực tiếp kiểm tra bản chính và quyết định theo pháp luật.');
  } else { result.verdict = 'CAN_XAC_MINH'; result.title = 'CẦN KIỂM TRA, BỔ SUNG TRƯỚC KHI KẾT LUẬN'; }
  await saveHistory(input, result, requestIp);
  return result;
}
async function saveHistory(input, result, ip) {
  await appendHistory([new Date().toISOString(), '', input.documentName || '', input.country || '', input.apostille || '', result.title || '', (result.reason || []).join(' | '), input.fileUrl || '']);
}
module.exports = { getInitialData, checkDocument };
