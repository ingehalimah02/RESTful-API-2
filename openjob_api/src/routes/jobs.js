const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const {
  getAllJobs,
  getJobById,
  getJobsByCompany,
  getJobsByCategory,
  createJob,
  updateJob,
  deleteJob,
} = require('../services/jobsService');
const { jobCreateSchema, jobUpdateSchema, validate } = require('../validators');

// Statis sebelum dinamis
router.get('/company/:companyId', async (req, res, next) => {
  try {
    const jobs = await getJobsByCompany(req.params.companyId);
    res.json({ status: 'success', data: { jobs } });
  } catch (err) { next(err); }
});

router.get('/category/:categoryId', async (req, res, next) => {
  try {
    const jobs = await getJobsByCategory(req.params.categoryId);
    res.json({ status: 'success', data: { jobs } });
  } catch (err) { next(err); }
});

// GET /jobs?title=xxx&company-name=xxx
router.get('/', async (req, res, next) => {
  try {
    const title = req.query['title'];
    const companyName = req.query['company-name'];
    const jobs = await getAllJobs({ title, company: companyName });
    res.json({ status: 'success', data: { jobs } });
  } catch (err) { next(err); }
});

// GET /jobs/:id — flat spread agar test bisa akses data.id langsung
router.get('/:id', async (req, res, next) => {
  try {
    const job = await getJobById(req.params.id);
    res.json({ status: 'success', data: { ...job } });
  } catch (err) { next(err); }
});

// POST /jobs — pakai jobCreateSchema (company_id & category_id required)
router.post('/', authenticate, async (req, res, next) => {
  try {
    const data = validate(jobCreateSchema, req.body);
    const job = await createJob(data);
    res.status(201).json({
      status: 'success',
      message: 'Job berhasil dibuat',
      data: { id: job.id },
    });
  } catch (err) { next(err); }
});

// PUT /jobs/:id — pakai jobUpdateSchema (semua optional, partial update)
router.put('/:id', authenticate, async (req, res, next) => {
  try {
    const data = validate(jobUpdateSchema, req.body);
    const job = await updateJob(req.params.id, data);
    res.json({
      status: 'success',
      message: 'Job berhasil diperbarui',
      data: { job },
    });
  } catch (err) { next(err); }
});

router.delete('/:id', authenticate, async (req, res, next) => {
  try {
    await deleteJob(req.params.id);
    res.json({ status: 'success', message: 'Job berhasil dihapus' });
  } catch (err) { next(err); }
});

module.exports = router;
