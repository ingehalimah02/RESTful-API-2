// ============================================================
// FILE: src/services/companiesService.js
// FUNGSI: CRUD untuk data perusahaan
// ============================================================

const { v4: uuidv4 } = require('uuid');
const pool = require('../db/pool');

// ─── Get semua companies ──────────────────────────────────────
const getAllCompanies = async () => {
  const result = await pool.query(
    'SELECT id, name, description, location, logo_url, website FROM companies ORDER BY created_at DESC'
  );
  return result.rows;
};

// ─── Get company by ID ────────────────────────────────────────
const getCompanyById = async (id) => {
  const result = await pool.query(
    'SELECT id, name, description, location, logo_url, website, user_id, created_at FROM companies WHERE id = $1',
    [id]
  );

  if (result.rowCount === 0) {
    const err = new Error('Company tidak ditemukan');
    err.statusCode = 404;
    throw err;
  }

  return result.rows[0];
};

// ─── Buat company baru ────────────────────────────────────────
const createCompany = async (userId, { name, description, location, logo_url, website }) => {
  const id = `company-${uuidv4()}`;

  const result = await pool.query(
    `INSERT INTO companies (id, user_id, name, description, location, logo_url, website)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING id, name, description, location, logo_url, website, created_at`,
    [id, userId, name, description, location, logo_url, website]
  );

  return result.rows[0];
};

// ─── Update company ───────────────────────────────────────────
const updateCompany = async (id, userId, { name, description, location, logo_url, website }) => {
  // Cek apakah company ada
  const existCheck = await pool.query(
    'SELECT id, user_id FROM companies WHERE id = $1',
    [id]
  );

  if (existCheck.rowCount === 0) {
    const err = new Error('Company tidak ditemukan');
    err.statusCode = 404;
    throw err;
  }

  // Cek apakah company milik user yang sedang login
  if (existCheck.rows[0].user_id !== userId) {
    const err = new Error('Anda tidak berhak mengubah company ini');
    err.statusCode = 403;
    throw err;
  }

  const result = await pool.query(
    `UPDATE companies
     SET name = $1, description = $2, location = $3, logo_url = $4, website = $5, updated_at = NOW()
     WHERE id = $6
     RETURNING id, name, description, location, logo_url, website, updated_at`,
    [name, description, location, logo_url, website, id]
  );

  return result.rows[0];
};

// ─── Hapus company ────────────────────────────────────────────
const deleteCompany = async (id, userId) => {
  // Cek apakah company ada
  const existCheck = await pool.query(
    'SELECT id, user_id FROM companies WHERE id = $1',
    [id]
  );

  if (existCheck.rowCount === 0) {
    const err = new Error('Company tidak ditemukan');
    err.statusCode = 404;
    throw err;
  }

  // Cek apakah company milik user yang sedang login
  if (existCheck.rows[0].user_id !== userId) {
    const err = new Error('Anda tidak berhak menghapus company ini');
    err.statusCode = 403;
    throw err;
  }

  await pool.query('DELETE FROM companies WHERE id = $1', [id]);
};

module.exports = {
  getAllCompanies,
  getCompanyById,
  createCompany,
  updateCompany,
  deleteCompany,
};
