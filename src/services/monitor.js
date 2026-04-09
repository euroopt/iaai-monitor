'use strict';

const { log }      = require('./logger');
const browserSvc   = require('./browser');
const { scrapeLots } = require('./scraper');

const lastKnownLots = new Map(); // stockNum → lot
let isMonitoring    = false;
let monitorInterval = null;

async function doScan(filters = {}) {
  const ok = await browserSvc.ensureSession();
  if (!ok) return { newLots: [], error: 'Сессия не активна. Загрузите cookies.json' };

  const lots    = await scrapeLots(filters);
  const newLots = [];

  for (const lot of lots) {
    if (!lastKnownLots.has(lot.id)) {
      lot.foundAt = new Date().toISOString();
      lastKnownLots.set(lot.id, lot);
      newLots.push(lot);
    }
  }

  if (newLots.length > 0) log(`Новых BIN лотов: ${newLots.length}`, 'success');
  else log('Новых лотов нет.');

  return { newLots, totalFound: lastKnownLots.size };
}

function startMonitor(filters, intervalSec) {
  if (isMonitoring) return { ok: false, error: 'Мониторинг уже запущен' };

  isMonitoring = true;
  log(`Мониторинг запущен. Интервал: ${intervalSec}с`, 'success');

  doScan(filters).catch(e => log(e.message, 'error'));

  monitorInterval = setInterval(
    () => doScan(filters).catch(e => log(e.message, 'error')),
    intervalSec * 1000
  );

  return { ok: true, intervalSec };
}

function stopMonitor() {
  if (monitorInterval) clearInterval(monitorInterval);
  monitorInterval = null;
  isMonitoring    = false;
  log('Мониторинг остановлен.', 'warn');
  return { ok: true };
}

function clearLots() {
  lastKnownLots.clear();
  log('Список лотов очищен.');
}

function getLots() {
  return Array.from(lastKnownLots.values()).reverse();
}

module.exports = {
  doScan, startMonitor, stopMonitor, clearLots, getLots,
  get isMonitoring() { return isMonitoring; },
  get totalLots()    { return lastKnownLots.size; },
};
