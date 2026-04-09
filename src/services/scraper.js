'use strict';

const { log }       = require('./logger');
const browserSvc    = require('./browser');
const cfg           = require('../config');

// ─── URL builder ──────────────────────────────────────────────

function buildSearchUrl(filters) {
  const params = new URLSearchParams();
  params.set('queryFilterValue', 'Buy Now');
  params.set('queryFilterGroup', 'AuctionType');
  // Добавляем марку/модель в keyword-поиск если указаны
  if (filters.make || filters.model) {
    params.set('qs', [filters.make, filters.model].filter(Boolean).join(' '));
  }
  return `${cfg.IAAI.BASE_URL}/Search?${params.toString()}`;
}

// ─── Safe navigation (window.location.href — избегаем ERR_ABORTED) ──

async function navigateSafe(targetUrl) {
  const page = browserSvc.getPage();
  try {
    log(`Навигация: ${targetUrl}`);
    const navDone = page.waitForNavigation({ waitUntil: 'domcontentloaded', timeout: 30000 }).catch(() => {});
    await page.evaluate(url => { window.location.href = url; }, targetUrl);
    await navDone;
    await new Promise(r => setTimeout(r, cfg.IAAI.NAV_DELAY));

    const curUrl = page.url();
    log(`Текущий URL: ${curUrl}`);

    if (curUrl.includes('/Account/Login') || curUrl.includes('/Identity/')) {
      log('Редирект на логин — сессия истекла', 'warn');
      return false;
    }
    return true;
  } catch (e) {
    log(`Навигация ошибка: ${e.message}`, 'warn');
    return false;
  }
}

// ─── Lot parser (runs inside page.evaluate) ───────────────────

function lotParserFn(filters) {
  /* eslint-disable no-undef */
  const results = [];
  const seen = new Set();

  document.querySelectorAll('.table-row-border').forEach(row => {
    try {
      const titleLink = row.querySelector('h4.heading-7 a');
      if (!titleLink) return;

      const title   = titleLink.textContent.trim();
      const href    = titleLink.href;

      const stockEl = row.querySelector('[title^="Stock #:"]');
      const stockNum = stockEl
        ? stockEl.getAttribute('title').replace('Stock #: ', '').trim()
        : (href.match(/VehicleDetail\/(\d+)/) || [])[1] || null;

      if (!stockNum || seen.has(stockNum)) return;
      seen.add(stockNum);

      // Только BIN лоты — ссылка "Buy Now $X,XXX USD"
      let price = '';
      row.querySelectorAll('a').forEach(a => {
        if (a.textContent.includes('Buy Now $')) price = a.textContent.trim();
      });
      if (!price) return;

      const odoEl   = row.querySelector('[title^="Odometer:"]');
      const odometer = odoEl ? odoEl.getAttribute('title').replace('Odometer: ', '').trim() : '';

      const damageEl = row.querySelector('[title^="Primary Damage:"]');
      const damage   = damageEl ? damageEl.getAttribute('title').replace('Primary Damage: ', '').trim() : '';

      const locLink  = row.querySelector('a[href*="/locations/"]');
      const location = locLink ? locLink.textContent.trim() : '';

      const img   = row.querySelector('img[data-src*="vis.iaai.com"]');
      const image = img ? img.getAttribute('data-src') : '';

      // Фильтрация по году
      const yearMatch = title.match(/^(\d{4})\s/);
      const year = yearMatch ? parseInt(yearMatch[1]) : 0;
      if (filters.yearMin && year && year < filters.yearMin) return;
      if (filters.yearMax && year && year > filters.yearMax) return;

      // Фильтрация по марке/модели
      const titleUp = title.toUpperCase();
      if (filters.make  && !titleUp.includes(filters.make.toUpperCase()))  return;
      if (filters.model && !titleUp.includes(filters.model.toUpperCase())) return;

      // Фильтрация по цене
      const priceNum = parseInt(price.replace(/[^0-9]/g, ''));
      if (filters.priceMin && priceNum && priceNum < filters.priceMin) return;
      if (filters.priceMax && priceNum && priceNum > filters.priceMax) return;

      results.push({
        id: stockNum,
        title,
        price:    price.replace(' USD', ''),
        image,
        damage,
        odometer,
        location,
        link:     href,
        isBuyNow: true,
        foundAt:  new Date().toISOString(),
      });
    } catch (_) {}
  });

  return results;
}

