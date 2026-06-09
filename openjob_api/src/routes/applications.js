const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const {
  applyJob,
  getAllApplications,
  getApplicationById,
  getApplicationsByUser,
  getApplicationsByJob,
  updateApplicationStatus,
  deleteApplication,
} = require('../services/applicationsService');
const { applicationSchema, validate } = require('../validators');
const cacheService = require('../services/cacheService');
const rabbitmqService = require('../services/rabbitmqService');

// GET /applications/user/:userId
router.get('/user/:userId', authenticate, async (req, res, next) => {
  try {
    const { userId } = req.params;
    const cacheKey = `applications:user:${userId}`;

    // Cek cache
    const cachedData = await cacheService.get(cacheKey);
    if (cachedData) {
      res.setHeader('X-Data-Source', 'cache');
      return res.json({ status: 'success', data: { applications: cachedData } });
    }

    const applications = await getApplicationsByUser(userId);
    
    // Simpan ke cache
    await cacheService.set(cacheKey, applications);

    res.setHeader('X-Data-Source', 'database');
    res.json({ status: 'success', data: { applications } });
  } catch (err) {
    next(err);
  }
});

// GET /applications/job/:jobId
router.get('/job/:jobId', authenticate, async (req, res, next) => {
  try {
    const { jobId } = req.params;
    const cacheKey = `applications:job:${jobId}`;

    // Cek cache
    const cachedData = await cacheService.get(cacheKey);
    if (cachedData) {
      res.setHeader('X-Data-Source', 'cache');
      return res.json({ status: 'success', data: { applications: cachedData } });
    }

    const applications = await getApplicationsByJob(jobId);
    
    // Simpan ke cache
    await cacheService.set(cacheKey, applications);

    res.setHeader('X-Data-Source', 'database');
    res.json({ status: 'success', data: { applications } });
  } catch (err) {
    next(err);
  }
});

// GET /applications — semua lamaran (PROTECTED)
router.get('/', authenticate, async (req, res, next) => {
  try {
    const applications = await getAllApplications();
    res.json({ status: 'success', data: { applications } });
  } catch (err) {
    next(err);
  }
});

// POST /applications — apply job
router.post('/', authenticate, async (req, res, next) => {
  try {
    const data = validate(applicationSchema, req.body);
    const application = await applyJob(req.user.id, data);

    // Invalidate list caches
    await cacheService.delete(`applications:user:${req.user.id}`);
    await cacheService.delete(`applications:job:${data.job_id}`);

    // Publish to RabbitMQ asynchronously
    rabbitmqService.publishToQueue('application_notifications', {
      application_id: application.id,
    });

    res.status(201).json({
      status: 'success',
      message: 'Berhasil melamar pekerjaan',
      data: {
        ...application,
        applicationId: application.id,
        application: { ...application },
      },
    });
  } catch (err) {
    next(err);
  }
});

// GET /applications/:id
router.get('/:id', authenticate, async (req, res, next) => {
  try {
    const { id } = req.params;
    const cacheKey = `application:${id}`;

    // Cek cache
    const cachedData = await cacheService.get(cacheKey);
    if (cachedData) {
      res.setHeader('X-Data-Source', 'cache');
      return res.json({ status: 'success', data: { application: cachedData } });
    }

    const application = await getApplicationById(id);
    
    // Simpan ke cache — simpan object application asli
    await cacheService.set(cacheKey, application);

    res.setHeader('X-Data-Source', 'database');
    res.json({ status: 'success', data: { application } });
  } catch (err) {
    next(err);
  }
});

// PUT /applications/:id — update status
router.put('/:id', authenticate, async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const application = await updateApplicationStatus(id, status);

    // Invalidate caches
    await cacheService.delete(`application:${id}`);
    await cacheService.delete(`applications:user:${application.user_id}`);
    await cacheService.delete(`applications:job:${application.job_id}`);

    res.json({
      status: 'success',
      message: 'Status lamaran berhasil diperbarui',
      data: { application },
    });
  } catch (err) {
    next(err);
  }
});

// DELETE /applications/:id
router.delete('/:id', authenticate, async (req, res, next) => {
  try {
    const { id } = req.params;
    const application = await deleteApplication(id);

    // Invalidate caches
    await cacheService.delete(`application:${id}`);
    await cacheService.delete(`applications:user:${application.user_id}`);
    await cacheService.delete(`applications:job:${application.job_id}`);

    res.json({ status: 'success', message: 'Lamaran berhasil dihapus' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
