package io.github.shrarus.kairos;

import java.net.URI;
import java.util.Locale;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** Alle Entscheidungen ohne Android darin, damit sie sich ohne Handy prüfen lassen. */
final class Regeln {
    /** Unter dieser Adresse liegt der Plan in der WebView. Wer sie ändert, nimmt allen ihren Plan. */
    static final String HERKUNFT = "https://appassets.androidplatform.net";
    static final String HOST = "appassets.androidplatform.net";
    static final String SEITE = HERKUNFT + "/index.html";

    /** Ab hier kennt die WebView alles, was das CSS der Seite braucht (color-mix) */
    static final int WEBVIEW_MIN = 111;
    /** Ab hier meldet sie der Seite die Ränder von Statusleiste und Kamera selbst */
    static final int WEBVIEW_RAENDER = 144;

    private static final Set<String> ANSICHTEN = Set.of("schlachtfeld", "heute", "neu", "ki");
    private static final Pattern PAKET = Pattern.compile("[A-Za-z0-9_-]{80,8000}");
    private static final Pattern CHROME = Pattern.compile("Chrome/(\\d{1,4})\\.");

    /** Webadresse ohne Zugangsdaten davor */
    private static final Pattern WEB = Pattern.compile("^https?://([^/?#@\\\\\\s]+)(?:[/?#]|$)", Pattern.CASE_INSENSITIVE);

    private Regeln() { }

    /** Hauptfassung aus der Browserkennung. Die Paketnummer taugt nicht: Manche Hersteller zählen dort anders. */
    static int webviewFassung(String kennung) {
        Matcher m = CHROME.matcher(kennung == null ? "" : kennung);
        return m.find() ? Integer.parseInt(m.group(1)) : 0;
    }

    /**
     * Der Teil nach dem #, mit dem die Seite öffnen soll, oder leer.
     * ansicht kommt aus einem Kurzbefehl, link aus „In der App öffnen“: kairos://koppeln/PAKET.
     * Beides kann jede andere App schicken, darum nur Bekanntes. Ein Paket allein bewirkt nichts, die Seite fragt nach dem Code.
     */
    static String zielAus(String ansicht, String link) {
        if (ansicht != null && ANSICHTEN.contains(ansicht)) return ansicht;
        String vor = "kairos://koppeln/";
        if (link != null && link.startsWith(vor) && PAKET.matcher(link.substring(vor.length())).matches())
            return "koppeln=" + link.substring(vor.length());
        return "";
    }

    /** Was von der Adresse nach einem Neustart übrig bleibt. „neu“ und Pakete nicht, sie würden noch einmal ausgelöst. */
    static String merkbar(String adresse) {
        int i = adresse == null ? -1 : adresse.indexOf('#');
        String z = i < 0 ? "" : adresse.substring(i + 1);
        return z.matches("[a-z0-9-]{1,40}") && !z.equals("neu") ? z : "";
    }

    static boolean eigeneSeite(String adresse) {
        try {
            URI u = new URI(adresse);
            return "https".equals(u.getScheme()) && HOST.equals(u.getRawAuthority())
                    && ("/".equals(u.getRawPath()) || "/index.html".equals(u.getRawPath()));
        } catch (Exception e) {
            return false;
        }
    }

    /** Fremde Adressen, die eine andere App öffnen darf. Kein intent:, file:, content: oder javascript:. */
    static boolean nachAussen(String adresse) {
        if (adresse == null) return false;
        if (adresse.regionMatches(true, 0, "mailto:", 0, 7) || adresse.regionMatches(true, 0, "obsidian://", 0, 11)) return true;
        Matcher m = WEB.matcher(adresse);
        return m.find() && !m.group(1).toLowerCase(Locale.ROOT).startsWith(HOST);
    }

    /** Dateiname ohne Ordner und Steuerzeichen */
    static String dateiname(String name) {
        String n = name == null ? "" : name.replaceAll("[\\p{Cntrl}\\\\/:*?\"<>|]", "_").trim();
        while (n.startsWith(".")) n = n.substring(1);
        if (n.length() > 100) {
            int p = n.lastIndexOf('.');
            String e = p > 0 && n.length() - p <= 12 ? n.substring(p) : "";
            n = n.substring(0, 100 - e.length()) + e;
        }
        return n.isEmpty() ? "Kairos" : n;
    }

    static String endung(String name) {
        int p = name.lastIndexOf('.');
        return p < 0 ? "" : name.substring(p + 1).toLowerCase(Locale.ROOT);
    }
}
