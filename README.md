# IAAI Buy Now Monitor

Инструмент мониторинга BIN-лотов на аукционе iaai.com.

## Стек
- **Backend**: Node.js, Express, Puppeteer + Stealth
- **Frontend**: HTML / CSS / JS (без фреймворков)

## Структура проекта

```
iaai-monitor/
├── public/                  # Фронтенд (отдаётся Express как статика)
│   ├── index.html
│   ├── css/style.css
│   └── js/app.js
├── src/
│   ├── server.js            # Точка входа
│   ├── config/
│   │   └── index.js         # Все настройки из .env
│   ├── routes/
│   │   ├── status.js        # GET /api/status
│   │   ├── session.js       # GET|POST /api/cookies/*
│   │   └── lots.js          # /api/scan, /api/lots, /api/makes, /api/models
│   └── services/
│       ├── browser.js       # Puppeteer, cookies, проверка сессии
│       ├── scraper.js       # Парсер IAAI
│       ├── monitor.js       # Цикл мониторинга, хранение лотов
│       ├── models.js        # Справочник марок/моделей
│       └── logger.js        # Лог в памяти
├── scripts/
│   └── bump-version.js      # Инкремент build при npm start
├── version.json
├── .env.example
└── package.json
```

## Установка

```bash
npm install
cp .env.example .env
```

## Авторизация (обязательно перед запуском)

1. Войдите на [iaai.com](https://www.iaai.com) в обычном Chrome
2. Установите расширение [Cookie-Editor](https://chrome.google.com/webstore/detail/cookie-editor/hlkenndednhfkekhgcdicdfddnkalmdm)
3. На странице IAAI: Cookie-Editor → **Export → Export as JSON**
4. Сохраните файл как `cookies.json` в корень проекта

## Запуск

```bash
npm start        # с инкрементом версии
# или
npm run dev      # без инкремента (быстрее при разработке)
```

Открыть: [http://localhost:3001](http://localhost:3001)

## API

| Метод | URL | Описание |
|-------|-----|----------|
| GET | `/api/status` | Статус сервера, версия, uptime |
| GET | `/api/cookies/status` | Есть ли cookies.json, активна ли сессия |
| POST | `/api/cookies/check` | Перепроверить сессию |
| POST | `/api/scan` | Разовый скан (body: filters) |
| GET | `/api/lots` | Все накопленные лоты |
| POST | `/api/lots/clear` | Очистить лоты |
| POST | `/api/monitor/start` | Запустить автомониторинг |
| POST | `/api/monitor/stop` | Остановить мониторинг |
| GET | `/api/makes` | Список марок с IAAI |
| GET | `/api/models/:make` | Список моделей по марке |

## .env

```env
PORT=3001
DEBUG=false   # true = показать браузер (удобно для отладки)
```
