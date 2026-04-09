const fs = require('fs');
const path = require('path');

const versionPath = path.join(__dirname, '../version.json');
const v = JSON.parse(fs.readFileSync(versionPath, 'utf8'));

v.build += 1;
v.date = new Date().toISOString();

fs.writeFileSync(versionPath, JSON.stringify(v, null, 2));
console.log(`Build bumped to #${v.build} (${v.string})`);
