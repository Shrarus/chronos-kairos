package io.github.shrarus.kairos;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

import org.junit.Test;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Set;

public class RulesTest {
    private static final String PAKET = "Ab-_".repeat(60);

    @Test
    public void herkunftBleibt() {
        // If this address changes, every phone finds an empty storage
        assertEquals("https://appassets.androidplatform.net/index.html", Rules.SEITE);
    }

    @Test
    public void webviewFassung() {
        assertEquals(144, Rules.webviewFassung("Mozilla/5.0 (Linux; Android 16; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/144.0.7559.59 Mobile Safari/537.36"));
        assertEquals(0, Rules.webviewFassung("Mozilla/5.0"));
        assertEquals(0, Rules.webviewFassung(null));
    }

    @Test
    public void zieleAusKurzbefehlen() {
        for (String a : new String[] {"schlachtfeld", "heute", "neu", "ki"}) assertEquals(a, Rules.zielAus(a, null));
        assertEquals("", Rules.zielAus("funktionen", null));
        assertEquals("", Rules.zielAus("heute');alert(1)//", null));
        assertEquals("", Rules.zielAus(null, null));
        // The views that the page has made shortcuts for, and only those
        assertEquals("woche", Rules.zielAus("woche", null, Set.of("woche")));
        assertEquals("", Rules.zielAus("monate", null, Set.of("woche")));
        assertEquals("", Rules.zielAus("a');b", null, Set.of("a');b")));
    }

    @Test
    public void wasGeoeffnetWerdenDarf() {
        for (String a : new String[] {"sprich", "tagesstart", "feierabend"}) assertEquals(a, Rules.tatAus(a, null));
        assertEquals("oeffne", Rules.tatAus("oeffne", "s12"));
        for (String id : new String[] {null, "", "a b", "../x", "s'1", "x".repeat(81)}) assertEquals("", Rules.tatAus("oeffne", id));
        assertEquals("", Rules.tatAus("fokus", ""));
        assertEquals("", Rules.tatAus("loesche", "s12"));
        assertEquals("", Rules.tatAus(null, "s12"));
    }

    @Test
    public void textVonAussen() {
        assertEquals("Article https://example.org/a", Rules.hinein("Article", "https://example.org/a"));
        assertEquals("Article: https://example.org/a", Rules.hinein("Article", "Article: https://example.org/a"));
        assertEquals("Subject\nOne\nTwo", Rules.hinein("Subject", "One\r\nTwo"));
        assertEquals("Subject", Rules.hinein("Subject", null));
        assertEquals("", Rules.hinein(null, null));
        assertEquals("", Rules.hinein(" \t", "\u0000\u202e \n "));
        assertEquals("abc", Rules.hinein(null, "a\u202eb\u0007c\u200b"));
        assertEquals("One\n\nTwo three", Rules.hinein(null, "One \n\n\n\n Two\t\tthree"));
        // Emoji made of several signs stay whole, HTML stays text
        assertEquals("\ud83d\udc69\u200d\ud83d\udd2c <b>x</b>", Rules.hinein(null, "\ud83d\udc69\u200d\ud83d\udd2c <b>x</b>"));
        String lang = Rules.hinein(null, "word ".repeat(1_000_000));
        assertTrue(lang.length() <= 2000 && lang.endsWith("\u2026"));
    }

    @Test
    public void kuerzenTrenntKeinZeichen() {
        assertEquals("abcdef", Rules.kuerze("abcdef", 6));
        assertEquals("abcde\u2026", Rules.kuerze("abcdefg", 6));
        assertEquals("abcd\u2026", Rules.kuerze("abcd\ud83d\udd2cxx", 6));
    }

    @Test
    public void vorlesen() {
        assertEquals(List.of("One.", "Two. Three."), Rules.stuecke("One.\nTwo. Three.", 100));
        assertEquals(List.of("One two.", "Three."), Rules.stuecke("One two. Three.", 12));
        for (String s : Rules.stuecke("word ".repeat(300) + "x".repeat(900), 200)) assertTrue(s, !s.isEmpty() && s.length() <= 200);
        assertEquals(List.of("abcd", "efgh"), Rules.stuecke("abcdefgh", 4));
        assertEquals(List.of(), Rules.stuecke("\n \n", 100));
    }

