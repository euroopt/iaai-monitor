'use strict';

const APP_VERSION = '1.1.0';
const BUILD_DATE  = new Date().toLocaleDateString('ru-RU');

let isRunning  = false;
let checks     = 0;
let newCount   = 0;
let lots       = {};
let intervalId = null, countdownId = null;
let countdown  = 0, intervalSec = 60;
let connOk     = false;

// ─── Helpers ──────────────────────────────────────────────────

function apiBase() {
  return (document.getElementById('apiUrl').value || 'http://localhost:3001').replace(/\/$/, '');
}

function ts() {
  return new Date().toLocaleTimeString('ru', { hour12: false });
}

function fmtPrice(p) {
  if (!p) return '—';
  const n = parseInt(String(p).replace(/[^0-9]/g, ''));
  return isNaN(n) ? String(p) : '$' + n.toLocaleString('en-US');
}

function fmtOdo(o) {
  if (!o) return '';
  const n = parseInt(String(o).replace(/[^0-9]/g, ''));
  return isNaN(n) ? String(o) : n.toLocaleString('en-US') + ' mi';
}

function timeAgo(iso) {
  if (!iso) return '';
  const d = Math.floor((Date.now() - new Date(iso)) / 1000);
  if (d < 60)   return d + 'с назад';
  if (d < 3600) return Math.floor(d / 60) + 'м назад';
  return Math.floor(d / 3600) + 'ч назад';
}

// ─── Log panel ────────────────────────────────────────────────

function log(msg, cls) {
  const p  = document.getElementById('logPanel');
  const el = document.createElement('div');
  el.className = 'log-line' + (cls ? ' ' + cls : '');
  el.textContent = '[' + ts() + '] ' + msg;
  p.insertBefore(el, p.firstChild);
  while (p.children.length > 100) p.removeChild(p.lastChild);
}

// ─── Connection & version ─────────────────────────────────────

async function checkConn() {
  try {
    const r = await fetch(apiBase() + '/api/status', { signal: AbortSignal.timeout(3000) });
    connOk = r.ok;
    if (r.ok) updateVersionBadge(await r.json());
  } catch { connOk = false; }

  document.getElementById('connDot').className  = 'conn-dot' + (connOk ? ' ok' : ' err');
  document.getElementById('connText').textContent = connOk ? 'Сервер OK' : 'Нет связи';
  if (connOk) fetchSessionStatus();
}

function updateVersionBadge(d) {
  const ver  = d.version  || APP_VERSION;
  const build = d.build != null ? '#' + d.build : '—';
  const bdate = d.buildDate
    ? new Date(d.buildDate).toLocaleString('ru-RU', { day:'2-digit', month:'2-digit', hour:'2-digit', minute:'2-digit' })
    : BUILD_DATE;

  document.getElementById('versionTag').textContent  = ver;
  document.getElementById('vtVersion').textContent   = ver;
  document.getElementById('vtBuild').textContent     = build + '  ' + bdate;
  document.getElementById('vtServer').textContent    = connOk ? '✓ online' : '✗ offline';

  if (d.uptimeSec != null) {
    const h = Math.floor(d.uptimeSec / 3600);
    const m = Math.floor((d.uptimeSec % 3600) / 60);
    const s = d.uptimeSec % 60;
    document.getElementById('vtUptime').textContent = (h ? h + 'ч ' : '') + (m ? m + 'м ' : '') + s + 'с';
  }
}

// ─── Session ──────────────────────────────────────────────────

function updateSessionUI(data) {
  const dot  = document.getElementById('sessionDot');
  const text = document.getElementById('sessionText');
  const tip  = document.getElementById('sessionInstructions');

  if (!data) {
    dot.className = 'session-dot error';
    text.textContent = 'Нет связи с сервером';
    return;
  }
  if (!data.fileExists) {
    dot.className = 'session-dot inactive';
    text.textContent = 'cookies.json не найден';
    tip.style.display = 'block';
  } else if (data.isLoggedIn) {
    dot.className = 'session-dot active';
    text.textContent = 'Сессия активна ✓';
    tip.style.display = 'none';
  } else {
    dot.className = 'session-dot inactive';
    text.textContent = data.cookieCount > 0
      ? `Сессия истекла (${data.cookieCount} cookies)`
      : 'Cookies есть, сессия не активна';
    tip.style.display = 'block';
  }
}

