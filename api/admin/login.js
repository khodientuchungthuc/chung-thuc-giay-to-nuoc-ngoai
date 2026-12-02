const { verifyPassword, issueToken, cookieOptions } = require('../../lib/auth');
const crypto = require('crypto');
module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  try {
    const expected = process.env.ADMIN_USERNAME;
    const supplied = String((req.body && req.body.username) || '');
    const suppliedBuffer = Buffer.from(supplied);
    const expectedBuffer = Buffer.from(expected || '');
    const userOk = Boolean(expected) && suppliedBuffer.length === expectedBuffer.length && crypto.timingSafeEqual(suppliedBuffer, expectedBuffer);
    const passwordOk = await verifyPassword(req.body && req.body.password);
    if (!userOk || !passwordOk) return res.status(401).json({ error: 'Tên đăng nhập hoặc mật khẩu Admin không chính xác.' });
    res.setHeader('Set-Cookie', `admin_session=${encodeURIComponent(issueToken())}; ${cookieOptions()}`);
    return res.status(200).json({ success: true, message: 'Đăng nhập Admin thành công.' });
  } catch (e) { console.error(e); return res.status(500).json({ error: e.message || 'Không thể đăng nhập.' }); }
};
