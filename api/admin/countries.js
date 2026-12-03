const { requireAdmin } = require('../../lib/auth');
const { TAB, writeRecord, softDelete } = require('../../lib/sheets');
const { randomUUID } = require('crypto');
module.exports = async (req, res) => {
  if (!requireAdmin(req, res)) return;
  try {
    if (req.method === 'POST') {
      const d = req.body || {};
      if (!String(d.name || '').trim()) return res.status(400).json({ error: 'Vui lòng nhập tên quốc gia.' });
      const id = d.id || randomUUID();
      await writeRecord(TAB.COUNTRIES, id, [id,d.name,d.relation || 'CAN_XAC_MINH',d.effectiveDate || '',d.expiryDate || '',d.note || '',d.source || '','ACTIVE']);
      return res.status(200).json({ success: true, message: 'Đã cập nhật quốc gia.' });
    }
    if (req.method === 'DELETE') {
      if (!req.query.id) return res.status(400).json({ error: 'Thiếu ID quốc gia.' });
      await softDelete(TAB.COUNTRIES, req.query.id, 8);
      return res.status(200).json({ success: true, message: 'Đã ngừng sử dụng quốc gia.' });
    }
    return res.status(405).json({ error: 'Method not allowed' });
  } catch (e) { console.error(e); return res.status(500).json({ error: e.message || 'Lỗi cập nhật quốc gia.' }); }
};
