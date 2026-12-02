const bcrypt = require('bcryptjs');
const password = process.argv[2];
if (!password || password.length < 12) {
  console.error('Cách dùng: node scripts/hash-password.js "MatKhauDaiItNhat12KyTu"');
  process.exit(1);
}
console.log(bcrypt.hashSync(password, 12));
