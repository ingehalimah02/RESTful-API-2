const express = require('express');
const router = express.Router({ mergeParams: true });
const { authenticate } = require('../middleware/auth');
const {
  createBookmark,
  deleteBookmark,
  getBookmarkById,
} = require('../services/bookmarksService');
const cacheService = require('../services/cacheService');

// GET /jobs/:jobId/bookmark/:bookmarkId — flat spread agar data.id bisa diakses
router.get('/:bookmarkId', authenticate, async (req, res, next) => {
  try {
    const bookmark = await getBookmarkById(req.params.bookmarkId);
    res.json({ status: 'success', data: { ...bookmark } });
  } catch (err) {
    next(err);
  }
});

// POST /jobs/:jobId/bookmark — flat spread agar data.id bisa diakses
router.post('/', authenticate, async (req, res, next) => {
  try {
    const bookmark = await createBookmark(req.user.id, req.params.jobId);
    
    // Invalidate user bookmarks cache
    await cacheService.delete(`bookmarks:user:${req.user.id}`);

    res.status(201).json({
      status: 'success',
      message: 'Bookmark berhasil ditambahkan',
      data: { ...bookmark }, // flat agar data.id bisa diakses
    });
  } catch (err) {
    next(err);
  }
});

// DELETE /jobs/:jobId/bookmark
router.delete('/', authenticate, async (req, res, next) => {
  try {
    await deleteBookmark(req.user.id, req.params.jobId);
    
    // Invalidate user bookmarks cache
    await cacheService.delete(`bookmarks:user:${req.user.id}`);

    res.json({ status: 'success', message: 'Bookmark berhasil dihapus' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
