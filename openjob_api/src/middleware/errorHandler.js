// ============================================================
// FILE: src/middleware/errorHandler.js
// FUNGSI: Menangkap semua error — format response harus PERSIS
//         seperti yang diharapkan Postman test Dicoding:
//         { status: 'failed', message: '...' }  → client error (4xx)
//         { status: 'error',  message: '...' }  → server error (5xx)
// PENTING: Postman test mengecek status === 'failed' (bukan 'fail')
// ============================================================

const errorHandler = (err, req, res, next) => {
  console.error(`[ERROR] ${err.message}`);
  const statusCode = err.statusCode || 500;
  return res.status(statusCode).json({
    status: 'failed',
    message: err.message || 'Terjadi kesalahan pada server',
  });
};
module.exports = errorHandler;
