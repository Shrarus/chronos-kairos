# Aufbau

Für alle, die den Code ändern wollen. Wie die App aussehen soll, steht in [gestaltung.md](gestaltung.md), wie die Tests laufen, in [tests/README.md](../tests/README.md).

- [Überblick](#überblick)
- [Dateien](#dateien)
- [Der Plan im Speicher](#der-plan-im-speicher)
- [Abgleich zwischen Geräten](#abgleich-zwischen-geräten)
- [Der Kern P](#der-kern-p)
- [Eine Funktion ergänzen](#eine-funktion-ergänzen)
- [Eine Linse ergänzen](#eine-linse-ergänzen)
- [Die KI](#die-ki)
- [Einen KI-Anbieter ergänzen](#einen-ki-anbieter-ergänzen)
- [Regeln für den Code](#regeln-für-den-code)
- [Werkzeuge und Veröffentlichen](#werkzeuge-und-veröffentlichen)

## Überblick

Die App ist eine statische Seite. Es gibt keinen Bauschritt, keine Pakete und keinen eigenen Server. `index.html` lädt Stile und einfache Skripte in fester Reihenfolge, jedes Skript legt höchstens einen globalen Namen an.

```
Look, Store, KI          kennen einander nicht und wissen nichts von der Seite
        P                Kern: Daten, Funktionen, Vorlagen, Anschlüsse
  Module (mod-*.js)      Ansichten und Funktionen, melden sich bei P an
  Karte, Linsen          Schlachtfeld, melden sich ebenfalls bei P an
  geraete, start         Speicher-Dialog, zweites Gerät, erster Start, Handy
```

Beim Öffnen liest `Store` den Plan vom Gerät, `P` nimmt ihn auf und zeichnet die aktuelle Ansicht. Danach gleicht `Store` mit GitHub ab, falls verbunden. Jede Änderung geht durch `P.save`: Sie landet in der Liste für „Rückgängig“, auf dem Gerät und nach kurzer Zeit bei GitHub. Danach wird neu gezeichnet.

## Dateien

| Datei | Aufgabe |
|---|---|
| `index.html` | Grundgerüst, Inhaltsregel (CSP), Liste der Stile und Skripte |
| `sw.js` | Service Worker: Die App startet ohne Netz und wechselt nur auf Wunsch zur neuen Fassung |
| `js/look.js`, `js/muster.js` | drei Looks mit ihren Farben, Regen, Punktmuster |
| `js/store.js` | Speicher auf dem Gerät und Abgleich mit GitHub |
| `js/kern.js` | `P`, der Kern |
| `js/dia.js` | Diagramme: `P.chart` |
| `js/app.js` | Kopf, Navigation, Planansichten, Editor für Einträge |
| `js/optionen.js` | Menü „Funktionen“ |
| `js/mod-*.js` | je ein Modul mit mehreren Funktionen |
| `js/ki.js`, `js/ki-plan.js`, `js/mod-ki.js`, `js/mod-auswertung.js` | die KI, siehe unten |
| `js/mathe.js` | reine Rechenfunktionen: Geometrie, Statistik, Netze, Fraktale |
| `js/auge.js`, `js/karte.js` | das Schlachtfeld |
| `js/linsen.js`, `js/linse-*.js` | gemeinsamer Rahmen und die fünf Linsen |
| `js/geraete.js`, `js/qr.js` | Dialog „Speicher“, Verbindung mit GitHub, zweites Gerät, Installation |
| `js/beispiel.js`, `js/start.js` | erfundener Beispielplan, erster Start, Bedienung am Handy |
| `css/` | `basis.css` für alles, `arkan.css` für den Look Arkanregen, der Rest gehört zur Skriptdatei gleichen Namens |

Die Reihenfolge steht an einer einzigen Stelle: in den Listen `STILE` und `SKRIPTE` in `werkzeug/richten.py`. Das Skript trägt sie in `index.html` und `sw.js` ein.

## Der Plan im Speicher

Der ganze Plan ist ein JSON-Objekt, auf dem Gerät und in `plan.json` bei GitHub:

```json
{"v":2,"cap":13,"items":{
"e-1":{"t":"Sprachprüfung bestehen","b":"studium","st":"offen","e":"2028-06-30"},
"e-2":{"t":"Probetest machen","p":"e-1","st":"offen","e":"2027-10-01","h":2}
},"x":{
"t/e-2/2027-09":{"14":45}
}}
```

`cap` sind die freien Stunden je Woche. In der Datei steht je Eintrag eine Zeile, damit der Verlauf bei GitHub lesbar bleibt.

**`items`** sind Ziele, Etappen und Schritte in höchstens drei Ebenen. Ein Eintrag ohne Kinder, der kein Ziel ist, heißt Schritt.

| Feld | Bedeutung |
|---|---|
| `p` | Kennung des Eintrags darüber, leer beim Ziel |
| `t`, `n` | Titel, Notiz |
| `b` | Bereich, nur am Ziel: `beruf studium sicht geld projekt leben` |
| `st` | `offen`, `laeuft`, `fertig`, `geparkt` |
| `s`, `e`, `e0`, `d` | Beginn, Frist, ursprüngliche Frist, erledigt am |
| `h`, `c` | geschätzte Stunden, Kosten in Euro |
| `ord`, `q`, `u` | Reihenfolge, Herkunft, zuletzt geändert |

Tage sind Text in der Form `JJJJ-MM-TT`. Leere Felder und Nullen zählen wie nicht vorhanden.

Module ergänzen eigene Felder, unter anderem `w` Gewicht, `nu` Nutzen, `dr` Dringlichkeit, `ri` Risiko, `mu` Pflicht, `dp` Vorgänger, `h1` und `h2` bester und schlechtester Fall, `fix` fester Termin, `pd` und `pt` eingeplant an Tag und Uhrzeit, `rc` Wiederholung, `vs` wie oft verschoben, `tg` Schlagworte, `lk` Link, `cl` Checkliste.

**`x`** enthält alles andere als flache Datensätze: Text, Zahl oder Wahrheitswert, keine Listen und keine verschachtelten Objekte. Der Schlüssel enthält immer einen Schrägstrich:

| Schlüssel | Inhalt |
|---|---|
| `o/…` | Einstellungen, zum Beispiel `o/fn` für die Schalter der Funktionen |
| `m/<id>`, `l/<id>/<JJJJ-MM>` | Messziel und seine Tageswerte |
| `t/<Eintrag>/<JJJJ-MM>` | erfasste Minuten je Tag |
| `h/<Tag>` | Tagesplan |
| `j/<Tag>`, `r/<w, m oder j>/…` | Tagebuch, Rückblicke |
| `s/<id>`, `b/<id>` | Szenarien, eingefrorene Planstände |
| `v/<id>`, `f/<id>`, `a/<id>` | Vorlagen, eigene Felder, gespeicherte Ansichten |
| `p/<id>` | Papierkorb |
| `re/<id>`, `cl/<Zeit>` | Regeln, Auswertungen der KI |

Unbekannte Felder und Schlüssel bleiben erhalten. Eine ältere Fassung der App löscht also nichts, was eine neuere geschrieben hat.

**Nur auf dem Gerät** (`localStorage`, bei „nicht angemeldet bleiben“ `sessionStorage`):

| Schlüssel | Inhalt |
|---|---|
| `kairos2-daten` | `{d: Plan, a: was im letzten gemeinsamen Stand mit GitHub anders war}`. Gleicht der Plan diesem Stand, steht dort `b: 1`, ohne gemeinsamen Stand `b: null`. `w`: Kennung einer Datei, deren Ankunft noch offen ist |
| `kairos2-zugang` | Zugang zu GitHub |
| `kairos2-ui`, `kairos2-look` | aufgeklappte Teile, gewählte Ansicht, Look |
| `kairos2-ki`, `kairos2-ki-nutzung`, `kairos2-ki-verlauf`, `kairos2-ki-nr` | Schlüssel und Einstellungen der KI, Verbrauch, Gespräche, kurze Nummern der Einträge |
| `kairos2-ordner` (IndexedDB) | gewählter Ordner für Obsidian |

`Store.forget()` löscht das alles bis auf den Look. Kommt ein neuer Schlüssel dazu, gehört er auch dort hinein.

## Abgleich zwischen Geräten

`Store` kennt drei Stände: den auf dem Gerät, den bei GitHub und den letzten gemeinsamen. Verglichen wird je Feld. Was nur auf einer Seite geändert wurde, gilt. Haben beide Seiten dasselbe Feld geändert, gilt das Gerät, das gerade abgleicht. Haben beide an derselben leeren Stelle einen Tagebuchtext oder eine Notiz begonnen, bleiben beide Texte. Minuten (`t/…`) werden addiert, damit zwei Geräte am selben Tag keine Zeit verlieren. Beim Schreiben nennt die App die Fassung, die sie gelesen hat. Ist GitHub inzwischen weiter, liest sie neu und versucht es noch einmal. Bleibt die Antwort aus, merkt sie sich die Kennung der gesendeten Datei und fragt beim nächsten Abgleich nach, ob sie angekommen ist. Sonst zählten dieselben Minuten doppelt.

„Rückgängig“ nimmt nur die Felder zurück, die der Schritt geändert hat, und der Editor speichert nur, was darin geändert wurde. Was inzwischen von einem anderen Gerät kam, bleibt in beiden Fällen stehen.

In ein öffentliches Repository schreibt die App nicht.

## Der Kern P

`P` ist in `js/kern.js` ausführlich kommentiert. Das Wichtigste:

**Lesen.** `P.it(id)`, `P.items()`, `P.steps()` (Schritte, die nicht geparkt sind), `P.open()` (davon die offenen), `P.kids(id)`, `P.par(x)`, `P.root(x)`, `P.area(x)`, `P.prog(x)`, `P.late(x)`, `P.rec('m/abc')`, `P.recs('m/')`. Teure Rechnungen gehören in `P.memo('schluessel', () => …)`. Das Ergebnis gilt, bis sich Daten, Schalter oder der Tag ändern.

**Schreiben.** Immer als ein Schritt für „Rückgängig“:

```js
P.patch(id, {e: '2027-10-01'}, 'Frist geändert');          // Felder eines Eintrags
P.put('o/beispiel', {tage: 7}, 'Einstellung gespeichert');  // ein Datensatz
P.save([[x.id, {...x, st: 'geparkt'}], P.neu({t: 'Nachfragen', p: ziel.id})], 'Umgeplant');
```

**Zeichnen.** `h` ist eine Vorlage, die jeden Wert maskiert. Nur ihre Ergebnisse kommen in die Seite, über `P.set`, `P.sheet`, Ansichten und Anschlüsse. In Attributen, die ganz wegfallen können, steht ein eigenes `h`: `${zu ? h` disabled` : ''}`.

**Bedienen.** Knöpfe tragen `data-act="name"`, Eingaben `data-chg` und `data-inp`, Formulare `data-sub`. Dazu gehören `P.act`, `P.chg`, `P.inp` und `P.sub`. Dialoge: `P.sheet`, `P.form`, `P.ask`, `P.pick`.

**Anschlüsse.** So ergänzen Module einander, ohne sich zu kennen:

| Aufruf | Wofür |
|---|---|
| `P.fn({…})` | Funktion mit Schalter im Menü „Funktionen“ |
| `P.view({…})` | eigene Ansicht |
| `P.field({…})` | Feld am Eintrag, samt Editor und Tabellenspalte |
| `P.aktion({…})` | Aktion an einem Eintrag, im Editor, im Kontextmenü und in der Befehlssuche |
| `P.slot(ort, fn, f)` | Teil einer fremden Ansicht, etwa `uebersicht`, `heute`, `ziel`, `dialog`, `speicher`, `linse` |
| `P.hook(name, fn, f)` | auf etwas reagieren: `draw`, `saved`, `ops`, `tag`, `pruefen`, `badge`, `zeile` |
| `P.hint({…})` | Vorschläge für den Optimierer |
| `P.provide(name, fn, f)` | bessere Antwort auf eine Frage, die andere mit `P.s.name(…)` stellen, etwa `gewicht`, `wert`, `naechste`, `blockiert`, `stundenAm` |
| `P.cmd`, `P.key`, `P.filter`, `P.column` | Befehl, Taste, Filter, Tabellenspalte |

Ein Fehler in einem Anschluss landet in der Konsole und hält den Rest nicht auf. Ist eine Funktion ausgeschaltet, ruhen alle ihre Anschlüsse, ihre Daten bleiben erhalten.

**Tage und Zahlen.** `P.today()`, `P.addD(tag, n)`, `P.diffD(a, b)`, `P.fD(tag)`, `P.fN(zahl)`, `P.pl(n, 'Schritt', 'Schritte')`. `P.spanne()` nennt den ersten und letzten Tag, den Ansichten nach Jahren zeigen, `P.YRS` die Jahre dazwischen. Nie `new Date('2027-10-01')`, das meint Mitternacht in London.

## Eine Funktion ergänzen

Dieses Modul ist vollständig. Es zeigt Schritte, die schon lange überfällig sind:

```js
'use strict';
/* Liegt lange: Schritte, deren Frist seit einer Weile vorbei ist. */
{
  const {h, fn, opt, view, act, patch} = P;

  fn({
    id: 'langher', gr: 'minmax', name: 'Liegt lange',
    text: 'Zeigt Schritte, deren Frist seit Wochen vorbei ist.',
    std: false, view: 'langher',
    opts: [{id: 'tage', name: 'Ab so vielen Tagen', type: 'num', min: 1, max: 365, std: 30}],
  });

  const liste = () => P.memo('langher', () => P.open().filter(x => x.e && P.diffD(x.e, P.today()) >= opt('langher.tage')));

  view({
    id: 'langher', fn: 'langher', gr: 'minmax', name: 'Liegt lange',
    html() {
      const l = liste();
      return h`<div class="kopf"><h2>Liegt lange</h2></div>
        ${l.length
          ? l.map(x => P.row(x, {wo: true, nach: h`<button type="button" class="b klein" data-act="lh.park" data-id="${x.id}">Parken</button>`}))
          : P.empty(`Kein Schritt liegt länger als ${P.pl(opt('langher.tage'), 'Tag', 'Tage')}.`)}`;
    },
  });

  act('lh.park', b => patch(b.dataset.id, {st: 'geparkt'}, 'Schritt geparkt'));
}
```

1. Datei `js/mod-langher.js` anlegen, wenn nötig dazu `css/mod-langher.css`.
2. In `werkzeug/richten.py` in `SKRIPTE` (und `STILE`) eintragen, nach `optionen` und vor `mathe`. Dann `python3 werkzeug/richten.py` ausführen.
3. Test schreiben: Rechnung mit einem kleinen Plan, den du von Hand nachrechnen kannst, dazu leerer Plan, fehlende Felder und ausgeschaltete Funktion.

Worauf es ankommt:

- Die Funktion ist mit einem vorhandenen Plan sofort nützlich. Fehlt etwas, sagt ein Satz, was zu tun ist.
- Größere Änderungen am Plan zeigen vorher, was passiert, und sind ein einziger Schritt für „Rückgängig“.
- Punktwerte und Prognosen erklären ihre Rechnung und heißen auch so. Schritte ohne Schätzung werden genannt, nicht still übergangen.
- Es gibt keine Noten für Tage oder Menschen.
- `html()` braucht unter 60 ms bei 200 Einträgen und unter 300 ms bei 2.000.

## Eine Linse ergänzen

Eine Linse zeigt dieselben Schritte wie die Karte, nur anders geordnet. Der Rahmen in `js/linsen.js` übernimmt Daten, Übergang, Treffer, Tafel, Tasten, Zoom und die Größe. Die Linse beantwortet eine Frage und ändert nie den Plan.

```js
'use strict';
/* Fristen: jeder offene Schritt nach Tag und Bereich. */
Linsen.dazu({
  id: 'fristen', name: 'Fristen', frage: 'Wann ist was fällig?',
  koerper: 'hexaeder', farbe: 'a', zeichen: 'M6 21V4h11l-3 4 3 4H6',
  regeln: 'Von links nach rechts läuft die Zeit, jede Zeile ist ein Bereich. Große Punkte stehen für viele offene Stunden.',

  // Kurzer Wert am Strukturpunkt auf der Karte
  wert: K => String(K.offene.filter(s => K.in(s.frist) >= 0).length),

  // Nur rechnen, keine Pixel. Läuft nach jeder Änderung an Plan, Zeitraum oder Bereich
  rechne(K) {
    const liste = K.offene.filter(s => K.in(s.frist) >= 0).sort((a, b) => a.frist.localeCompare(b.frist));
    return {liste, ohne: K.offene.filter(s => !s.frist).length};
  },

  // Lage in CSS-Pixeln. Läuft beim Öffnen und bei jeder neuen Größe
  baue(M, B, K) {
    M.punkte = M.liste.map(s => ({
      id: s.id, i: s.i, titel: s.titel, tip: `${s.titel}\n${P.fD(s.frist)}`,
      x: B.x + 40 + (B.w - 80) * P.clamp(P.diffD(K.von, s.frist) / K.span, 0, 1),
      y: B.y + 60 + (B.h - 90) * (s.i + 0.5) / 6,
      r: 5 + 2 * Math.sqrt(s.rest),
    }));
  },

  // Ein Bild. f: auf 0 bis 1 beim Öffnen, hover, wahl, reihe (gewählter Bereich oder -1), ruhig (ohne Bewegung), f (Farben)
  male(g, M, B, t, f) {
    for (const p of M.punkte) {
      g.globalAlpha = f.auf * (f.reihe < 0 || f.reihe === p.i ? 1 : 0.25);
      g.fillStyle = f.f.bereich[p.i];
      g.beginPath();
      g.arc(p.x, p.y, p.r, 0, Mathe.TAU);
      g.fill();
      if (p.id === f.wahl || p.id === f.hover) {
        g.strokeStyle = f.f.hell;
        g.stroke();
      }
    }
    g.globalAlpha = 1;
  },

  // Die Tafel daneben, nur Daten. Der Rahmen zeichnet sie
  tafel: M => ({
    satz: M.liste.length ? `${P.pl(M.liste.length, 'Schritt ist', 'Schritte sind')} in diesem Zeitraum fällig.` : 'In diesem Zeitraum ist nichts fällig.',
    werte: [['Ohne Frist', P.fN(M.ohne)]],
    gruppen: [{titel: 'Der Reihe nach', max: 12, zeilen: M.liste.map(s => ({id: s.id, titel: s.titel, info: P.fD(s.frist)}))}],
  }),
});
```

`K` enthält unter anderem `offene`, `fertige`, `geparkte` und `schritt(id)`, den Zeitraum (`von`, `bis`, `span`, `abschnitte`, `in(tag)`), für Rückblicke `rvon` und `rbis`, den gewählten Bereich `reihe` und `stunden(a, b)`. Je Schritt sind Restbedarf, erfasste Minuten, Verschiebungen und Vorgänger schon ausgerechnet. `B` ist die freie Fläche neben der Tafel. Alle weiteren Möglichkeiten stehen im Kopf von `js/linsen.js` und in den vorhandenen Linsen, darunter eigene Trefferprüfung, Ziehen, eigener Zoom und Zonen als Vielecke.

1. Datei `js/linse-fristen.js` anlegen und in `SKRIPTE` nach den anderen Linsen eintragen.
2. In `js/linsen.js` die Kennung in `REIHE` aufnehmen und in `PLATZ` einen Ort auf der Karte geben. Am Handy teilen sich alle Zeichen eine Zeile, dort ist der Abstand in `ort()` auf fünf eingerichtet.
3. Als Körper gibt es `tetraeder`, `hexaeder`, `oktaeder`, `ikosaeder` und `dodekaeder`.

Zum Ausprobieren geht es schneller: Gib der neuen Linse die Kennung einer vorhandenen, dann ersetzt sie diese.

Prüfe jede Linse bei 1440 und 390 Pixeln, in allen drei Looks, mit leerem Plan, 5 und 300 Schritten und ohne Schätzungen. `rechne` und `baue` brauchen zusammen unter 250 ms, `male` unter 14 ms. Was teuer ist, wird einmal auf eine eigene Zeichenfläche gemalt. Größere Flächen füllt `Muster.fuellung(g, bereich, farbe)` mit Punkten, je Bereich mit einem anderen Muster.

## Die KI

Drei Teile, die einander nur an einer Stelle berühren:

- `js/ki.js` (`KI`) kennt Anbieter, Schlüssel und Kosten, aber nicht den Plan. Beschreibung auf Englisch: [ki.md](ki.md).
- `js/ki-plan.js` (`KiPlan`) kennt den Plan, aber keinen Anbieter und keine Seite. Es schreibt den Plan als Text, prüft Vorschläge, rechnet ihre Wirkung aus und übernimmt sie.
- `js/mod-ki.js` und `js/mod-auswertung.js` sind die Seiten.

Der Weg einer Änderung:

1. Das Modell ruft das Werkzeug `plan_aendern` mit einer Liste von Änderungen auf. Einträge nennt es mit kurzen Nummern (`P12`), nie mit echten Kennungen.
2. `KiPlan.vorschlag` prüft jede Zeile: Gibt es den Eintrag, ist der Wert erlaubt, entsteht ein Kreis? Ungültige Zeilen werden gezeigt, lassen sich aber nicht übernehmen.
3. Die Seite zeigt jede Zeile mit vorher und nachher, dazu die Wirkung auf Stunden und Fristen.
4. Erst `KiPlan.uebernimm` schreibt, nach einem Tipp und nur die gewählten Zeilen. Es prüft noch einmal gegen den aktuellen Plan und macht daraus einen einzigen Schritt für „Rückgängig“.

Löschen gibt es nicht, die stärkste Änderung ist Parken. Texte aus dem Plan, aus Suchergebnissen und vom Modell gelten als fremde Daten: Längen sind begrenzt, unsichtbare Zeichen fallen weg, und Anweisungen darin zählen nicht. Der Weg ohne Schlüssel (`KiPlan.handText`, `KiPlan.ausText`) benutzt dieselbe Prüfung.

## Einen KI-Anbieter ergänzen

Spricht der Anbieter das Format „Chat Completions“, ist das meiste schon da. Der Weg heißt in `js/ki.js` `chat(…)` und dient OpenRouter und dem eigenen Rechner.

1. `js/ki.js`: Eintrag in `ANB` (Name, Modelle mit Preisen, Seite für Schlüssel, Hinweis), Adresse in `WIRT`, Weg in `WEG` (`ziel`, `kopf`, `bau`, `lies` und die Umformung des Verlaufs), Modellliste in `LISTE`. Hat der Schlüssel einen eigenen Anfang, gehört der in `NACHBAR`.
2. `js/mod-ki.js`: die Schritte zum Schlüssel in `WEG`.
3. `index.html`: den Rechner bei `connect-src` in die Inhaltsregel aufnehmen.
4. `werkzeug/pruefen.py`: denselben Rechner in `ERLAUBT` eintragen.
5. `tests/ki-server.js`: das Protokoll nachspielen, dann `node tests/lauf.js ki mod-ki`.
6. Die Tabelle in beiden READMEs ergänzen und mit einem echten Schlüssel von Hand ausprobieren.

Der Anbieter muss Anfragen direkt aus dem Browser erlauben (CORS). Tut er das nicht, geht es ohne eigenen Server nicht.

## Regeln für den Code

- Kein `innerHTML`, kein `eval`, keine Inline-Skripte, nichts von fremden Rechnern. `werkzeug/pruefen.py` achtet darauf.
- Werte aus Daten stehen nie roh in Klassennamen, Kennungen oder Selektoren. Zugriffe mit fremden Schlüsseln prüft `Object.hasOwn`. Links aus Daten nur über `P.link`.
- Kommentare auf Deutsch, kurz, und sie sagen warum.
- Texte duzen, sind kurz und konkret, ohne Ausrufezeichen und ohne Lob. Ein Knopf sagt, was passiert. Eine Fehlermeldung sagt, was los ist und was hilft.
- Farben, Schriften und Abstände kommen aus den Variablen in `css/basis.css` und aus `Look.f`.
- Unterstützt werden aktuelle Browser und Safari ab iOS 16.4. Neueres nur, wenn es ohne auch geht.

## Werkzeuge und Veröffentlichen

| Befehl | Was er tut |
|---|---|
| `python3 werkzeug/richten.py` | trägt Dateien, Prüfsummen und Fassung in `index.html` und `sw.js` ein. Nach jeder Änderung an `css/`, `js/`, `fonts/`, `icons/` |
| `python3 werkzeug/pruefen.py` | sucht Schlüssel, Mailadressen, private Dateien, unsicheren Code und tote Verweise |
| `python3 werkzeug/pruefen.py --verlauf` | dazu den ganzen Verlauf von Git |
| `python3 werkzeug/pruefen.py --woerter ../woerter.txt` | dazu eigene Wörter, eines je Zeile, die nirgends vorkommen dürfen. Die Liste liegt außerhalb des Projekts |
| `python3 werkzeug/einzeldatei.py ../Kairos.html` | baut die Fassung in einer Datei |
| `node werkzeug/icons.js` | zeichnet die Symbole neu |
| `python3 werkzeug/zeichen.py` | zeichnet `fonts/kairos-zeichen.woff2`, die Sinnbilder, die den anderen Schriften fehlen. Ein neues Zeichen im Text gehört dort hinein, sonst steht auf Geräten mit wenigen Schriften ein leeres Kästchen |
| `node werkzeug/bilder.js` | macht die Bilder in `docs/bilder/` neu |
| `node tests/lauf.js` | führt alle Tests aus |

Veröffentlicht wird über GitHub Pages aus dem Zweig `main`, Ordner `/(root)`. Die Datei `.nojekyll` sorgt dafür, dass GitHub die Dateien unverändert ausliefert. Alles im Repository ist damit auch über die Webadresse lesbar, Tests und Dokumente eingeschlossen. `.github/workflows/pruefen.yml` prüft jede Änderung, veröffentlicht aber nichts.