async function fetchSessionStatus() {
  try {
    const r = await fetch(apiBase() + '/api/cookies/status', { signal: AbortSignal.timeout(5000) });
    updateSessionUI(await r.json());
  } catch { updateSessionUI(null); }
}

async function checkSession() {
  const btn = document.getElementById('btnCheckSession');
  btn.textContent = '↻ Проверяю...';
  btn.disabled = true;
  log('Проверка сессии IAAI...', 'info');
  try {
    const r = await fetch(apiBase() + '/api/cookies/check', { method: 'POST', signal: AbortSignal.timeout(40000) });
    const d = await r.json();
    fetchSessionStatus();
    if (d.ok && d.isLoggedIn) log('Сессия активна!', 'ok');
    else log('Сессия не активна: ' + (d.error || 'проверьте cookies.json'), 'warn');
  } catch (e) {
    log('Ошибка: ' + e.message, 'err');
    updateSessionUI(null);
  } finally {
    btn.textContent = '↺ Проверить сессию';
    btn.disabled = false;
  }
}

// ─── Makes / Models / Years ───────────────────────────────────

const FALLBACK_MAKES = [
  'Acura','Alfa Romeo','Audi','BMW','Buick','Cadillac','Chevrolet','Chrysler',
  'Dodge','Ferrari','Fiat','Ford','Genesis','GMC','Honda','Hummer','Hyundai',
  'Infiniti','Jaguar','Jeep','Kia','Land Rover','Lexus','Lincoln','Mazda',
  'Mercedes-Benz','Mini','Mitsubishi','Nissan','Porsche','Ram','Subaru',
  'Tesla','Toyota','Volkswagen','Volvo',
];

function populateYears() {
  const cur    = new Date().getFullYear();
  const minSel = document.getElementById('fYearMin');
  const maxSel = document.getElementById('fYearMax');
  minSel.innerHTML = '<option value="">От</option>';
  maxSel.innerHTML = '<option value="">До</option>';
  for (let y = cur + 1; y >= 1990; y--) {
    minSel.innerHTML += `<option value="${y}">${y}</option>`;
    maxSel.innerHTML += `<option value="${y}">${y}</option>`;
  }
  minSel.value = cur - 7;
  maxSel.value = cur + 1;
}

function populateMakes(makes) {
  const sel = document.getElementById('fMake');
  const cur = sel.value;
  sel.innerHTML = '<option value="">Любая марка</option>';
  makes.forEach(m => {
    const opt = document.createElement('option');
    opt.value = m; opt.textContent = m;
    sel.appendChild(opt);
  });
  if (cur) sel.value = cur;
  document.getElementById('makesLoadingBadge').textContent = '';
}

async function loadMakes() {
  document.getElementById('makesLoadingBadge').textContent = '↻ загрузка...';
  try {
    const r = await fetch(apiBase() + '/api/makes', { signal: AbortSignal.timeout(30000) });
    const d = await r.json();
    if (d.ok && d.makes?.length) {
      populateMakes(d.makes);
      log('Марок загружено: ' + d.makes.length, 'ok');
    } else {
      populateMakes(FALLBACK_MAKES);
      log('Используется стандартный список марок', 'warn');
    }
  } catch {
    populateMakes(FALLBACK_MAKES);
    document.getElementById('makesLoadingBadge').textContent = '';
  }
}

