const { requireAdmin } = require('../../lib/auth');
const { TAB, writeRecord, updateCell, softDelete } = require('../../lib/sheets');
const { randomUUID } = require('crypto');
module.exports = async (req, res) => {
  if (!requireAdmin(req, res)) return;
  try {
    if (req.method === 'POST') {
      const d = req.body || {};
      if (!String(d.name || '').trim()) return res.status(400).json({ error: 'Vui lòng nhập tên giấy tờ.' });
      const id = d.id || randomUUID();
      const row = [id,d.name,d.foreignName || '',d.keywords || '',d.country || '',d.authority || '',d.group || 'CAN_XAC_MINH',d.apostilleScope || 'CAN_XAC_MINH',d.legalization || 'CAN_XAC_MINH',d.conditions || '',d.rejectConditions || '',d.legalBasis || '',d.notes || '',d.status || 'ACTIVE',new Date().toISOString()];
      await writeRecord(TAB.DOCUMENTS, id, row);
      // Lưu qua màn hình Admin là hành động phê duyệt bản ghi danh mục.
      await updateCell(TAB.DOCUMENTS, id, 'TRANG_THAI_PHE_DUYET', 'Đã phê duyệt');
      return res.status(200).json({ success: true, message: 'Đã lưu danh mục văn bản.' });
    }
    if (req.method === 'DELETE') {
      if (!req.query.id) return res.status(400).json({ error: 'Thiếu ID văn bản.' });
      await softDelete(TAB.DOCUMENTS, req.query.id, 14);
      return res.status(200).json({ success: true, message: 'Đã ngừng sử dụng văn bản.' });
    }
    return res.status(405).json({ error: 'Method not allowed' });
  } catch (e) { console.error(e); return res.status(500).json({ error: e.message || 'Lỗi cập nhật văn bản.' }); }
};
