const { TAB, readRows, appendHistory } = require('./sheets');

function normalize(value) {
  return String(value || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
}
function isActive(row) {
  const status = normalize(row.TRANG_THAI || '');
  return !['inactive','ngung su dung','da ngung'].includes(status);
}
function isApproved(row) {
  const raw = row.TRANG_THAI_PHE_DUYET || row.TRANG_THAI || '';
  const status = normalize(raw);
  return ['active','approved','da phe duyet','phe duyet','da duyet'].includes(status);
}
function relationCode(country) {
  if (!country || !isApproved(country)) return 'CAN_XAC_MINH';
  const raw = String(country.QUAN_HE_APOSTILLE || '').trim();
  const v = normalize(raw);
  if (['ap_dung','ap dung','co quan he ap dung'].includes(v)) return 'AP_DUNG';
  if (['khong_ap_dung','khong ap dung'].includes(v)) return 'KHONG_AP_DUNG';
  if (['chua_ap_dung','chua ap dung'].includes(v)) return 'CHUA_AP_DUNG';
  if (v.includes('khong co quan he ap dung') || v.includes('khong ap dung cong uoc')) return 'KHONG_AP_DUNG';
  if (v.includes('chua ap dung') || v.includes('chua co hieu luc')) return 'CHUA_AP_DUNG';
  if (v.includes('co hieu luc doi voi viet nam') || v.includes('co quan he ap dung voi viet nam')) return 'AP_DUNG';
  return 'CAN_XAC_MINH';
}
function documentGroup(doc) {
  const raw = normalize(doc.NHOM_CHUNG_THUC);
  // Chấp nhận cả mã phân loại chuẩn và mô tả nghiệp vụ đang có trong Sheet.
  if (raw.includes('khong duoc chung thuc')) return 'KHONG_DUOC_CHUNG_THUC';
  if (raw === 'khong dieu kien' || raw.includes('khong co dieu kien') || raw.includes('khong can dieu kien') || raw.includes('khong yeu cau dieu kien')) return 'KHONG_DIEU_KIEN';
  if (raw === 'co dieu kien' || raw.includes('co dieu kien') || raw.includes('neu dap ung dieu kien') || raw.includes('neu thuoc truong hop duoc tiep nhan') || raw.includes('kiem tra ngoai le phap luat')) return 'CO_DIEU_KIEN';
  if (raw.includes('can xac minh')) return 'CAN_XAC_MINH';
  return 'CAN_XAC_MINH';
}
function apostilleScope(doc) {
  const raw = normalize(doc.PHAM_VI_APOSTILLE);
  if (raw === 'trong pham vi' || raw === 'trong pham vi apostille') return 'TRONG_PHAM_VI';
  if (raw === 'ngoai pham vi' || raw === 'ngoai pham vi apostille') return 'NGOAI_PHAM_VI';
  if (raw === 'can xac minh') return 'CAN_XAC_MINH';
  if (raw.includes('ngoai pham vi') || raw.includes('khong tu dong yeu cau apostille')) return 'NGOAI_PHAM_VI';
  // Mô tả chung về giấy tờ công vẫn cần xác minh chủ thể cấp và từng loại giấy tờ.
  return 'CAN_XAC_MINH';
}
function parseDate(value) {
  if (!value) return null;
  const s = String(value).trim();
  let m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (m) return new Date(Number(m[3]), Number(m[2])-1, Number(m[1]));
  m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return new Date(Number(m[1]), Number(m[2])-1, Number(m[3]));
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? null : d;
}
function inEffectivePeriod(row, startKey='NGAY_HIEU_LUC', endKey='NGAY_HET_HIEU_LUC') {
  const now = new Date();
  const start = parseDate(row[startKey]);
  const end = parseDate(row[endKey]);
  return (!start || start <= now) && (!end || end >= now);
}
function findExemption(exemptions, doc, inputName, countryInfo) {
  const docNames = normalize([doc.TEN_VIET_NAM, doc.TEN_NUOC_NGOAI, inputName].join(' '));
  const countryId = String(countryInfo && countryInfo.ID || '');
  const countryName = normalize(countryInfo && countryInfo.QUOC_GIA || '');
  return exemptions.find(ex => {
    if (!isApproved(ex) || !inEffectivePeriod(ex, 'NGAY_BAT_DAU', 'NGAY_KET_THUC')) return false;
    const exCountryId = String(ex.ID_QUOC_GIA || '');
    const exCountry = normalize(ex.QUOC_GIA || '');
    if (exCountryId && countryId && exCountryId !== countryId) return false;
    if (exCountry && !['ap dung chung','nhieu quoc gia',''].includes(exCountry) && countryName && exCountry !== countryName) return false;
    const type = normalize(ex.LOAI_GIAY_TO || '');
    if (!type) return false;
    const typeTerms = type.split(' ').filter(t => t.length > 2);
    if (!typeTerms.length) return false;
    const hits = typeTerms.filter(t => docNames.includes(t)).length;
    return hits / typeTerms.length >= 0.6 || docNames.includes(type);
  }) || null;
}
async function getInitialData(adminView = false) {
  const [documentsAll, countriesAll, legal, conditions, exemptions, sources, authorities] = await Promise.all([
    readRows(TAB.DOCUMENTS), readRows(TAB.COUNTRIES), readRows(TAB.LEGAL),
    readRows(TAB.CONDITIONS), readRows(TAB.EXEMPTIONS), readRows(TAB.SOURCES), readRows(TAB.AUTHORITIES)
  ]);
  const allDocuments = documentsAll.filter(isActive);
  const allCountries = countriesAll.filter(isActive);
  const documents = adminView ? allDocuments : allDocuments.filter(isApproved);
  const countries = adminView ? allCountries : allCountries.filter(isApproved);
  const visibleLegal = adminView ? legal : legal.filter(isApproved);
  const visibleConditions = adminView ? conditions : conditions.filter(x => isActive(x) && isApproved(x));
  const visibleExemptions = adminView ? exemptions : exemptions.filter(x => isActive(x) && isApproved(x));
  const visibleSources = sources.filter(x => isActive(x) && (adminView || isApproved(x)));
  const visibleAuthorities = authorities.filter(x => isActive(x) && (adminView || isApproved(x)));
  // Thống kê số bản ghi đang có trong danh mục, không phụ thuộc trạng thái phê duyệt.
  // Các chỉ số này chỉ phản ánh số lượng dữ liệu, không phải kết luận pháp lý.
  const stats = {
    // Hai chỉ số đầu đếm loại giấy tờ/văn bản đang có trong danh mục,
    // không phụ thuộc phê duyệt; không phải kết luận pháp lý.
    total: allDocuments.length,
    approved: allDocuments.filter(isApproved).length,
    noCondition: allDocuments.filter(x => documentGroup(x) === 'KHONG_DIEU_KIEN').length,
    conditional: allDocuments.filter(x => documentGroup(x) === 'CO_DIEU_KIEN').length,
    // Chỉ đếm quốc gia được xác minh/phê duyệt có quan hệ áp dụng Apostille với Việt Nam.
    apostille: allCountries.filter(x => isApproved(x) && relationCode(x) === 'AP_DUNG').length,
    pending: allDocuments.filter(x => !isApproved(x)).length
  };
  return { stats, documents, countries, legal: visibleLegal, conditions: visibleConditions, exemptions: visibleExemptions, sources: visibleSources, authorities: visibleAuthorities };
}
async function checkDocument(input, requestIp = '') {
  if (!input || !input.documentName || !input.country) throw new Error('Vui lòng nhập tên giấy tờ và quốc gia cấp.');
  const [allDocs, allCountries, legalRecords, allConditions, allExemptions] = await Promise.all([
    readRows(TAB.DOCUMENTS), readRows(TAB.COUNTRIES), readRows(TAB.LEGAL),
    readRows(TAB.CONDITIONS), readRows(TAB.EXEMPTIONS)
  ]);
  const documents = allDocs.filter(x => isActive(x) && isApproved(x));
  const countries = allCountries.filter(isActive);
  const conditionsData = allConditions.filter(x => isActive(x) && isApproved(x) && inEffectivePeriod(x));
  const exemptions = allExemptions.filter(isActive);
  const terms = normalize(input.documentName).split(' ').filter(x => x.length > 1);
  let best = null, bestScore = 0;
  for (const doc of documents) {
    const content = normalize([doc.TEN_VIET_NAM, doc.TEN_NUOC_NGOAI, doc.TU_KHOA].join(' '));
    const score = terms.filter(t => content.includes(t)).length;
    if (terms.length && score > bestScore) { bestScore = score; best = doc; }
  }
  const countryInfo = countries.find(x => normalize(x.QUOC_GIA) === normalize(input.country)) || null;
  const relation = relationCode(countryInfo);
  const result = { verdict: 'CAN_XAC_MINH', title: 'CHƯA ĐỦ CƠ SỞ KẾT LUẬN', reason: [], matchedDocument: best, countryInfo, conditions: [], legalBasis: [], apostilleStatus: 'CHƯA XÁC ĐỊNH', exemption: null };
  if (!best || bestScore === 0) {
    result.reason.push('Không tìm thấy giấy tờ đã được phê duyệt tương ứng trong danh mục. Có thể dữ liệu đang chờ duyệt hoặc chưa được cập nhật.');
    await saveHistory(input, result, requestIp); return result;
  }
  if (bestScore / Math.max(terms.length, 1) < 0.5) {
    result.reason.push('Tên giấy tờ chỉ tương đồng một phần với dữ liệu trong hệ thống.', 'Cần xác nhận lại tên giấy tờ và loại văn bản.');
    await saveHistory(input, result, requestIp); return result;
  }
  const group = documentGroup(best);
  const scope = apostilleScope(best);
  const exemption = findExemption(exemptions, best, input.documentName, countryInfo);
  result.exemption = exemption;
  const legalizationText = normalize(best.YEU_CAU_HOP_PHAP_HOA);
  const hasApostille = input.apostille === 'CO';
  const apostilleVerified = input.apostilleVerified === true;
  const originalValid = input.originalValid === true;
  const readable = input.readable === true;
  const noSuspicion = input.noSuspicion === true;

  if (!originalValid) result.reason.push('Chưa xác nhận người yêu cầu đã xuất trình bản chính hợp lệ.');
  if (!readable) result.reason.push('Chưa xác nhận bản chính đầy đủ, rõ ràng và có thể đối chiếu.');
  if (!noSuspicion) result.reason.push('Chưa xác nhận không có dấu hiệu sửa chữa, giả mạo hoặc bất thường.');

  if (exemption) {
    result.apostilleStatus = 'CÓ DỮ LIỆU VỀ TRƯỜNG HỢP MIỄN HỢP PHÁP HÓA';
    result.conditions.push('Căn cứ miễn: ' + (exemption.PHAM_VI_MIEN || exemption.LOAI_GIAY_TO || '') + '. Điều kiện: ' + (exemption.DIEU_KIEN_AP_DUNG || 'Kiểm tra theo căn cứ được dẫn.'));
    result.legalBasis.push(exemption.CAN_CU_PHAP_LY || '');
  } else if (relation === 'CAN_XAC_MINH') {
    result.reason.push('Quan hệ áp dụng Công ước Apostille của quốc gia chưa được phê duyệt/xác minh trong dữ liệu.');
    result.apostilleStatus = 'CẦN XÁC MINH QUỐC GIA';
  } else if (relation === 'KHONG_AP_DUNG') {
    result.apostilleStatus = 'KHÔNG CÓ QUAN HỆ ÁP DỤNG - KIỂM TRA HỢP PHÁP HÓA LÃNH SỰ HOẶC CĂN CỨ MIỄN';
    if (hasApostille) result.reason.push('Không thể dùng riêng Apostille để thay thế thủ tục hợp pháp hóa lãnh sự trong quan hệ này.');
  } else if (relation === 'CHUA_AP_DUNG') {
    result.apostilleStatus = 'CHƯA ĐẾN NGÀY CÓ HIỆU LỰC';
    result.reason.push('Công ước chưa có hiệu lực giữa Việt Nam và quốc gia cấp tại thời điểm kiểm tra.');
  } else if (relation === 'AP_DUNG') {
    if (scope === 'TRONG_PHAM_VI') {
      if (hasApostille && apostilleVerified) result.apostilleStatus = 'CÓ APOSTILLE - ĐÃ ĐƯỢC KHAI BÁO XÁC MINH';
      else if (hasApostille) { result.apostilleStatus = 'CÓ APOSTILLE - CHƯA XÁC MINH'; result.reason.push('Cần kiểm tra tính hợp lệ của Apostille, chữ ký, con dấu và cơ quan cấp.'); }
      else { result.apostilleStatus = 'CHƯA CÓ APOSTILLE'; result.reason.push('Cần kiểm tra yêu cầu Apostille hoặc căn cứ miễn hợp pháp hóa khác.'); }
    } else {
      result.apostilleStatus = 'CHƯA XÁC ĐỊNH PHẠM VI GIẤY TỜ';
      result.reason.push('Mô tả trong danh mục chưa đủ để xác định giấy tờ cụ thể có thuộc phạm vi Công ước hay không.');
    }
  }

  if (group === 'CAN_XAC_MINH') result.reason.push('Danh mục giấy tờ chưa có trạng thái phân loại nghiệp vụ được phê duyệt.');
  else if (group === 'CO_DIEU_KIEN') result.conditions.push(best.DIEU_KIEN || 'Cần kiểm tra điều kiện cụ thể trong hồ sơ.');
  if (best.TRUONG_HOP_KHONG_CHUNG_THUC) result.conditions.push('Các trường hợp cần từ chối: ' + best.TRUONG_HOP_KHONG_CHUNG_THUC);

  const matchedConditions = conditionsData.filter(c =>
    (!c.ID_VAN_BAN || String(c.ID_VAN_BAN) === String(best.ID)) &&
    (!c.ID_QUOC_GIA || (countryInfo && String(c.ID_QUOC_GIA) === String(countryInfo.ID)))
  );
  matchedConditions.forEach(c => {
    if (c.NOI_DUNG_DIEU_KIEN) result.conditions.push(c.NOI_DUNG_DIEU_KIEN);
    if (c.KET_QUA_KHI_KHONG_DAT) result.conditions.push('Nếu không đáp ứng: ' + c.KET_QUA_KHI_KHONG_DAT);
  });
  if (best.CAN_CU_PHAP_LY) {
    const declaredBasis = normalize(best.CAN_CU_PHAP_LY);
    const linkedLegalAll = legalRecords.filter(item => {
      const title = normalize(item.TEN_VAN_BAN), number = normalize(item.SO_KY_HIEU);
      return (title && declaredBasis.includes(title)) || (number && declaredBasis.includes(number));
    });
    const linkedLegal = linkedLegalAll.filter(item => isApproved(item));
    if (linkedLegal.length) linkedLegal.forEach(item => {
      const citation = [item.TEN_VAN_BAN, item.SO_KY_HIEU, item.DIEU_KHOAN].filter(Boolean).join(' – ');
      result.legalBasis.push(citation + (item.DUONG_DAN ? ` | Nguồn: ${item.DUONG_DAN}` : ''));
    });
    else {
      result.legalBasis.push(best.CAN_CU_PHAP_LY + ' (nội dung dẫn chiếu cần được rà soát/phê duyệt trong danh mục căn cứ pháp lý).');
      if (linkedLegalAll.length) result.reason.push('Có căn cứ pháp lý tương ứng nhưng trạng thái chưa được phê duyệt.');
    }
  }
  if (!exemption && (legalizationText.includes('mien') || legalizationText.includes('ngoai le'))) {
    result.reason.push('Danh mục có đề cập trường hợp miễn/ngoại lệ nhưng chưa tìm thấy bản ghi miễn đã được phê duyệt tương ứng.');
  }
  const countryNeedsReview = !countryInfo || relation === 'CAN_XAC_MINH' || relation === 'CHUA_AP_DUNG';
  const apostilleNeedsReview = !exemption && (scope === 'CAN_XAC_MINH' || scope === 'NGOAI_PHAM_VI' || (scope === 'TRONG_PHAM_VI' && (!hasApostille || !apostilleVerified)));
  const legalizationNeedsReview = !exemption && (legalizationText.includes('can xac minh') || legalizationText.includes('kiem tra') || legalizationText.includes('hop phap hoa'));
  const basicChecksPass = originalValid && readable && noSuspicion;
  const legalChecksPass = group !== 'CAN_XAC_MINH' && !countryNeedsReview && !apostilleNeedsReview && !legalizationNeedsReview && (group !== 'CO_DIEU_KIEN' || input.conditionsMet === true);
  if (!basicChecksPass) { result.verdict = 'CAN_KIEM_TRA_BAN_CHINH'; result.title = 'CHƯA ĐỦ ĐIỀU KIỆN KIỂM TRA BẢN CHÍNH'; }
  else if (group === 'KHONG_DUOC_CHUNG_THUC') { result.verdict = 'KHONG_DU_DIEU_KIEN'; result.title = 'THUỘC TRƯỜNG HỢP CẦN TỪ CHỐI THEO DỮ LIỆU ĐÃ PHÊ DUYỆT'; }
  else if (legalChecksPass) {
    result.verdict = 'DU_DIEU_KIEN_SO_BO'; result.title = 'ĐỦ ĐIỀU KIỆN SƠ BỘ ĐỂ XEM XÉT CHỨNG THỰC';
    result.reason.push('Dữ liệu đã đáp ứng các tiêu chí đối chiếu được khai báo.', 'Cán bộ có thẩm quyền vẫn phải trực tiếp kiểm tra bản chính và quyết định theo pháp luật.');
  } else { result.verdict = 'CAN_XAC_MINH'; result.title = 'CẦN KIỂM TRA, BỔ SUNG TRƯỚC KHI KẾT LUẬN'; }
  result.conditions = [...new Set(result.conditions.filter(Boolean))];
  result.legalBasis = [...new Set(result.legalBasis.filter(Boolean))];
  await saveHistory(input, result, requestIp);
  return result;
}
async function saveHistory(input, result, ip) {
  try {
    await appendHistory([new Date().toISOString(), '', input.documentName || '', input.country || '', input.apostille || '', result.title || '', (result.reason || []).join(' | '), input.fileUrl || '']);
  } catch (e) {
    // Lịch sử không được làm hỏng kết quả đối chiếu nếu trang lịch sử chưa sẵn sàng.
    console.error('Không ghi được lịch sử tra cứu:', e.message);
  }
}
module.exports = { getInitialData, checkDocument, isApproved, relationCode };
