// ============================================================
// FILE: src/routes/authentications.js
// ENDPOINT:
//   POST   /authentications → Login (PUBLIC)
//   PUT    /authentications → Refresh token (PUBLIC)
//   DELETE /authentications → Logout (PROTECTED)
// ============================================================

const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const {
  login,
  refreshToken,
  logout,
} = require('../services/authenticationsService');
const { loginSchema, refreshTokenSchema, validate } = require('../validators');

// POST /authentications → Login
router.post('/', async (req, res, next) => {
  try {
    const data = validate(loginSchema, req.body);
    const result = await login(data);

    res.status(200).json({
      status: 'success',
      message: 'Login berhasil',
      data: result,
    });
  } catch (err) {
    next(err);
  }
});

// PUT /authentications → Refresh access token
router.put('/', async (req, res, next) => {
  try {
    const { refreshToken: token } = validate(refreshTokenSchema, req.body);
    const result = await refreshToken(token);

    res.json({
      status: 'success',
      message: 'Access token berhasil diperbarui',
      data: result,
    });
  } catch (err) {
    next(err);
  }
});

// DELETE /authentications → Logout (butuh token)
router.delete('/', authenticate, async (req, res, next) => {
  try {
    const { refreshToken: token } = validate(refreshTokenSchema, req.body);
    await logout(token);

    res.json({
      status: 'success',
      message: 'Logout berhasil',
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
