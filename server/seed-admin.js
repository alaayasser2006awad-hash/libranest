require('dotenv').config();
const bcrypt = require('bcryptjs');
const pool = require('./config/db');

async function run() {
  const hash = await bcrypt.hash('Admin@12345', 10);
  await pool.query(
    `INSERT INTO users (role_id, full_name, email, password_hash)
     VALUES ((SELECT id FROM roles WHERE name = 'admin'), 'Library Admin', 'admin@libranest.com', $1)
     ON CONFLICT (email) DO NOTHING`,
    [hash]
  );
  console.log('Admin created: admin@libranest.com / Admin@12345');
  await pool.end();
}

run().catch((err) => { console.error(err); process.exit(1); });