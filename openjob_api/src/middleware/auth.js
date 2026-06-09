// ============================================================
// FILE: src/middleware/auth.js
// FUNGSI: Memverifikasi JWT token pada endpoint yang dilindungi
// ============================================================

const jwt = require('jsonwebtoken');

// Fungsi untuk membuat error kustom
const createError = (statusCode, message) => {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
};

// Middleware utama autentikasi
const authenticate = (req, res, next) => {
  try {
    const authHeader = req.headers['authorization'];

    if (!authHeader) {
      throw createError(401, 'Authorization header tidak ditemukan');
    }

    // Format header: "Bearer <token>"
    const token = authHeader.split(' ')[1];

    if (!token) {
      throw createError(401, 'Token tidak ditemukan');
    }

    // Verifikasi token menggunakan ACCESS_TOKEN_KEY dari .env
    const decoded = jwt.verify(token, process.env.ACCESS_TOKEN_KEY);

    // Simpan data user ke req.user agar bisa dipakai di route
    req.user = decoded;

    next();
  } catch (err) {
    if (err.name === 'JsonWebTokenError') {
      return next(createError(401, 'Token tidak valid'));
    }
    if (err.name === 'TokenExpiredError') {
      return next(createError(401, 'Token sudah kadaluarsa'));
    }
    next(err);
  }
};

module.exports = { authenticate };
