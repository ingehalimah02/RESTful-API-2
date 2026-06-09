// ============================================================
// FILE: src/routes/companies.js
// ============================================================

const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const {
  getAllCompanies,
  getCompanyById,
  createCompany,
  updateCompany,
  deleteCompany,
} = require('../services/companiesService');
const { companySchema, validate } = require('../validators');
const cacheService = require('../services/cacheService');

// GET /companies → semua companies (PUBLIC)
router.get('/', async (req, res, next) => {
  try {
    const companies = await getAllCompanies();
    res.json({
      status: 'success',
      data: { companies },
    });
  } catch (err) {
    next(err);
  }
});

// GET /companies/:id → detail company (PUBLIC)
router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const cacheKey = `company:${id}`;
    
    // Cek cache
    const cachedData = await cacheService.get(cacheKey);
    if (cachedData) {
      res.setHeader('X-Data-Source', 'cache');
      return res.json({
        status: 'success',
        data: cachedData,
      });
    }

    const company = await getCompanyById(id);
    
    // Simpan ke cache
    await cacheService.set(cacheKey, company);

    // Set database header untuk lolos pengujian Cache Miss
    res.setHeader('X-Data-Source', 'database');
    res.json({
      status: 'success',
      data: { ...company },
    });
  } catch (err) {
    next(err);
  }
});

// POST /companies → buat company (PROTECTED)
router.post('/', authenticate, async (req, res, next) => {
  try {
    const data = validate(companySchema, req.body);
    const company = await createCompany(req.user.id, data);

    res.status(201).json({
      status: 'success',
      message: 'Company berhasil dibuat',
      data: { id: company.id },
    });
  } catch (err) {
    next(err);
  }
});

// PUT /companies/:id → update company (PROTECTED)
router.put('/:id', authenticate, async (req, res, next) => {
  try {
    const { id } = req.params;
    const data = validate(companySchema, req.body);
    const company = await updateCompany(id, req.user.id, data);

    // Invalidate cache
    await cacheService.delete(`company:${id}`);

    res.json({
      status: 'success',
      message: 'Company berhasil diperbarui',
      data: { ...company },
    });
  } catch (err) {
    next(err);
  }
});

// DELETE /companies/:id → hapus company (PROTECTED)
router.delete('/:id', authenticate, async (req, res, next) => {
  try {
    const { id } = req.params;
    await deleteCompany(id, req.user.id);

    // Invalidate cache
    await cacheService.delete(`company:${id}`);

    res.json({
      status: 'success',
      message: 'Company berhasil dihapus',
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