// ─── Main scrape function ─────────────────────────────────────

async function scrapeLots(filters = {}) {
  const page = browserSvc.getPage();
  try {
    const searchUrl = buildSearchUrl(filters);
    const ok = await navigateSafe(searchUrl);
    if (!ok) {
      log('Не удалось открыть страницу поиска', 'error');
      return [];
    }

    await page.waitForSelector('h4.heading-7, .table-row-border', { timeout: 20000 })
      .catch(() => log('Таблица лотов не найдена', 'warn'));

    await new Promise(r => setTimeout(r, 1000));

    const lots = await page.evaluate(lotParserFn, filters);
    log(`Найдено BIN лотов: ${lots.length}`);

    if (lots.length === 0) {
      await page.screenshot({ path: 'search-debug.png' });
      log('Скриншот сохранён: search-debug.png', 'warn');
    }

    return lots;
  } catch (e) {
    log(`Ошибка скрапинга: ${e.message}`, 'error');
    return [];
  }
}

// ─── Makes list (parsed from IAAI or fallback) ────────────────

const FALLBACK_MAKES = [
  'Acura','Alfa Romeo','Audi','BMW','Buick','Cadillac','Chevrolet','Chrysler',
  'Dodge','Ferrari','Fiat','Ford','Genesis','GMC','Honda','Hummer','Hyundai',
  'Infiniti','Jaguar','Jeep','Kia','Land Rover','Lexus','Lincoln','Maserati',
  'Mazda','Mercedes-Benz','Mini','Mitsubishi','Nissan','Oldsmobile','Pontiac',
  'Porsche','Ram','Saab','Saturn','Scion','Subaru','Suzuki','Tesla','Toyota',
  'Volkswagen','Volvo',
].sort();

async function fetchMakes() {
  const page = browserSvc.getPage();
  try {
    await page.goto(`${cfg.IAAI.BASE_URL}/Search`, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await new Promise(r => setTimeout(r, 3000));

    const data = await page.evaluate((knownMakes) => {
      const makes = new Set();
      const currentYear = new Date().getFullYear();
      const years = Array.from({ length: currentYear - 1989 }, (_, i) => 1990 + i);

      document.querySelectorAll('select, [role="listbox"]').forEach(el => {
        const label = el.closest('[class*="filter"], [class*="Filter"]')?.textContent?.toLowerCase() || '';
        if (label.includes('make') || el.id?.toLowerCase().includes('make')) {
          el.querySelectorAll('option, [role="option"]').forEach(opt => {
            const v = (opt.value || opt.textContent).trim();
            if (v && v !== 'All' && v.length > 1) makes.add(v);
          });
        }
      });

      if (makes.size < 5) {
        document.querySelectorAll('a, button, span, div').forEach(el => {
          const text = el.textContent.trim();
          if (knownMakes.includes(text)) makes.add(text);
        });
      }

      return { makes: [...makes].sort(), years };
    }, FALLBACK_MAKES);

    if (data.makes.length < 10) {
      log('Использован стандартный список марок', 'warn');
      data.makes = FALLBACK_MAKES;
    }

    log(`Марок загружено: ${data.makes.length}`);
    return data;
  } catch (e) {
    log(`Ошибка загрузки марок: ${e.message}`, 'error');
    return { makes: FALLBACK_MAKES, years: [] };
  }
}

module.exports = { scrapeLots, fetchMakes };
