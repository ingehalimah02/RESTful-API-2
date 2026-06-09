require('dotenv').config();
const { Pool } = require('pg');
const pool = new Pool({
  user: process.env.PGUSER,
  password: process.env.PGPASSWORD,
  database: process.env.PGDATABASE,
  host: process.env.PGHOST,
  port: process.env.PGPORT,
});

async function migrate() {
  const client = await pool.connect();
  try {
    // Cek apakah column address ada
    const check = await client.query(`
      SELECT column_name FROM information_schema.columns 
      WHERE table_name='companies' AND column_name='address'
    `);
    
    if (check.rowCount > 0) {
      console.log('Renaming column address -> location...');
      await client.query('ALTER TABLE companies RENAME COLUMN address TO location');
      console.log('Done!');
    } else {
      // Cek apakah location sudah ada
      const check2 = await client.query(`
        SELECT column_name FROM information_schema.columns 
        WHERE table_name='companies' AND column_name='location'
      `);
      if (check2.rowCount > 0) {
        console.log('Column location sudah ada, tidak perlu migrasi.');
      } else {
        console.log('Adding column location...');
        await client.query('ALTER TABLE companies ADD COLUMN location TEXT');
        console.log('Done!');
      }
    }
  } catch (err) {
    console.error('Error:', err.message);
  } finally {
    client.release();
    await pool.end();
  }
}

migrate();
