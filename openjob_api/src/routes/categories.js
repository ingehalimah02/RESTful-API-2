// ============================================================
// FILE: src/routes/categories.js
// ENDPOINT:
//   GET    /categories      → List semua (PUBLIC)
//   GET    /categories/:id  → Detail (PUBLIC)
//   POST   /categories      → Buat baru (PROTECTED)
//   PUT    /categories/:id  → Update (PROTECTED)
//   DELETE /categories      → Hapus semua (PROTECTED)
//   DELETE /categories/:id  → Hapus satu (PROTECTED)
// ============================================================

const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const {
  getAllCategories,
  getCategoryById,
  createCategory,
  updateCategory,
  deleteAllCategories,
  deleteCategoryById,
} = require('../services/categoriesService');
const { categorySchema, validate } = require('../validators');

// GET /categories (PUBLIC)
router.get('/', async (req, res, next) => {
  try {
    const categories = await getAllCategories();
    res.json({ status: 'success', data: { categories } });
  } catch (err) {
    next(err);
  }
});

// GET /categories/:id (PUBLIC)
router.get('/:id', async (req, res, next) => {
  try {
    const category = await getCategoryById(req.params.id);
    res.json({ status: 'success', data: { ...category } });
  } catch (err) {
    next(err);
  }
});

// POST /categories (PROTECTED)
router.post('/', authenticate, async (req, res, next) => {
  try {
    const data = validate(categorySchema, req.body);
    const category = await createCategory(data);

    res.status(201).json({
      status: 'success',
      message: 'Kategori berhasil dibuat',
      data: { id: category.id },
    });
  } catch (err) {
    next(err);
  }
});

// PUT /categories/:id (PROTECTED)
router.put('/:id', authenticate, async (req, res, next) => {
  try {
    const data = validate(categorySchema, req.body);
    const category = await updateCategory(req.params.id, data);

    res.json({
      status: 'success',
      message: 'Kategori berhasil diperbarui',
      data: { category },
    });
  } catch (err) {
    next(err);
  }
});

// DELETE /categories → hapus semua (PROTECTED)
router.delete('/', authenticate, async (req, res, next) => {
  try {
    await deleteAllCategories();
    res.json({ status: 'success', message: 'Semua kategori berhasil dihapus' });
  } catch (err) {
    next(err);
  }
});

// DELETE /categories/:id → hapus satu (PROTECTED)
router.delete('/:id', authenticate, async (req, res, next) => {
  try {
    await deleteCategoryById(req.params.id);
    res.json({ status: 'success', message: 'Kategori berhasil dihapus' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
