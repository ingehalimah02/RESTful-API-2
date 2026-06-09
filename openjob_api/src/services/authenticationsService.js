// ============================================================
// FILE: src/services/authenticationsService.js
// FUNGSI: Login, logout, dan refresh token JWT
// ============================================================

const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const pool = require('../db/pool');

// ─── Login ────────────────────────────────────────────────────
const login = async ({ email, password }) => {
  // Cari user berdasarkan email
  const result = await pool.query(
    'SELECT id, name, email, password, role FROM users WHERE email = $1',
    [email]
  );

  if (result.rowCount === 0) {
    const err = new Error('Email atau password salah');
    err.statusCode = 401;
    throw err;
  }

  const user = result.rows[0];

  // Bandingkan password dengan hash yang tersimpan
  const isPasswordValid = await bcrypt.compare(password, user.password);
  if (!isPasswordValid) {
    const err = new Error('Email atau password salah');
    err.statusCode = 401;
    throw err;
  }

  // Buat payload untuk token
  const payload = { id: user.id, email: user.email, role: user.role };

  // Buat access token (berlaku 15 menit)
  const accessToken = jwt.sign(payload, process.env.ACCESS_TOKEN_KEY, {
    expiresIn: '15m',
  });

  // Buat refresh token (berlaku 7 hari)
  const refreshToken = jwt.sign(payload, process.env.REFRESH_TOKEN_KEY, {
    expiresIn: '7d',
  });

  // Simpan refresh token ke database
  await pool.query('INSERT INTO authentications (token) VALUES ($1)', [
    refreshToken,
  ]);

  return {
    accessToken,
    refreshToken,
    user: { id: user.id, name: user.name, email: user.email, role: user.role },
  };
};

// ─── Refresh Token ────────────────────────────────────────────
const refreshToken = async (token) => {
  // Cek token ada di database
  const result = await pool.query(
    'SELECT token FROM authentications WHERE token = $1',
    [token]
  );

  if (result.rowCount === 0) {
    const err = new Error('Refresh token tidak valid');
    err.statusCode = 400;
    throw err;
  }

  // Verifikasi refresh token
  let decoded;
  try {
    decoded = jwt.verify(token, process.env.REFRESH_TOKEN_KEY);
  } catch {
    const err = new Error('Refresh token tidak valid atau sudah kadaluarsa');
    err.statusCode = 401;
    throw err;
  }

  // Buat access token baru
  const payload = { id: decoded.id, email: decoded.email, role: decoded.role };
  const accessToken = jwt.sign(payload, process.env.ACCESS_TOKEN_KEY, {
    expiresIn: '15m',
  });

  return { accessToken };
};

// ─── Logout ───────────────────────────────────────────────────
const logout = async (token) => {
  const result = await pool.query(
    'DELETE FROM authentications WHERE token = $1',
    [token]
  );

  if (result.rowCount === 0) {
    const err = new Error('Refresh token tidak ditemukan');
    err.statusCode = 400;
    throw err;
  }
};

module.exports = { login, refreshToken, logout };
