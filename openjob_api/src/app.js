// ============================================================
// FILE: src/app.js
// FUNGSI: Setup Express dan daftarkan semua route + middleware
// ============================================================

require('dotenv').config();
const express = require('express');
const fs = require('fs');
const path = require('path');
const app = express();

// ─── Buat folder uploads/documents/ secara otomatis ─────────
const uploadDir = path.join(__dirname, '..', 'uploads', 'documents');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
  console.log(`📁 Folder uploads/documents/ dibuat otomatis di: ${uploadDir}`);
}

// ─── Middleware Global ────────────────────────────────────────
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ─── Routes ──────────────────────────────────────────────────
app.use('/users', require('./routes/users'));
app.use('/profile', require('./routes/profile'));
app.use('/authentications', require('./routes/authentications'));
app.use('/companies', require('./routes/companies'));
app.use('/categories', require('./routes/categories'));

const jobsRouter = require('./routes/jobs');
const bookmarkRouter = require('./routes/bookmarks');
app.use('/jobs', jobsRouter);
// Postman test menggunakan /jobs/:jobId/bookmark (singular, tanpa 's')
app.use('/jobs/:jobId/bookmark', bookmarkRouter);

app.use('/applications', require('./routes/applications'));
app.use('/documents', require('./routes/documents'));

// ─── GET /bookmarks → semua bookmark milik user yang login ────
const { authenticate } = require('./middleware/auth');
const { getBookmarksByUser } = require('./services/bookmarksService');
const cacheService = require('./services/cacheService');

app.get('/bookmarks', authenticate, async (req, res, next) => {
  try {
    const cacheKey = `bookmarks:user:${req.user.id}`;
    const cachedData = await cacheService.get(cacheKey);
    if (cachedData) {
      res.setHeader('X-Data-Source', 'cache');
      return res.json({ status: 'success', data: { bookmarks: cachedData } });
    }

    const bookmarks = await getBookmarksByUser(req.user.id);
    await cacheService.set(cacheKey, bookmarks);
    
    res.setHeader('X-Data-Source', 'database');
    res.json({ status: 'success', data: { bookmarks } });
  } catch (err) {
    next(err);
  }
});

// ─── 404 handler ─────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({
    status: 'failed',
    message: `Route ${req.method} ${req.url} tidak ditemukan`,
  });
});

// ─── Error Handler (HARUS di paling bawah) ───────────────────
app.use(require('./middleware/errorHandler'));

module.exports = app;
