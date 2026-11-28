// Creates demo accounts for testing and for the presentation.
// Run once from the server folder:  node seed-demo-users.js
// (Run seed-admin.js first if you also need the admin account.)
require('dotenv').config();
const bcrypt = require('bcryptjs');
const pool = require('./config/db');

const users = [
  { name: 'Demo Member', email: 'member@test.com', password: 'Member1234', role: 'member' },
  { name: 'Second Member', email: 'member2@test.com', password: 'Member1234', role: 'member' },
  { name: 'Demo Librarian', email: 'librarian@libranest.com', password: 'Librarian1234', role: 'librarian' },
];

async function run() {
  for (const u of users) {
    const hash = await bcrypt.hash(u.password, 10);
    await pool.query(
      `INSERT INTO users (role_id, full_name, email, password_hash)
       VALUES ((SELECT id FROM roles WHERE name = $1), $2, $3, $4)
       ON CONFLICT (email) DO NOTHING`,
      [u.role, u.name, u.email, hash]
    );
    console.log(`${u.role}: ${u.email} / ${u.password}`);
  }
  await pool.end();
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
