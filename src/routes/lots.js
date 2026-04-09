'use strict';

const express  = require('express');
const router   = express.Router();
const monitor  = require('../services/monitor');
const browserSvc = require('../services/browser');
const { fetchMakes } = require('../services/scraper');
const { getModels }  = require('../services/models');
const { log }        = require('../services/logger');

// POST /api/scan — одиночный скан
router.post('/scan', async (req, res) => {
  try {
    const result = await monitor.doScan(req.body || {});
    res.json({ ok: true, ...result });
  } catch (e) {
    res.json({ ok: false, error: e.message });
  }
});

// GET /api/lots — все накопленные лоты
router.get('/', (req, res) => {
  const lots = monitor.getLots();
  res.json({ lots, total: lots.length });
});

// POST /api/lots/clear
router.post('/clear', (req, res) => {
  monitor.clearLots();
  res.json({ ok: true });
});

// POST /api/monitor/start
router.post('/monitor/start', (req, res) => {
  const { filters = {}, intervalSec = 60 } = req.body || {};
  const result = monitor.startMonitor(filters, intervalSec);
  res.json(result);
});

// POST /api/monitor/stop
router.post('/monitor/stop', (req, res) => {
  res.json(monitor.stopMonitor());
});

// GET /api/makes
router.get('/makes', async (req, res) => {
  try {
    const ok = await browserSvc.ensureSession();
    if (!ok) return res.json({ ok: false, error: 'Сессия не активна. Загрузите cookies.json' });
    const data = await fetchMakes();
    res.json({ ok: true, ...data });
  } catch (e) {
    log(`Ошибка /api/makes: ${e.message}`, 'error');
    res.json({ ok: false, error: e.message });
  }
});

// GET /api/models/:make
router.get('/models/:make', (req, res) => {
  const models = getModels(req.params.make);
  res.json({ ok: true, models });
});

// GET /api/log
router.get('/log', (req, res) => {
  const { getLog } = require('../services/logger');
  res.json({ log: getLog() });
});

module.exports = router;
