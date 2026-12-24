package io.github.shrarus.kairos;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

import org.junit.Test;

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
