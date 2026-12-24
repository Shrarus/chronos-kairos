/* Schreibt den Text einer Fassung, deutsch und englisch, eine Zeile je System. Genannt wird nur, was wirklich im Ordner liegt.
     node notizen.mjs <ordner mit den paketen> <fassung> */
import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
const [ordner, fassung] = process.argv.slice(2), da = readdirSync(ordner).filter(n => n !== 'SHA256SUMS.txt'), adresse = 'https://github.com/Shrarus/chronos-kairos';
const datei = muster => da.find(n => muster.test(n)), mb = n => Math.round(statSync(join(ordner, n)).size / 1e6) + ' MB', name = n => `\`${n}\` (${mb(n)})`;
const setup = datei(/-Setup-.*\.exe$/), tragbar = datei(/-portable\.exe$/), deb = datei(/\.deb$/), arch = datei(/\.(pkg\.tar\.zst|pacman)$/), bild = datei(/\.AppImage$/), apk = datei(/\.apk$/), vorab = fassung.includes('-');
const zeilen = l => l.filter(Boolean).map(z => '- ' + z).join('\n');

const deutsch = [
  setup && `**Windows 10 und 11:** ${name(setup)} herunterladen und öffnen.${tragbar ? ` Ohne Installation, etwa vom Stick: ${name(tragbar)}.` : ''} Windows kennt den Herausgeber nicht und warnt beim ersten Mal: „Weitere Informationen“, dann „Trotzdem ausführen“.`,
  deb && `**Ubuntu 24.04:** ${name(deb)}, dann im selben Ordner \`sudo apt install ./${deb}\``,
  arch && `**Arch und Garuda:** ${name(arch)}, dann im selben Ordner \`sudo pacman -U ${arch}\``,
  bild && `**Anderes Linux:** ${name(bild)} ausführbar machen und starten`,
  apk ? `**Android ab 8:** ${name(apk)} auf dem Handy öffnen und „Unbekannte Apps installieren“ für deinen Browser erlauben` : '**Android:** Für diese Fassung gibt es noch keine App. Die Webseite lässt sich in Chrome über das Menü installieren.',
  `**Ohne Installation:** https://shrarus.github.io/chronos-kairos/`];
const englisch = [
  setup && `**Windows 10 and 11:** download and open ${name(setup)}.${tragbar ? ` Without installing, for example from a USB stick: ${name(tragbar)}.` : ''} Windows does not know the publisher and warns the first time: "More info", then "Run anyway".`,
  deb && `**Ubuntu 24.04:** ${name(deb)}, then in the same folder \`sudo apt install ./${deb}\``,
  arch && `**Arch and Garuda:** ${name(arch)}, then in the same folder \`sudo pacman -U ${arch}\``,
  bild && `**Other Linux:** make ${name(bild)} executable and start it`,
  apk ? `**Android 8 and later:** open ${name(apk)} on the phone and allow "Install unknown apps" for your browser` : '**Android:** there is no app for this version yet. In Chrome you can install the web page from the menu.',
  `**Without installing:** https://shrarus.github.io/chronos-kairos/`];

console.log(`${vorab ? '**Vorabfassung zum Ausprobieren.** Lade vorher eine Sicherung herunter.\n\n' : ''}${zeilen(deutsch)}

Wer aktualisiert, behält seinen Plan. Ob eine Datei unverändert ankam, zeigen \`SHA256SUMS.txt\` und \`gh attestation verify DATEI --repo Shrarus/chronos-kairos\`. Mehr in der [Anleitung](${adresse}/blob/main/README.de.md).

---

${vorab ? '**Preview for trying things out.** Download a backup first. ' : ''}The app is in German.

${zeilen(englisch)}

Updating keeps your plan. To check that a file arrived unchanged, use \`SHA256SUMS.txt\` or \`gh attestation verify FILE --repo Shrarus/chronos-kairos\`. More in the [README](${adresse}/blob/main/README.md).`);
