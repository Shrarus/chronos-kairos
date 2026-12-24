/* Writes the text of a release, one line per system. It names only what is really in the folder.
     node notes.mjs <folder with the packages> <version>
     gh api repos/…/releases/NUMBER/assets | node notes.mjs - 2.1.0 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
const [ordner, fassung] = process.argv.slice(2), adresse = 'https://github.com/Shrarus/chronos-kairos';
const alle = ordner === '-' ? JSON.parse(readFileSync(0, 'utf8')) : readdirSync(ordner).map(name => ({ name, size: statSync(join(ordner, name)).size })), da = alle.filter(d => !/unsigned|unsigniert/.test(d.name));
const datei = muster => da.find(d => muster.test(d.name))?.name, name = n => `\`${n}\` (${Math.max(1, Math.round(da.find(d => d.name === n).size / 1e6))} MB)`;
const setup = datei(/-Setup-.*\.exe$/), tragbar = datei(/-portable\.exe$/), deb = datei(/\.deb$/), arch = datei(/\.(pkg\.tar\.zst|pacman)$/), bild = datei(/\.AppImage$/), apk = datei(/\.apk$/), vorab = fassung.includes('-');
const zeilen = l => l.filter(Boolean).map(z => '- ' + z).join('\n');

const englisch = [
  setup && `**Windows 10 and 11:** download and open ${name(setup)}.${tragbar ? ` Without installing, for example from a USB stick: ${name(tragbar)}.` : ''} Windows does not know the publisher and warns the first time: “More info”, then “Run anyway”.`,
  deb && `**Ubuntu 24.04:** ${name(deb)}, then in the same folder \`sudo apt install ./${deb}\``,
  arch && `**Arch and Garuda:** ${name(arch)}, then in the same folder \`sudo pacman -U ${arch}\``,
  bild && `**Other Linux:** make ${name(bild)} executable and start it`,
  apk ? `**Android 8 and later:** open ${name(apk)} on the phone and allow “Install unknown apps” for your browser` : '**Android:** the app follows after the other files. You can already install the web page from the menu in Chrome.',
  `**Without installing:** https://shrarus.github.io/chronos-kairos/`];

console.log(`${vorab ? '**Preview for trying things out.** Download a backup first.\n\n' : ''}${zeilen(englisch)}

Your plan stays when you update. \`SHA256SUMS.txt\` shows whether a file arrived unchanged. \`gh attestation verify FILE --repo Shrarus/chronos-kairos\` proves that GitHub built a Windows or Linux package from this source code. More in the [README](${adresse}/blob/main/README.md).`);
