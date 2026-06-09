// ============================================================
// FILE: reset-test-db.js
// FUNGSI: Hapus semua data test agar Postman test bisa diulang
// Jalankan: node reset-test-db.js
// ============================================================

require('dotenv').config();
const { Pool } = require('pg');

const pool = new Pool({
  user: process.env.PGUSER,
  password: process.env.PGPASSWORD,
  database: process.env.PGDATABASE,
  host: process.env.PGHOST,
  port: process.env.PGPORT,
});

async function resetTestData() {
  const client = await pool.connect();
  try {
    console.log('🔄 Mereset data test...');
    await client.query('BEGIN');

    // Hapus semua data (urutan harus benar karena foreign key)
    await client.query('DELETE FROM bookmarks');
    await client.query('DELETE FROM applications');
    await client.query('DELETE FROM documents');
    await client.query('DELETE FROM jobs');
    await client.query('DELETE FROM categories');
    await client.query('DELETE FROM companies');
    await client.query('DELETE FROM authentications');
    await client.query('DELETE FROM users');

    await client.query('COMMIT');
    console.log('✅ Database berhasil direset. Siap untuk test baru!');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('❌ Gagal reset database:', err.message);
  } finally {
    client.release();
    await pool.end();
  }
}

resetTestData();
