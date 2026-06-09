// ============================================================
// FILE: src/services/applicationsService.js
// FUNGSI: Lamaran pekerjaan (apply, lihat, update status, hapus)
// ============================================================

const { v4: uuidv4 } = require('uuid');
const pool = require('../db/pool');

// ─── Get semua applications ───────────────────────────────────
const getAllApplications = async () => {
  const result = await pool.query(
    `SELECT a.*, j.title AS job_title, j.job_type, j.company_id AS job_company_id,
            u.name AS applicant_name, u.email AS applicant_email,
            c.name AS company_name
     FROM applications a
     LEFT JOIN jobs j ON a.job_id = j.id
     LEFT JOIN users u ON a.user_id = u.id
     LEFT JOIN companies c ON j.company_id = c.id
     ORDER BY a.created_at DESC`
  );
  return result.rows;
};

// ─── Apply ke job ─────────────────────────────────────────────
const applyJob = async (userId, { job_id, cover_letter }) => {
  // Cek job ada
  const jobCheck = await pool.query('SELECT id FROM jobs WHERE id = $1', [job_id]);
  if (jobCheck.rowCount === 0) {
    const err = new Error('Job tidak ditemukan');
    err.statusCode = 404;
    throw err;
  }

  // Cek sudah apply sebelumnya
  const dupCheck = await pool.query(
    'SELECT id FROM applications WHERE user_id = $1 AND job_id = $2',
    [userId, job_id]
  );
  if (dupCheck.rowCount > 0) {
    const err = new Error('Anda sudah melamar job ini');
    err.statusCode = 400;
    throw err;
  }

  const id = `app-${uuidv4()}`;
  const result = await pool.query(
    `INSERT INTO applications (id, user_id, job_id, cover_letter)
     VALUES ($1, $2, $3, $4)
     RETURNING *`,
    [id, userId, job_id, cover_letter]
  );

  return result.rows[0];
};

// ─── Get detail application by ID ────────────────────────────
const getApplicationById = async (id) => {
  const result = await pool.query(
    `SELECT a.*, j.title AS job_title, j.job_type, j.company_id AS job_company_id,
            u.name AS applicant_name, u.email AS applicant_email,
            c.name AS company_name
     FROM applications a
     LEFT JOIN jobs j ON a.job_id = j.id
     LEFT JOIN users u ON a.user_id = u.id
     LEFT JOIN companies c ON j.company_id = c.id
     WHERE a.id = $1`,
    [id]
  );

  if (result.rowCount === 0) {
    const err = new Error('Lamaran tidak ditemukan');
    err.statusCode = 404;
    throw err;
  }

  return result.rows[0];
};

// ─── Update status application ────────────────────────────────
const updateApplicationStatus = async (id, status) => {
  const existing = await pool.query('SELECT id FROM applications WHERE id = $1', [id]);
  if (existing.rowCount === 0) {
    const err = new Error('Lamaran tidak ditemukan');
    err.statusCode = 404;
    throw err;
  }

  const result = await pool.query(
    `UPDATE applications SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING *`,
    [status, id]
  );

  return result.rows[0];
};

// ─── Delete application ───────────────────────────────────────
const deleteApplication = async (id) => {
  const result = await pool.query('DELETE FROM applications WHERE id = $1 RETURNING *', [id]);

  if (result.rowCount === 0) {
    const err = new Error('Lamaran tidak ditemukan');
    err.statusCode = 404;
    throw err;
  }
  return result.rows[0];
};

// ─── Get applications by user ID ─────────────────────────────
const getApplicationsByUser = async (userId) => {
  const result = await pool.query(
    `SELECT a.id, a.user_id, a.job_id, a.status, a.cover_letter, a.created_at, a.updated_at,
            j.company_id, j.category_id, j.title AS job_title, j.description AS job_description,
            j.location AS job_location, j.salary_min AS job_salary_min, j.salary_max AS job_salary_max,
            j.job_type AS job_type
     FROM applications a
     LEFT JOIN jobs j ON a.job_id = j.id
     WHERE a.user_id = $1
     ORDER BY a.created_at DESC`,
    [userId]
  );
  return result.rows;
};

// ─── Get applications by job ID ──────────────────────────────
const getApplicationsByJob = async (jobId) => {
  const result = await pool.query(
    `SELECT a.*, u.name AS applicant_name, u.email AS applicant_email
     FROM applications a
     LEFT JOIN users u ON a.user_id = u.id
     WHERE a.job_id = $1
     ORDER BY a.created_at DESC`,
    [jobId]
  );
  return result.rows;
};

module.exports = {
  getAllApplications,
  applyJob,
  getApplicationById,
  updateApplicationStatus,
  deleteApplication,
  getApplicationsByUser,
  getApplicationsByJob,
};
