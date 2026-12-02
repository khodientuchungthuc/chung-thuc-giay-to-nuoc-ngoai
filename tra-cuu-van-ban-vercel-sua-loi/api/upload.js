const { requireAdmin } = require('../lib/auth');
const { google } = require('googleapis');
const { Readable } = require('stream');
module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  // File chứa thông tin hồ sơ chỉ được lưu bởi Admin đã xác thực.
  if (!requireAdmin(req, res)) return;
  try {
    const { base64, name, mimeType } = req.body || {};
    const allowed = ['application/pdf','image/jpeg','image/png','image/webp'];
    if (!base64 || !name || !allowed.includes(mimeType)) return res.status(400).json({ error: 'File không hợp lệ.' });
    if (base64.length > 4.2 * 1024 * 1024) return res.status(413).json({ error: 'File vượt quá giới hạn 3 MB.' });
    const raw = process.env.GOOGLE_SERVICE_ACCOUNT_JSON_BASE64
      ? Buffer.from(process.env.GOOGLE_SERVICE_ACCOUNT_JSON_BASE64, 'base64').toString('utf8')
      : process.env.GOOGLE_SERVICE_ACCOUNT_JSON;
    if (!raw) throw new Error('Chưa cấu hình tài khoản Google Service Account.');
    const credentials = JSON.parse(raw);
    const auth = new google.auth.JWT({ email: credentials.client_email, key: credentials.private_key, scopes: ['https://www.googleapis.com/auth/drive'] });
    const drive = google.drive({ version: 'v3', auth });
    const buffer = Buffer.from(base64, 'base64');
    const folderId = process.env.DRIVE_FOLDER_ID || undefined;
    const created = await drive.files.create({
      requestBody: { name: String(name).replace(/[\\/]/g, '_').slice(0, 180), ...(folderId ? { parents: [folderId] } : {}) },
      media: { mimeType, body: Readable.from(buffer) },
      fields: 'id,name,webViewLink'
    });
    return res.status(200).json({ id: created.data.id, name: created.data.name, url: created.data.webViewLink || '' });
  } catch (e) { console.error(e); return res.status(500).json({ error: e.message || 'Không thể lưu file vào Google Drive.' }); }
};
