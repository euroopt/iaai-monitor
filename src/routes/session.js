'use strict';

const express    = require('express');
const router     = express.Router();
const browserSvc = require('../services/browser');

// GET /api/cookies/status — состояние файла и сессии (быстро, без браузера)
router.get('/status', (req, res) => {
  const { fileExists, cookieCount } = browserSvc.cookiesFileInfo();
  res.json({
    fileExists,
    cookieCount,
    isLoggedIn:      browserSvc.isLoggedIn,
    sessionCheckedAt: browserSvc.sessionCheckedAt,
  });
});

// POST /api/cookies/check — сбросить и перепроверить сессию
router.post('/check', async (req, res) => {
  try {
    const ok = await browserSvc.resetAndCheck();
    res.json({ ok, isLoggedIn: browserSvc.isLoggedIn, sessionCheckedAt: browserSvc.sessionCheckedAt });
  } catch (e) {
    res.json({ ok: false, error: e.message });
  }
});

module.exports = router;
