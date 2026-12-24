'use strict';
/* Alle Prüfungen des Programms nacheinander: node programm/tests/lauf.js [--programm PFAD]
   Ohne PFAD läuft huelle.js mit dem Electron aus node_modules, mit PFAD gegen ein fertiges Programm. */
const { spawnSync } = require('node:child_process'), path = require('node:path');
let schlecht = 0;
for (const [datei, ...dazu] of [['claude.js'], ['huelle.js', ...process.argv.slice(2)]]) {
  const r = spawnSync(process.execPath, [path.join(__dirname, datei), ...dazu], { stdio: 'inherit' });
  if (r.status !== 0) { schlecht++; console.error(`${datei} ist gescheitert`); }
}
process.exit(schlecht ? 1 : 0);
