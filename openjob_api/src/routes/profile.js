// ============================================================
// FILE: src/routes/profile.js
// ENDPOINT (semua PROTECTED):
//   GET /profile                  → Profil saya
//   GET /profile/applications     → Lamaran saya
//   GET /profile/bookmarks        → Bookmark saya
// ============================================================

const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const { getUserById } = require('../services/usersService');
const { getApplicationsByUser } = require('../services/applicationsService');
const { getBookmarksByUser } = require('../services/bookmarksService');

// GET /profile → profil saya
router.get('/', authenticate, async (req, res, next) => {
  try {
    const user = await getUserById(req.user.id);
    res.json({
      status: 'success',
      data: {
        ...user,
        user: { ...user },
      },
    });
  } catch (err) {
    next(err);
  }
});

// GET /profile/applications → lamaran saya
router.get('/applications', authenticate, async (req, res, next) => {
  try {
    const applications = await getApplicationsByUser(req.user.id);
    res.json({ status: 'success', data: { applications } });
  } catch (err) {
    next(err);
  }
});

// GET /profile/bookmarks → bookmark saya
router.get('/bookmarks', authenticate, async (req, res, next) => {
  try {
    const bookmarks = await getBookmarksByUser(req.user.id);
    res.json({ status: 'success', data: { bookmarks } });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
