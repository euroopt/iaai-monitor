'use strict';

const express = require('express');
const cors    = require('cors');
const path    = require('path');
const fs      = require('fs');

const cfg         = require('./config');
const { log }     = require('./services/logger');
const browserSvc  = require('./services/browser');

const statusRouter  = require('./routes/status');
const sessionRouter = require('./routes/session');
const lotsRouter    = require('./routes/lots');

const app = express();
app.use(cors());
app.use(express.json());

// ─── Static frontend ──────────────────────────────────────────
app.use(express.static(cfg.PUBLIC_DIR));

app.get('/', (req, res) => {
  res.sendFile(path.join(cfg.PUBLIC_DIR, 'index.html'));
});

// ─── API routes ───────────────────────────────────────────────
app.use('/api/status',  statusRouter);
app.use('/api/cookies', sessionRouter);
app.use('/api',         lotsRouter);

// ─── Start ────────────────────────────────────────────────────
app.listen(cfg.PORT, () => {
  console.log('\n🚀 IAAI Monitor запущен');
  console.log(`   Интерфейс:        http://localhost:${cfg.PORT}`);
  console.log(`   Статус сессии:    GET  /api/cookies/status`);
  console.log(`   Проверить сессию: POST /api/cookies/check`);
  console.log(`   Скан:             POST /api/scan`);
  console.log(`   Все лоты:         GET  /api/lots\n`);

  if (!fs.existsSync(cfg.COOKIES_PATH)) {
    console.warn('⚠️  cookies.json не найден! Экспортируйте cookies с iaai.com через Cookie-Editor.');
  } else {
    console.log('✅ cookies.json найден.');
  }
});

// ─── Graceful shutdown ────────────────────────────────────────
process.on('SIGINT', async () => {
  log('Завершение работы...', 'warn');
  await browserSvc.close();
  process.exit(0);
});
