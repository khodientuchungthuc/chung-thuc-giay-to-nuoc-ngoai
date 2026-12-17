const { requireAdmin } = require('../../lib/auth');
const { TAB, writeRecord, updateCell } = require('../../lib/sheets');
const { randomUUID } = require('crypto');
module.exports = async (req, res) => {
  if (!requireAdmin(req, res)) return;
  try {
    if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
    const d = req.body || {};
    if (!String(d.name || '').trim()) return res.status(400).json({ error: 'Vui lòng nhập tên văn bản pháp lý.' });
    const id = d.id || randomUUID();
    await writeRecord(TAB.LEGAL, id, [id,d.name,d.number || '',d.clause || '',d.effectiveDate || '',d.expiryDate || '',d.url || '',d.note || '']);
    await updateCell(TAB.LEGAL, id, 'TRANG_THAI_PHE_DUYET', 'Đã phê duyệt');
    return res.status(200).json({ success: true, message: 'Đã cập nhật căn cứ pháp lý.' });
  } catch (e) { console.error(e); return res.status(500).json({ error: e.message || 'Lỗi cập nhật căn cứ pháp lý.' }); }
};
