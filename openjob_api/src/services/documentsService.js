// ============================================================
// FILE: src/services/documentsService.js
// FUNGSI: Upload dan kelola dokumen (CV, portofolio, dll)
// ============================================================

const { v4: uuidv4 } = require('uuid');
const fs = require('fs').promises;
const path = require('path');
const pool = require('../db/pool');

// ─── Get semua dokumen ────────────────────────────────────────
const getAllDocuments = async () => {
  const result = await pool.query(
    `SELECT d.id, d.title, d.file_url, d.file_name, d.created_at, u.name AS owner_name
     FROM documents d
     LEFT JOIN users u ON d.user_id = u.id
     ORDER BY d.created_at DESC`
  );
  return result.rows;
};

// ─── Get dokumen by ID ────────────────────────────────────────
const getDocumentById = async (id) => {
  const result = await pool.query(
    `SELECT d.*, u.name AS owner_name
     FROM documents d
     LEFT JOIN users u ON d.user_id = u.id
     WHERE d.id = $1`,
    [id]
  );

  if (result.rowCount === 0) {
    const err = new Error('Dokumen tidak ditemukan');
    err.statusCode = 404;
    throw err;
  }

  return result.rows[0];
};

// ─── Upload/simpan dokumen baru ───────────────────────────────
const createDocument = async (userId, { id = `doc-${uuidv4()}`, title, file_url, file_name, form_data = null }) => {
  const result = await pool.query(
    `INSERT INTO documents (id, user_id, title, file_url, file_name, form_data)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING *`,
    [id, userId, title, file_url, file_name, form_data ? JSON.stringify(form_data) : null]
  );

  return result.rows[0];
};

// ─── Hapus dokumen ────────────────────────────────────────────
const deleteDocument = async (id, userId) => {
  // 1. Dapatkan file_name dokumen sebelum dihapus untuk cleanup file lokal
  const docCheck = await pool.query(
    'SELECT file_name FROM documents WHERE id = $1 AND user_id = $2',
    [id, userId]
  );

  if (docCheck.rowCount === 0) {
    const err = new Error('Dokumen tidak ditemukan atau Anda tidak berhak menghapusnya');
    err.statusCode = 403;
    throw err;
  }

  const fileName = docCheck.rows[0].file_name;

  // 2. Hapus dari database
  await pool.query(
    'DELETE FROM documents WHERE id = $1 AND user_id = $2',
    [id, userId]
  );

  // 3. Hapus file fisik di folder local uploads/documents/
  if (fileName) {
    const filePath = path.join(__dirname, '..', '..', 'uploads', 'documents', fileName);
    try {
      await fs.unlink(filePath);
      console.log(`🗑️ Berhasil menghapus file dari storage: ${filePath}`);
    } catch (err) {
      console.warn(`⚠️ Gagal menghapus file dari storage: ${filePath}. Error: ${err.message}`);
    }
  }
};

module.exports = {
  getAllDocuments,
  getDocumentById,
  createDocument,
  deleteDocument,
};
