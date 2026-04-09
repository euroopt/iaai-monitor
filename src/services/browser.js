'use strict';

const puppeteer   = require('puppeteer-extra');
const StealthPlugin = require('puppeteer-extra-plugin-stealth');
const fs          = require('fs');
const { log }     = require('./logger');
const cfg         = require('../config');

puppeteer.use(StealthPlugin());

let browser = null;
let page    = null;
let isLoggedIn     = false;
let sessionCheckedAt = null;

// ─── Browser lifecycle ────────────────────────────────────────

async function launch() {
  if (browser) return;
  log('Запуск браузера...');
  browser = await puppeteer.launch({
    headless: cfg.DEBUG ? false : 'new',
    executablePath: cfg.BROWSER.EXECUTABLE_PATH,
    args:     cfg.BROWSER.ARGS,
    defaultViewport: cfg.BROWSER.VIEWPORT,
  });
  page = await browser.newPage();
  await page.setUserAgent(cfg.BROWSER.USER_AGENT);
  await page.setExtraHTTPHeaders({ 'Accept-Language': 'en-US,en;q=0.9' });
  log('Браузер запущен.');
}

async function close() {
  if (browser) {
    await browser.close();
    browser = null;
    page    = null;
  }
}

function getPage() { return page; }
function getBrowser() { return browser; }

// ─── Cookie management ────────────────────────────────────────

function loadCookiesFromFile() {
  try {
    if (!fs.existsSync(cfg.COOKIES_PATH)) return null;
    const cookies = JSON.parse(fs.readFileSync(cfg.COOKIES_PATH, 'utf8'));
    if (!Array.isArray(cookies) || cookies.length === 0) return null;
    return cookies;
  } catch (e) {
    log(`Ошибка чтения cookies.json: ${e.message}`, 'error');
    return null;
  }
}

async function applyCookies() {
  const cookies = loadCookiesFromFile();
  if (!cookies) {
    log('cookies.json не найден или пустой.', 'warn');
    logCookieInstructions();
    return false;
  }
  log(`Загружаем ${cookies.length} cookies...`);
  const normalized = cookies.map(c => ({ ...c, domain: c.domain || '.iaai.com' }));
  try {
    await page.setCookie(...normalized);
    log('Cookies установлены.', 'success');
    return true;
  } catch (e) {
    log(`Ошибка setCookie: ${e.message}`, 'error');
    return false;
  }
}

// ─── Session check ────────────────────────────────────────────

async function checkSession() {
  try {
    log('Проверка сессии IAAI...');
    await page.goto(cfg.IAAI.BASE_URL, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await new Promise(r => setTimeout(r, cfg.IAAI.NAV_DELAY));

    const curUrl = page.url();
    log(`URL после загрузки: ${curUrl}`);

    if (curUrl.includes('/login') || curUrl.includes('/Login') || curUrl.includes('/Identity/')) {
      log('Редирект на страницу входа — сессия не активна.', 'warn');
      logCookieInstructions();
      isLoggedIn = false;
      sessionCheckedAt = new Date().toISOString();
      return false;
    }

    const loggedIn = await page.evaluate(() => {
      const hasUserMenu = !!(
        document.querySelector('[class*="user-name"]') ||
        document.querySelector('[class*="userName"]') ||
        document.querySelector('[href*="/Account/Profile"]') ||
        document.querySelector('[href*="/account/profile"]') ||
        document.querySelector('a[href*="logout"]') ||
        document.querySelector('a[href*="Logout"]') ||
        document.querySelector('a[href*="sign-out"]')
      );
      const hasLoginButton = !!(
        document.querySelector('a[href*="/login"]') ||
        document.querySelector('a[href*="/Login"]') ||
        document.querySelector('button[class*="login"]')
      );
      return hasUserMenu || !hasLoginButton;
    });

    isLoggedIn = loggedIn;
    sessionCheckedAt = new Date().toISOString();

    if (loggedIn) {
      log('Сессия активна.', 'success');
    } else {
      log('Сессия не активна — кнопка Login присутствует.', 'warn');
      logCookieInstructions();
    }
    return loggedIn;
  } catch (e) {
    log(`Ошибка проверки сессии: ${e.message}`, 'error');
    isLoggedIn = false;
    sessionCheckedAt = new Date().toISOString();
    return false;
  }
}

async function ensureSession() {
  if (!browser) await launch();
  if (isLoggedIn) return true;

  const hasCookies = await applyCookies();
  if (!hasCookies) return false;

  return await checkSession();
}

async function resetAndCheck() {
  isLoggedIn = false;
  if (browser && page) {
    try {
      const client = await page.target().createCDPSession();
      await client.send('Network.clearBrowserCookies');
    } catch (_) {}
  }
  return ensureSession();
}

function logCookieInstructions() {
  log('─── КАК АВТОРИЗОВАТЬСЯ ───────────────────────────────', 'warn');
  log('1. Войдите на https://www.iaai.com в обычном Chrome', 'warn');
  log('2. Установите расширение Cookie-Editor', 'warn');
  log('3. На IAAI: Cookie-Editor → Export → Export as JSON', 'warn');
  log('4. Сохраните как cookies.json в папку проекта', 'warn');
  log('5. Нажмите «Проверить сессию» в интерфейсе', 'warn');
  log('─────────────────────────────────────────────────────', 'warn');
}

function cookiesFileInfo() {
  const fileExists = fs.existsSync(cfg.COOKIES_PATH);
  let cookieCount = 0;
  if (fileExists) {
    try {
      const arr = JSON.parse(fs.readFileSync(cfg.COOKIES_PATH, 'utf8'));
      cookieCount = Array.isArray(arr) ? arr.length : 0;
    } catch (_) {}
  }
  return { fileExists, cookieCount };
}

module.exports = {
  launch, close, getPage, getBrowser,
  ensureSession, resetAndCheck, cookiesFileInfo,
  get isLoggedIn()      { return isLoggedIn; },
  get sessionCheckedAt(){ return sessionCheckedAt; },
};
