const { checkDocument } = require('../lib/data');
module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  try {
    const result = await checkDocument(req.body, req.headers['x-forwarded-for'] || '');
    return res.status(200).json(result);
  } catch (e) { console.error(e); return res.status(400).json({ error: e.message || 'Không thể đối chiếu.' }); }
};
