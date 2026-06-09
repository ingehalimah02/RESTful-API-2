// ============================================================
// FILE: src/services/bookmarksService.js
// FUNGSI: Simpan dan hapus bookmark job
// ============================================================

const { v4: uuidv4 } = require('uuid');
const pool = require('../db/pool');

// ─── Tambah bookmark ──────────────────────────────────────────
const createBookmark = async (userId, jobId) => {
  // Cek job ada
  const jobCheck = await pool.query('SELECT id FROM jobs WHERE id = $1', [jobId]);
  if (jobCheck.rowCount === 0) {
    const err = new Error('Job tidak ditemukan');
    err.statusCode = 404;
    throw err;
  }

  // Cek sudah di-bookmark
  const dupCheck = await pool.query(
    'SELECT id FROM bookmarks WHERE user_id = $1 AND job_id = $2',
    [userId, jobId]
  );
  if (dupCheck.rowCount > 0) {
    const err = new Error('Job sudah di-bookmark');
    err.statusCode = 400;
    throw err;
  }

  const id = `bookmark-${uuidv4()}`;
  const result = await pool.query(
    `INSERT INTO bookmarks (id, user_id, job_id) VALUES ($1, $2, $3)
     RETURNING id, user_id, job_id, created_at`,
    [id, userId, jobId]
  );

  return result.rows[0];
};

// ─── Get bookmark by ID ───────────────────────────────────────
const getBookmarkById = async (id) => {
  const result = await pool.query(
    `SELECT b.id, b.user_id, b.job_id, b.created_at,
            j.title, j.description, j.location, j.salary_min, j.salary_max, j.job_type,
            j.company_id, j.category_id, j.created_at AS job_created_at, j.updated_at AS job_updated_at,
            c.name AS company_name, c.logo_url AS company_logo, c.website AS company_website,
            cat.name AS category_name
     FROM bookmarks b
     LEFT JOIN jobs j ON b.job_id = j.id
     LEFT JOIN companies c ON j.company_id = c.id
     LEFT JOIN categories cat ON j.category_id = cat.id
     WHERE b.id = $1`,
    [id]
  );

  if (result.rowCount === 0) {
    const err = new Error('Bookmark tidak ditemukan');
    err.statusCode = 404;
    throw err;
  }

  return result.rows[0];
};

// ─── Hapus bookmark ───────────────────────────────────────────
const deleteBookmark = async (userId, jobId) => {
  const result = await pool.query(
    'DELETE FROM bookmarks WHERE user_id = $1 AND job_id = $2',
    [userId, jobId]
  );

  if (result.rowCount === 0) {
    const err = new Error('Bookmark tidak ditemukan');
    err.statusCode = 404;
    throw err;
  }
};

// ─── Get semua bookmark user ──────────────────────────────────
const getBookmarksByUser = async (userId) => {
  const result = await pool.query(
    `SELECT b.id, b.user_id, b.job_id, b.created_at,
            j.title, j.description, j.location, j.salary_min, j.salary_max, j.job_type,
            j.company_id, j.category_id, j.created_at AS job_created_at, j.updated_at AS job_updated_at,
            c.name AS company_name, c.logo_url AS company_logo, c.website AS company_website,
            cat.name AS category_name
     FROM bookmarks b
     LEFT JOIN jobs j ON b.job_id = j.id
     LEFT JOIN companies c ON j.company_id = c.id
     LEFT JOIN categories cat ON j.category_id = cat.id
     WHERE b.user_id = $1
     ORDER BY b.created_at DESC`,
    [userId]
  );
  return result.rows;
};

module.exports = { createBookmark, getBookmarkById, deleteBookmark, getBookmarksByUser };
