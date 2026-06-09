// ============================================================
// FILE: src/services/categoriesService.js
// FUNGSI: CRUD untuk kategori pekerjaan
// ============================================================

const { v4: uuidv4 } = require('uuid');
const pool = require('../db/pool');

// ─── Get semua categories ─────────────────────────────────────
const getAllCategories = async () => {
  const result = await pool.query(
    'SELECT id, name, created_at, updated_at FROM categories ORDER BY name ASC'
  );
  return result.rows;
};

// ─── Get category by ID ───────────────────────────────────────
const getCategoryById = async (id) => {
  const result = await pool.query(
    'SELECT id, name, created_at, updated_at FROM categories WHERE id = $1',
    [id]
  );

  if (result.rowCount === 0) {
    const err = new Error('Kategori tidak ditemukan');
    err.statusCode = 404;
    throw err;
  }

  return result.rows[0];
};

// ─── Buat category baru ───────────────────────────────────────
const createCategory = async ({ name }) => {
  // Cek nama sudah ada
  const check = await pool.query(
    'SELECT id FROM categories WHERE name = $1',
    [name]
  );
  if (check.rowCount > 0) {
    const err = new Error('Nama kategori sudah ada');
    err.statusCode = 400;
    throw err;
  }

  const id = `category-${uuidv4()}`;
  const result = await pool.query(
    'INSERT INTO categories (id, name) VALUES ($1, $2) RETURNING id, name, created_at, updated_at',
    [id, name]
  );

  return result.rows[0];
};

// ─── Update category ──────────────────────────────────────────
const updateCategory = async (id, { name }) => {
  const result = await pool.query(
    `UPDATE categories SET name = $1, updated_at = NOW() WHERE id = $2
     RETURNING id, name, created_at, updated_at`,
    [name, id]
  );

  if (result.rowCount === 0) {
    const err = new Error('Kategori tidak ditemukan');
    err.statusCode = 404;
    throw err;
  }

  return result.rows[0];
};

// ─── Hapus semua categories ───────────────────────────────────
const deleteAllCategories = async () => {
  await pool.query('DELETE FROM categories');
};

// ─── Hapus category by ID ─────────────────────────────────────
const deleteCategoryById = async (id) => {
  const result = await pool.query('DELETE FROM categories WHERE id = $1', [id]);

  if (result.rowCount === 0) {
    const err = new Error('Kategori tidak ditemukan');
    err.statusCode = 404;
    throw err;
  }
};

module.exports = {
  getAllCategories,
  getCategoryById,
  createCategory,
  updateCategory,
  deleteAllCategories,
  deleteCategoryById,
};
