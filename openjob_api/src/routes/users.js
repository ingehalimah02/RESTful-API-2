// ============================================================
// FILE: src/routes/users.js
// ENDPOINT:
//   POST /users          → Register user baru (PUBLIC)
//   GET  /users/profile  → Lihat profil sendiri (PROTECTED)
//   GET  /users/:id      → Lihat profil user lain (PUBLIC)
// ============================================================

const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const { registerUser, getUserById, updateUser } = require('../services/usersService');
const { registerSchema, userUpdateSchema, validate } = require('../validators');
const cacheService = require('../services/cacheService');

// POST /users → Register
router.post('/', async (req, res, next) => {
  try {
    const data = validate(registerSchema, req.body);
    const user = await registerUser(data);

    return res.status(201).json({
      status: 'success',
      message: 'User berhasil didaftarkan',
      data: { id: user.id, userId: user.id },
    });
  } catch (err) {
    next(err);
  }
});

// GET /users/profile → profil saya (PROTECTED)
// PENTING: harus di atas /:id agar Express tidak salah routing
router.get('/profile', authenticate, async (req, res, next) => {
  try {
    const user = await getUserById(req.user.id);
    return res.status(200).json({ status: 'success', data: { user } });
  } catch (err) {
    next(err);
  }
});

// GET /users/:id → detail user by ID (PUBLIC)
router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const cacheKey = `user:${id}`;

    const cachedData = await cacheService.get(cacheKey);
    if (cachedData) {
      res.setHeader('X-Data-Source', 'cache');
      return res.status(200).json({ status: 'success', data: { user: cachedData } });
    }

    const user = await getUserById(id);
    await cacheService.set(cacheKey, user);

    res.setHeader('X-Data-Source', 'database');
    return res.status(200).json({ status: 'success', data: { user } });
  } catch (err) {
    next(err);
  }
});

// PUT /users/:id → update data user (name, password) — PROTECTED (authenticate)
router.put('/:id', authenticate, async (req, res, next) => {
  try {
    const { id } = req.params;
    const data = validate(userUpdateSchema, req.body);
    const user = await updateUser(id, req.user.id, data);

    // Invalidate cache
    await cacheService.delete(`user:${id}`);

    res.json({
      status: 'success',
      message: 'User berhasil diperbarui',
      data: { ...user },
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
