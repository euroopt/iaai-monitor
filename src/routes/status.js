'use strict';

const express    = require('express');
const router     = express.Router();
const fs         = require('fs');
const { getLog } = require('../services/logger');
const browserSvc = require('../services/browser');
const monitor    = require('../services/monitor');
const cfg        = require('../config');

let versionInfo = { string: '1.1.0', build: 1, date: new Date().toISOString() };
try { versionInfo = JSON.parse(fs.readFileSync(cfg.VERSION_PATH, 'utf8')); } catch (_) {}

const startTime = Date.now();

router.get('/', (req, res) => {
  res.json({
    version:     versionInfo.string,
    build:       versionInfo.build,
    buildDate:   versionInfo.date,
    uptimeSec:   Math.floor((Date.now() - startTime) / 1000),
    isLoggedIn:  browserSvc.isLoggedIn,
    isMonitoring: monitor.isMonitoring,
    totalLots:   monitor.totalLots,
    log:         getLog(50),
  });
});

module.exports = router;
