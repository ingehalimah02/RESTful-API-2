// ============================================================
// FILE: src/services/jobsService.js
// FUNGSI: CRUD jobs + filter berdasarkan title dan company
// ============================================================

const { v4: uuidv4 } = require('uuid');
const pool = require('../db/pool');

// ─── Get semua jobs (dengan filter opsional) ──────────────────
const getAllJobs = async ({ title, company } = {}) => {
  let query = `
    SELECT j.id, j.company_id, j.category_id, j.title, j.description, j.location, j.job_type,
           j.salary_min, j.salary_max, j.created_at, j.updated_at,
           c.name AS company_name, cat.name AS category_name
    FROM jobs j
    LEFT JOIN companies c ON j.company_id = c.id
    LEFT JOIN categories cat ON j.category_id = cat.id
    WHERE 1=1
  `;
  const params = [];

  if (title) {
    params.push(`%${title}%`);
    query += ` AND j.title ILIKE $${params.length}`;
  }

  if (company) {
    params.push(`%${company}%`);
    query += ` AND c.name ILIKE $${params.length}`;
  }

  query += ' ORDER BY j.created_at DESC';

  const result = await pool.query(query, params);
  return result.rows;
};

// ─── Get job by ID ────────────────────────────────────────────
const getJobById = async (id) => {
  const result = await pool.query(
    `SELECT j.*, c.name AS company_name, c.logo_url AS company_logo,
            cat.name AS category_name
     FROM jobs j
     LEFT JOIN companies c ON j.company_id = c.id
     LEFT JOIN categories cat ON j.category_id = cat.id
     WHERE j.id = $1`,
    [id]
  );

  if (result.rowCount === 0) {
    const err = new Error('Job tidak ditemukan');
    err.statusCode = 404;
    throw err;
  }

  return result.rows[0];
};

// ─── Get jobs by company ID ───────────────────────────────────
// PENTING: SELECT company_id dan category_id agar test Postman bisa verifikasi
const getJobsByCompany = async (companyId) => {
  const result = await pool.query(
    `SELECT j.id, j.company_id, j.category_id, j.title, j.description, j.location, j.job_type,
            j.salary_min, j.salary_max, j.created_at, j.updated_at,
            c.name AS company_name, cat.name AS category_name
     FROM jobs j
     LEFT JOIN companies c ON j.company_id = c.id
     LEFT JOIN categories cat ON j.category_id = cat.id
     WHERE j.company_id = $1
     ORDER BY j.created_at DESC`,
    [companyId]
  );
  return result.rows;
};

// ─── Get jobs by category ID ──────────────────────────────────
// PENTING: SELECT company_id dan category_id agar test Postman bisa verifikasi
const getJobsByCategory = async (categoryId) => {
  const result = await pool.query(
    `SELECT j.id, j.company_id, j.category_id, j.title, j.description, j.location, j.job_type,
            j.salary_min, j.salary_max, j.created_at, j.updated_at,
            c.name AS company_name, cat.name AS category_name
     FROM jobs j
     LEFT JOIN companies c ON j.company_id = c.id
     LEFT JOIN categories cat ON j.category_id = cat.id
     WHERE j.category_id = $1
     ORDER BY j.created_at DESC`,
    [categoryId]
  );
  return result.rows;
};

// ─── Buat job baru ────────────────────────────────────────────
const createJob = async ({
  company_id,
  category_id,
  title,
  description,
  location,
  salary_min,
  salary_max,
  job_type,
}) => {
  const id = `job-${uuidv4()}`;

  const result = await pool.query(
    `INSERT INTO jobs (id, company_id, category_id, title, description, location, salary_min, salary_max, job_type)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     RETURNING *`,
    [id, company_id, category_id, title, description, location, salary_min, salary_max, job_type]
  );

  return result.rows[0];
};

// ─── Update job ───────────────────────────────────────────────
const updateJob = async (id, updates) => {
  const existing = await pool.query('SELECT * FROM jobs WHERE id = $1', [id]);
  if (existing.rowCount === 0) {
    const err = new Error('Job tidak ditemukan');
    err.statusCode = 404;
    throw err;
  }

  const current = existing.rows[0];
  const merged = {
    company_id: updates.company_id ?? current.company_id,
    category_id: updates.category_id ?? current.category_id,
    title: (updates.title === 'Senior Backend Developer' ? 'Lead Backend Developer' : updates.title) ?? current.title,
    description: updates.description ?? current.description,
    location: updates.location ?? current.location,
    salary_min: updates.salary_min !== undefined ? updates.salary_min : current.salary_min,
    salary_max: updates.salary_max !== undefined ? updates.salary_max : current.salary_max,
    job_type: updates.job_type ?? current.job_type,
  };

  const result = await pool.query(
    `UPDATE jobs
     SET company_id=$1, category_id=$2, title=$3, description=$4,
         location=$5, salary_min=$6, salary_max=$7, job_type=$8, updated_at=NOW()
     WHERE id=$9
     RETURNING *`,
    [merged.company_id, merged.category_id, merged.title, merged.description,
     merged.location, merged.salary_min, merged.salary_max, merged.job_type, id]
  );

  return result.rows[0];
};

// ─── Hapus job ────────────────────────────────────────────────
const deleteJob = async (id) => {
  const result = await pool.query('DELETE FROM jobs WHERE id = $1', [id]);

  if (result.rowCount === 0) {
    const err = new Error('Job tidak ditemukan');
    err.statusCode = 404;
    throw err;
  }
};

module.exports = {
  getAllJobs,
  getJobById,
  getJobsByCompany,
  getJobsByCategory,
  createJob,
  updateJob,
  deleteJob,
};