    @Test
    public void zeiten() {
        ZoneId b = ZoneId.of("Europe/Berlin");
        assertEquals(0, Rules.ms("1970-01-01T00:00", ZoneId.of("UTC")));
        assertEquals(3_600_000, Rules.ms("2027-03-12T08:00", ZoneId.of("UTC")) - Rules.ms("2027-03-12T08:00", b));
        // 02:30 does not exist in the night in which the clocks go forward
        assertEquals(Rules.ms("2027-03-28T03:30", b), Rules.ms("2027-03-28T02:30", b));
        for (String s : new String[] {null, "", "2027-03-12", "2027-13-12T08:00", "2027-03-12T25:00", "2027-03-12 08:00", "2027-03-12T08:00:00"}) assertEquals(-1, Rules.ms(s, b));
        assertTrue(Rules.istTag("2028-02-29"));
        for (String s : new String[] {null, "", "2027-02-29", "2027-2-1", "today", "2027-03-12T08:00"}) assertFalse(Rules.istTag(s));
        assertEquals(LocalDate.of(2027, 9, 13), Rules.montag(LocalDate.of(2027, 9, 13)));
        assertEquals(LocalDate.of(2027, 9, 13), Rules.montag(LocalDate.of(2027, 9, 19)));
        // A day of 23 hours
        assertEquals(Rules.ms("2027-03-29T00:00", b) + 5000, Rules.mitternacht(Rules.ms("2027-03-28T01:00", b), b));
    }

    @Test
    public void wannErinnern() {
        assertEquals(-1, Rules.lage(10_000, 20_000, 2000, 7999));
        assertEquals(0, Rules.lage(10_000, 20_000, 2000, 8000));
        assertEquals(0, Rules.lage(10_000, 20_000, 2000, 20_000));
        assertEquals(1, Rules.lage(10_000, 20_000, 2000, 20_001));
    }

    @Test
    public void pomodoro() {
        assertEquals(1000 + 25 + 5 + 25 + 5 + 25, Rules.pomoEnde(1000, 25, 5, 3));
        assertEquals(List.of(1025L, 1055L), Rules.pausen(1000, 25, 5, 3));
        assertEquals(List.of(), Rules.pausen(1000, 25, 5, 1));
    }

    @Test
    public void woerter() {
        assertEquals("1 step for today: A", Rules.zeile(1, "step for today", "steps for today", List.of("A")));
        assertEquals("3 steps: A, B, C", Rules.zeile(3, "step", "steps", List.of("A", "B", "C")));
        assertEquals("5 steps: A, B, C and 2 more", Rules.zeile(5, "step", "steps", List.of("A", "B", "C", "D", "E")));
        assertEquals("5 steps overdue", Rules.zeile(5, "step overdue", "steps overdue", List.of()));
        assertEquals("0:05", Rules.dauer(5));
        assertEquals("12:30", Rules.dauer(750));
        assertEquals("4", Rules.stunden(4.02));
        assertEquals("5.5", Rules.stunden(5.5));
        assertEquals("0.3", Rules.stunden(.25));
        assertEquals("0", Rules.stunden(-1));
    }

    @Test
    public void zeilenImWidget() {
        assertEquals(3, Rules.zeilen(66 + 3 * 44, 66, 3, 1));
        // The fourth one needs room for the line “2 more”
        assertEquals(2, Rules.zeilen(66 + 3 * 44, 66, 4, 1));
        assertEquals(0, Rules.zeilen(50, 66, 4, 1));
        for (float schrift : new float[] {.85f, 1, 1.3f, 2}) for (int h = 40; h < 600; h += 7) {
            int n = Rules.zeilen(h, 66, 20, schrift);
            assertTrue(n >= 0 && (n == 0 || 66 + n * Rules.zeilenHoehe(schrift) + 22 * schrift <= h + 1));
            assertTrue(Rules.zeilenHoehe(schrift) >= 44);
        }
    }

    @Test
    public void schrittInDerErinnerung() {
        assertEquals("e-1", Rules.schrittAus("plan|e-1|2027-09-15|09:30"));
        assertEquals("e-1", Rules.schrittAus("termin|e-1|2027-09-15"));
        for (String m : new String[] {null, "", "lauf", "pomo", "frueh|2027-09-15", "plan|a b|2027-09-15|09:30", "plan||x"}) assertEquals("", Rules.schrittAus(m));
    }

