const { getInitialData } = require('../lib/data');
const { hasAdminSession } = require('../lib/auth');
module.exports = async (req, res) => {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
  try {
    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).json(await getInitialData(hasAdminSession(req)));
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: e.message || 'Không thể tải dữ liệu.' });
  }
};
