require('dotenv').config();
const path = require('path');

module.exports = {
  PORT:         parseInt(process.env.PORT) || 3001,
  DEBUG:        process.env.DEBUG === 'true',
  COOKIES_PATH: path.join(__dirname, '../../cookies.json'),
  VERSION_PATH: path.join(__dirname, '../../version.json'),
  PUBLIC_DIR:   path.join(__dirname, '../../public'),

  BROWSER: {
    EXECUTABLE_PATH: process.env.CHROME_PATH || 'C:\Program Files\Google\Chrome\Application\chrome.exe',
    USER_AGENT: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
    VIEWPORT:   { width: 1280, height: 800 },
    ARGS: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-blink-features=AutomationControlled',
      '--window-size=1280,800',
    ],
  },

  IAAI: {
    BASE_URL:   'https://www.iaai.com',
    SEARCH_URL: 'https://www.iaai.com/Search?queryFilterValue=Buy%20Now&queryFilterGroup=AuctionType',
    NAV_DELAY:  2500,  // ms после навигации (React SPA)
  },
};