    @Test
    public void nochOffen() {
        assertTrue(Rules.nochOffen("offen", "2027-09-15", "2027-09-15"));
        assertFalse(Rules.nochOffen("fertig", "2027-09-14", "2027-09-15"));
        assertFalse(Rules.nochOffen("morgen", "2027-09-15", "2027-09-15"));
        assertTrue(Rules.nochOffen("morgen", "2027-09-14", "2027-09-15")); // its deadline still has to be announced
    }

    @Test
    public void tagDanach() {
        assertTrue(Rules.amTagDanach("2027-12-31", "2028-01-01"));
        assertTrue(Rules.amTagDanach("2028-02-28", "2028-02-29"));
        for (String[] t : new String[][] {{"2027-09-15", "2027-09-15"}, {"2027-09-15", "2027-09-17"}, {"2027-09-15", "2027-09-14"}, {"", "2027-09-15"}, {null, null}, {"2027-02-29", "2027-03-01"}})
            assertFalse(Rules.amTagDanach(t[0], t[1]));
    }

    @Test
    public void naechsterTagImWidget() {
        int kopf = Rules.dannKopf(1), zeile = Rules.dannZeile(1);
        assertEquals(0, Rules.dannZeilen(kopf + zeile - 1, 5, 1)); // a heading alone says nothing
        assertEquals(1, Rules.dannZeilen(kopf + zeile, 5, 1));
        assertEquals(5, Rules.dannZeilen(900, 5, 1));
        assertEquals(0, Rules.dannZeilen(900, 0, 1));
        assertEquals(0, Rules.dannZeilen(-60, 5, 2));
        for (float schrift : new float[] {.85f, 1, 1.3f, 2}) for (int h = 0; h < 400; h += 7) {
            int n = Rules.dannZeilen(h, 20, schrift);
            assertTrue(n == 0 || Rules.dannKopf(schrift) + n * Rules.dannZeile(schrift) <= h);
        }
    }

    @Test
    public void farben() {
        assertEquals(0xff12ab9f, Rules.farbe("#12Ab9f", 1));
        for (String s : new String[] {null, "", "red", "#123", "#12345678", "#12345g", "rgb(1,2,3)"}) assertEquals(1, Rules.farbe(s, 1));
    }

    private static int zahl(List<Dots> l, int art) {
        int n = 0;
        for (Dots d : l) if (d.art == art) n++;
        return n;
    }

    @Test
    public void punkteBilder() {
        List<Dots> leer = Dots.ring(120, 0), halb = Dots.ring(120, .5), voll = Dots.ring(120, 1), viel = Dots.ring(120, 1.5), ganz = Dots.ring(120, 9);
        assertEquals(leer.size(), zahl(leer, Dots.LEER));
        assertEquals(halb.size() / 2, zahl(halb, Dots.VOLL), 3);
        assertEquals(voll.size(), zahl(voll, Dots.VOLL));
        assertEquals(voll.size() / 6, zahl(viel, Dots.ZUVIEL), 2);
        assertEquals(voll.size() / 3, zahl(ganz, Dots.ZUVIEL));
        assertEquals(0, Dots.anteil(0, 0), 0);
        assertEquals(9, Dots.anteil(2, 0), 0);
        assertEquals(.5, Dots.anteil(2, 4), 0);
        List<Dots> w = Dots.woche(200, 60, new double[] {3, 0, 6.5, .1, 0, 0, 0}, new double[] {5, 5, 5, 5, 5, 0, 0}, 2);
        assertTrue(zahl(w, Dots.ZUVIEL) > 0 && zahl(w, Dots.LEER) > 0);
        assertEquals(0, zahl(Dots.band(200, 6, 0, 4), Dots.VOLL));
        assertEquals(0, zahl(Dots.band(200, 6, 0, 0), Dots.VOLL));
        assertEquals(1, zahl(Dots.band(200, 6, 1, 300), Dots.VOLL));
        List<Dots> b = Dots.band(200, 6, 4, 4);
        assertEquals(b.size(), zahl(b, Dots.VOLL));
        // The end of a button: from the edge inwards the dots grow until they touch
        float vorher = 0;
        for (Dots d : Dots.kante(52)) {
            assertTrue(d.x > 0 && d.x < Dots.KANTE && d.y > 0 && d.y < 52 && d.r >= vorher - .001);
            vorher = d.r;
        }
        assertTrue(vorher > Dots.KANTE / 5 / 2);
        // Nothing may stick out of its picture, in any size
        for (double g = 40; g <= 170; g += 13) for (List<Dots> l : List.of(Dots.ring(g, 1.7), Dots.woche(g, g / 2, new double[] {9, 1, 2, 3, 4, 5, 6}, new double[7], 0), Dots.band(g, 6, 1, 2)))
            for (Dots d : l) assertTrue(d.x - d.r >= -.01 && d.x + d.r <= g + .01 && d.y - d.r >= -.01 && d.y + d.r <= g + .01);
    }

