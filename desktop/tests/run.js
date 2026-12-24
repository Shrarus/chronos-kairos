'use strict';
/* All tests of the program one after the other: node desktop/tests/run.js [--program PATH]
   Without PATH shell.js runs with the Electron from node_modules, with PATH against a finished program. */
const { spawnSync } = require('node:child_process'), path = require('node:path');
let schlecht = 0;
for (const [datei, ...dazu] of [['claude.js'], ['shell.js', ...process.argv.slice(2)]]) {
  const r = spawnSync(process.execPath, [path.join(__dirname, datei), ...dazu], { stdio: 'inherit' });
  if (r.status !== 0) { schlecht++; console.error(`${datei} failed`); }
}
process.exit(schlecht ? 1 : 0);
