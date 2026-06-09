// ============================================================
// FILE: src/server.js
// FUNGSI: Entry point aplikasi - menjalankan HTTP server
// Jalankan dengan: npm run start  ATAU  npm run dev
// ============================================================

require('dotenv').config(); // load .env PERTAMA sebelum apapun
const app = require('./app');

const PORT = process.env.PORT || 3000;
const HOST = process.env.HOST || 'localhost';

app.listen(PORT, () => {
  console.log('====================================');
  console.log(`🚀 Server berjalan di http://${HOST}:${PORT}`);
  console.log('====================================');
});