async function onMakeChange(make) {
  const sel = document.getElementById('fModel');
  sel.innerHTML = '<option value="">Любая модель</option>';
  sel.disabled = true;
  if (!make) { sel.disabled = false; return; }

  document.getElementById('modelsLoadingBadge').textContent = '↻ загрузка...';
  try {
    const r = await fetch(apiBase() + '/api/models/' + encodeURIComponent(make), { signal: AbortSignal.timeout(10000) });
    const d = await r.json();
    if (d.ok && d.models?.length) {
      d.models
        .filter(m => isNaN(Number(String(m).replace(/[,.\s]/g, ''))))
        .forEach(m => {
          const opt = document.createElement('option');
          opt.value = String(m).trim(); opt.textContent = String(m).trim();
          sel.appendChild(opt);
        });
      log('Моделей для ' + make + ': ' + d.models.length, 'ok');
    }
  } catch (e) { log('Ошибка загрузки моделей: ' + e.message, 'err'); }

  sel.disabled = false;
  document.getElementById('modelsLoadingBadge').textContent = '';
}

// ─── Filters ──────────────────────────────────────────────────

function getFilters() {
  return {
    make:     document.getElementById('fMake').value,
    model:    document.getElementById('fModel').value,
    yearMin:  parseInt(document.getElementById('fYearMin').value)  || null,
    yearMax:  parseInt(document.getElementById('fYearMax').value)  || null,
    priceMin: parseInt(document.getElementById('fPriceMin').value) || null,
    priceMax: parseInt(document.getElementById('fPriceMax').value) || null,
  };
}

// ─── Lot rendering ────────────────────────────────────────────

function renderLot(lot, isNew) {
  const el = document.createElement('a');
  el.className = 'lot' + (isNew ? ' lot-new' : '');
  el.href = lot.link || '#';
  el.target = '_blank'; el.rel = 'noopener';

  const imgHtml = lot.image
    ? `<div class="lot-img"><img src="${lot.image}" alt="" loading="lazy" onerror="this.parentElement.innerHTML='🚗'"></div>`
    : `<div class="lot-img">🚗</div>`;

  const meta  = [fmtOdo(lot.odometer), lot.location].filter(Boolean).join(' · ');
  const title = lot.title || 'Лот';

  el.innerHTML = imgHtml + `
    <div class="lot-info">
      <div class="lot-title">${title}</div>
      <div class="lot-meta">${meta}</div>
      <div class="lot-tags">
        <span class="tag tag-bin">BUY IT NOW</span>
        ${isNew ? '<span class="tag tag-new">НОВЫЙ</span>' : ''}
        ${lot.damage ? `<span class="tag tag-dmg">${lot.damage}</span>` : ''}
      </div>
    </div>
    <div class="lot-right">
      <div class="lot-price">${fmtPrice(lot.price)}</div>
      <div class="lot-stock">#${lot.id || '—'}</div>
      <div class="lot-time">${timeAgo(lot.foundAt)}</div>
    </div>`;
  return el;
}

function prependLot(lot, isNew) {
  const body  = document.getElementById('feedBody');
  const empty = document.getElementById('feedEmpty');
  if (empty) empty.remove();
  body.insertBefore(renderLot(lot, isNew), body.firstChild);
}

function updateStats(total) {
  document.getElementById('sTotal').textContent   = total;
  document.getElementById('sNew').textContent     = newCount;
  document.getElementById('sChecks').textContent  = checks;
  document.getElementById('feedCount').textContent = total + ' лот' + (total === 1 ? '' : total < 5 ? 'а' : 'ов');
  document.getElementById('feedSub').textContent  = '';
  document.getElementById('feedLastCheck').textContent = 'Проверено: ' + ts();
}

// ─── Notifications ────────────────────────────────────────────

function sendNotif(lot) {
  if (Notification.permission !== 'granted') return;
  new Notification('IAAI Buy Now — новый лот!', {
    body: lot.title + ' · ' + fmtPrice(lot.price),
    icon: 'https://www.iaai.com/favicon.ico',
  });
}

