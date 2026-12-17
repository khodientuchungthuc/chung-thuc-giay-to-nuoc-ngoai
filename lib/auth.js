const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');

function cookieOptions() {
  return 'Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=28800';
}
function parseCookies(req) {
  return Object.fromEntries(String(req.headers.cookie || '').split(';').map(x => x.trim()).filter(Boolean).map(x => {
    const i = x.indexOf('='); return [x.slice(0, i), decodeURIComponent(x.slice(i + 1))];
  }));
}
function issueToken() {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32)
    throw new Error('JWT_SECRET phải có tối thiểu 32 ký tự.');
  return jwt.sign({ role: 'admin' }, process.env.JWT_SECRET, {
    expiresIn: '8h',
    issuer: 'tra-cuu-van-ban'
  });
}
function hasAdminSession(req) {
  try {
    const token = parseCookies(req).admin_session;
    if (!token || !process.env.JWT_SECRET) return false;
    const payload = jwt.verify(token, process.env.JWT_SECRET, { issuer: 'tra-cuu-van-ban' });
    return payload.role === 'admin';
  } catch (_) {
    return false;
  }
}
function requireAdmin(req, res) {
  try {
    const token = parseCookies(req).admin_session;
    if (!token) throw new Error('missing');
    const payload = jwt.verify(token, process.env.JWT_SECRET, { issuer: 'tra-cuu-van-ban' });
    if (payload.role !== 'admin') throw new Error('role');
    return true;
  } catch (_) {
    res.status(401).json({ error: 'Phiên đăng nhập Admin không hợp lệ hoặc đã hết hạn.' });
    return false;
  }
}
async function verifyPassword(password) {
  const hash = process.env.ADMIN_PASSWORD_HASH;
  if (hash) return bcrypt.compare(String(password || ''), hash);

  // Phương án cấu hình trực tiếp trong Environment Variables của Vercel.
  // Giá trị này chỉ tồn tại ở máy chủ, không được gửi xuống trình duyệt.
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) throw new Error('Chưa cấu hình ADMIN_PASSWORD hoặc ADMIN_PASSWORD_HASH trên Vercel.');
  const actualBuffer = Buffer.from(String(password || ''), 'utf8');
  const expectedBuffer = Buffer.from(expected, 'utf8');
  return actualBuffer.length === expectedBuffer.length && crypto.timingSafeEqual(actualBuffer, expectedBuffer);
}
module.exports = { cookieOptions, issueToken, requireAdmin, hasAdminSession, verifyPassword };
