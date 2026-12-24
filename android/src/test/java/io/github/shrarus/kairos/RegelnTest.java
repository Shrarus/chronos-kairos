package io.github.shrarus.kairos;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

import org.junit.Test;

public class RegelnTest {
    private static final String PAKET = "Ab-_".repeat(60);

    @Test
    public void herkunftBleibt() {
        // Ändert sich diese Adresse, finden alle Handys einen leeren Speicher vor
        assertEquals("https://appassets.androidplatform.net/index.html", Regeln.SEITE);
    }

    @Test
    public void webviewFassung() {
        assertEquals(144, Regeln.webviewFassung("Mozilla/5.0 (Linux; Android 16; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/144.0.7559.59 Mobile Safari/537.36"));
        assertEquals(0, Regeln.webviewFassung("Mozilla/5.0"));
        assertEquals(0, Regeln.webviewFassung(null));
    }

    @Test
    public void zieleAusKurzbefehlen() {
        for (String a : new String[] {"schlachtfeld", "heute", "neu", "ki"}) assertEquals(a, Regeln.zielAus(a, null));
        assertEquals("", Regeln.zielAus("funktionen", null));
        assertEquals("", Regeln.zielAus("heute');alert(1)//", null));
        assertEquals("", Regeln.zielAus(null, null));
    }

    @Test
    public void paketAusDemLink() {
        assertEquals("koppeln=" + PAKET, Regeln.zielAus(null, "kairos://koppeln/" + PAKET));
        assertEquals("", Regeln.zielAus(null, "kairos://koppeln/zukurz"));
        assertEquals("", Regeln.zielAus(null, "kairos://koppeln/" + PAKET + "';x"));
        assertEquals("", Regeln.zielAus(null, "kairos://koppeln/" + "a".repeat(8001)));
        assertEquals("", Regeln.zielAus(null, "https://example.org/#koppeln=" + PAKET));
    }

    @Test
    public void merkbareAnsicht() {
        assertEquals("heute", Regeln.merkbar(Regeln.SEITE + "#heute"));
        assertEquals("", Regeln.merkbar(Regeln.SEITE + "#neu"));
        assertEquals("", Regeln.merkbar(Regeln.SEITE + "#koppeln=" + PAKET));
        assertEquals("", Regeln.merkbar(Regeln.SEITE));
        assertEquals("", Regeln.merkbar(null));
    }

    @Test
    public void nurDieEigeneSeite() {
        assertTrue(Regeln.eigeneSeite(Regeln.SEITE));
        assertTrue(Regeln.eigeneSeite(Regeln.SEITE + "#plan"));
        assertTrue(Regeln.eigeneSeite(Regeln.HERKUNFT + "/"));
        assertFalse(Regeln.eigeneSeite("http://appassets.androidplatform.net/index.html"));
        assertFalse(Regeln.eigeneSeite("https://appassets.androidplatform.net.example.org/index.html"));
        assertFalse(Regeln.eigeneSeite("https://a@appassets.androidplatform.net/index.html"));
        assertFalse(Regeln.eigeneSeite("https://appassets.androidplatform.net:8443/index.html"));
        assertFalse(Regeln.eigeneSeite("https://appassets.androidplatform.net/js/kern.js"));
        assertFalse(Regeln.eigeneSeite("data:text/html,x"));
    }

    @Test
    public void wasNachAussenDarf() {
        assertTrue(Regeln.nachAussen("https://github.com/"));
        assertTrue(Regeln.nachAussen("HTTPS://github.com"));
        assertTrue(Regeln.nachAussen("https://calendar.google.com/calendar/render?text=a|b{c}&dates=20270101"));
        assertTrue(Regeln.nachAussen("mailto:jemand@example.org"));
        assertTrue(Regeln.nachAussen("obsidian://open?vault=Plan"));
        for (String a : new String[] {"intent://x#Intent;end", "file:///data/data/x", "content://x/y", "javascript:alert(1)", "about:blank", "data:text/html,x",
                "tel:123", "kairos://koppeln/x", "https:", "https:///x", "https://name@example.org/",
                Regeln.SEITE, Regeln.HERKUNFT + "/sw.js", Regeln.HERKUNFT + ":8443/", "", " ", null}) assertFalse(a, Regeln.nachAussen(a));
    }

    @Test
    public void dateinamen() {
        assertEquals("chronos-kairos-sicherung-2027-09-15.json", Regeln.dateiname("chronos-kairos-sicherung-2027-09-15.json"));
        assertEquals("_.._etc_passwd", Regeln.dateiname("/../etc/passwd"));
        assertEquals("nomedia", Regeln.dateiname(".nomedia"));
        assertEquals("Kairos", Regeln.dateiname(null));
        assertEquals("Kairos", Regeln.dateiname("  "));
        String lang = Regeln.dateiname("x".repeat(300) + ".json");
        assertEquals(100, lang.length());
        assertTrue(lang.endsWith(".json"));
        assertEquals("json", Regeln.endung("a.b.JSON"));
        assertEquals("", Regeln.endung("ohne"));
    }
}