    @Test
    public void paketAusDemLink() {
        assertEquals("koppeln=" + PAKET, Rules.zielAus(null, "kairos://koppeln/" + PAKET));
        assertEquals("", Rules.zielAus(null, "kairos://koppeln/zukurz"));
        assertEquals("", Rules.zielAus(null, "kairos://koppeln/" + PAKET + "';x"));
        assertEquals("", Rules.zielAus(null, "kairos://koppeln/" + "a".repeat(8001)));
        assertEquals("", Rules.zielAus(null, "https://example.org/#koppeln=" + PAKET));
    }

    @Test
    public void merkbareAnsicht() {
        assertEquals("heute", Rules.merkbar(Rules.SEITE + "#heute"));
        assertEquals("", Rules.merkbar(Rules.SEITE + "#neu"));
        assertEquals("", Rules.merkbar(Rules.SEITE + "#koppeln=" + PAKET));
        assertEquals("", Rules.merkbar(Rules.SEITE));
        assertEquals("", Rules.merkbar(null));
    }

    @Test
    public void nurDieEigeneSeite() {
        assertTrue(Rules.eigeneSeite(Rules.SEITE));
        assertTrue(Rules.eigeneSeite(Rules.SEITE + "#plan"));
        assertTrue(Rules.eigeneSeite(Rules.HERKUNFT + "/"));
        assertFalse(Rules.eigeneSeite("http://appassets.androidplatform.net/index.html"));
        assertFalse(Rules.eigeneSeite("https://appassets.androidplatform.net.example.org/index.html"));
        assertFalse(Rules.eigeneSeite("https://a@appassets.androidplatform.net/index.html"));
        assertFalse(Rules.eigeneSeite("https://appassets.androidplatform.net:8443/index.html"));
        assertFalse(Rules.eigeneSeite("https://appassets.androidplatform.net/js/core.js"));
        assertFalse(Rules.eigeneSeite("data:text/html,x"));
    }

    @Test
    public void wasNachAussenDarf() {
        assertTrue(Rules.nachAussen("https://github.com/"));
        assertTrue(Rules.nachAussen("HTTPS://github.com"));
        assertTrue(Rules.nachAussen("https://calendar.google.com/calendar/render?text=a|b{c}&dates=20270101"));
        assertTrue(Rules.nachAussen("mailto:someone@example.org"));
        assertTrue(Rules.nachAussen("obsidian://open?vault=Plan"));
        for (String a : new String[] {"intent://x#Intent;end", "file:///data/data/x", "content://x/y", "javascript:alert(1)", "about:blank", "data:text/html,x",
                "tel:123", "kairos://koppeln/x", "https:", "https:///x", "https://name@example.org/",
                Rules.SEITE, Rules.HERKUNFT + "/sw.js", Rules.HERKUNFT + ":8443/", "", " ", null}) assertFalse(a, Rules.nachAussen(a));
    }

    @Test
    public void dateinamen() {
        assertEquals("chronos-kairos-backup-2027-09-15.json", Rules.dateiname("chronos-kairos-backup-2027-09-15.json"));
        assertEquals("_.._etc_passwd", Rules.dateiname("/../etc/passwd"));
        assertEquals("nomedia", Rules.dateiname(".nomedia"));
        assertEquals("Kairos", Rules.dateiname(null));
        assertEquals("Kairos", Rules.dateiname("  "));
        String lang = Rules.dateiname("x".repeat(300) + ".json");
        assertEquals(100, lang.length());
        assertTrue(lang.endsWith(".json"));
        assertEquals("json", Rules.endung("a.b.JSON"));
        assertEquals("", Rules.endung("none"));
    }
}