function askNotif() {
  Notification.requestPermission().then(p => {
    if (p === 'granted') {
      document.getElementById('notifBar').style.display = 'none';
      log('Уведомления браузера включены.', 'ok');
    }
  });
}

// ─── Scan & monitor ───────────────────────────────────────────

async function doScan() {
  checks++;
  log('Скан #' + checks + '...', 'info');
  try {
    const r = await fetch(apiBase() + '/api/scan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(getFilters()),
      signal: AbortSignal.timeout(60000),
    });
    const d = await r.json();
    if (!d.ok) { log('Ошибка: ' + (d.error || '?'), 'err'); return; }

    const newLots = d.newLots || [];
    newCount += newLots.length;
    newLots.forEach(lot => {
      lots[lot.id] = lot;
      prependLot(lot, true);
      sendNotif(lot);
    });
    updateStats(d.totalFound || Object.keys(lots).length);
    if (newLots.length > 0) log('Новых BIN лотов: ' + newLots.length, 'ok');
    else log('Новых лотов нет.');
  } catch (e) {
    log('Ошибка запроса: ' + e.message, 'err');
  }
}

function startCountdown() {
  countdown = intervalSec;
  clearInterval(countdownId);
  countdownId = setInterval(() => {
    if (--countdown <= 0) countdown = intervalSec;
    document.getElementById('sNext').textContent = countdown + 'с';
  }, 1000);
}

async function toggleMonitor() {
  const btn = document.getElementById('btnToggle');
  if (!isRunning) {
    if (!connOk) { log('Сервер недоступен. Запусти npm start.', 'err'); return; }
    intervalSec = parseInt(document.getElementById('fInterval').value);
    isRunning = true;
    btn.textContent = '■ Остановить';
    btn.className = 'btn btn-red';
    if (Notification.permission === 'default') document.getElementById('notifBar').style.display = 'flex';
    try {
      await fetch(apiBase() + '/api/monitor/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ filters: getFilters(), intervalSec }),
      });
    } catch {}
    log('Мониторинг запущен. Интервал: ' + intervalSec + 'с', 'ok');
    doScan();
    intervalId = setInterval(doScan, intervalSec * 1000);
    startCountdown();
  } else {
    isRunning = false;
    clearInterval(intervalId);
    clearInterval(countdownId);
    btn.textContent = '▶ Запустить';
    btn.className = 'btn btn-green';
    document.getElementById('sNext').textContent = '—';
    try { await fetch(apiBase() + '/api/monitor/stop', { method: 'POST' }); } catch {}
    log('Мониторинг остановлен.', 'warn');
  }
}

async function clearAll() {
  lots = {}; newCount = 0; checks = 0;
  ['sTotal','sNew','sChecks'].forEach(id => document.getElementById(id).textContent = '0');
  document.getElementById('sNext').textContent = '—';
  document.getElementById('feedCount').textContent = '0 лотов';
  document.getElementById('feedSub').textContent = ' — запустите мониторинг';
  document.getElementById('feedLastCheck').textContent = '';
  document.getElementById('feedBody').innerHTML =
    '<div class="feed-empty" id="feedEmpty"><div class="feed-empty-icon">🔍</div><p>Лента пуста</p><small>Настройте фильтры и нажмите «Запустить»</small></div>';
  document.getElementById('logPanel').innerHTML = '';
  try { await fetch(apiBase() + '/api/lots/clear', { method: 'POST' }); } catch {}
  log('Результаты очищены.');
}

// ─── Init ─────────────────────────────────────────────────────

document.getElementById('versionTag').textContent = APP_VERSION;
document.getElementById('vtVersion').textContent  = APP_VERSION;
document.getElementById('vtBuild').textContent    = '...';
document.getElementById('vtServer').textContent   = '...';

populateYears();
setInterval(checkConn, 5000);
checkConn().then(() => {
  if (connOk) loadMakes();
  else {
    populateMakes(FALLBACK_MAKES);
    log('Сервер недоступен — используется стандартный список марок', 'warn');
  }
});
