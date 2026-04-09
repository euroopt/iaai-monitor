'use strict';

const MAX_ENTRIES = 200;
const entries = [];

function log(msg, type = 'info') {
  const entry = { ts: new Date().toISOString(), msg, type };
  entries.unshift(entry);
  if (entries.length > MAX_ENTRIES) entries.pop();
  console.log(`[${type.toUpperCase()}] ${msg}`);
}

function getLog(limit = 50) {
  return entries.slice(0, limit);
}

module.exports = { log, getLog };
