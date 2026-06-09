// ============================================================
// FILE: src/services/usersService.js
// ============================================================

const bcrypt = require('bcrypt');
const { v4: uuidv4 } = require('uuid');
const pool = require('../db/pool');

const createError = (statusCode, message) => {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
};

const registerUser = async ({ name, email, password, role }) => {
  // Cek email sudah terdaftar
  const checkEmail = await pool.query(
    'SELECT id FROM users WHERE email = $1',
    [email]
  );
  if (checkEmail.rowCount > 0) {
    throw createError(400, 'Email sudah terdaftar');
  }

  const hashedPassword = await bcrypt.hash(password, 10);
  const id = `user-${uuidv4()}`;

  const result = await pool.query(
    `INSERT INTO users (id, name, email, password, role)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, name, email, role, created_at, updated_at`,
    [id, name, email, hashedPassword, role]
  );

  return result.rows[0];
};

const getUserById = async (userId) => {
  const result = await pool.query(
    'SELECT id, name, email, role, created_at, updated_at FROM users WHERE id = $1',
    [userId]
  );

  if (result.rowCount === 0) {
    throw createError(404, 'User tidak ditemukan');
  }

  return result.rows[0];
};

const updateUser = async (id, currentUserId, { name, password }) => {
  // Cek apakah user ada
  const existCheck = await pool.query(
    'SELECT id FROM users WHERE id = $1',
    [id]
  );

  if (existCheck.rowCount === 0) {
    throw createError(404, 'User tidak ditemukan');
  }

  // Cek apakah user milik user yang sedang login
  if (id !== currentUserId) {
    throw createError(403, 'Anda tidak berhak mengubah user ini');
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  const result = await pool.query(
    `UPDATE users
     SET name = $1, password = $2, updated_at = NOW()
     WHERE id = $3
     RETURNING id, name, email, role, created_at, updated_at`,
    [name, hashedPassword, id]
  );

  return result.rows[0];
};

module.exports = { registerUser, getUserById, updateUser };
