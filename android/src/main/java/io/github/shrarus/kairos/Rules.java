package io.github.shrarus.kairos;

import java.net.URI;
import java.util.Locale;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** All decisions without Android in them, so that they can be tested without a phone. */
final class Rules {
    /** The plan is stored under this address in the WebView. Changing it takes everyone's plan away. */
    static final String HERKUNFT = "https://appassets.androidplatform.net";
    static final String HOST = "appassets.androidplatform.net";
    static final String SEITE = HERKUNFT + "/index.html";

    /** From here on the WebView knows everything the page's CSS needs (color-mix) */
    static final int WEBVIEW_MIN = 111;

    private static final Set<String> ANSICHTEN = Set.of("schlachtfeld", "heute", "neu", "ki");
    private static final Pattern PAKET = Pattern.compile("[A-Za-z0-9_-]{80,8000}");
    private static final Pattern CHROME = Pattern.compile("Chrome/(\\d{1,4})\\.");

    /** Web address without credentials in front */
    private static final Pattern WEB = Pattern.compile("^https?://([^/?#@\\\\\\s]+)(?:[/?#]|$)", Pattern.CASE_INSENSITIVE);

    private Rules() { }

    /** Major version from the user agent. The package number is no use: some manufacturers count differently there. */
    static int webviewFassung(String kennung) {
        Matcher m = CHROME.matcher(kennung == null ? "" : kennung);
        return m.find() ? Integer.parseInt(m.group(1)) : 0;
    }

    /**
     * The part after the # that the page should open with, or empty.
     * ansicht comes from a shortcut, link from “Open in the app”: kairos://koppeln/PACKAGE.
     * Any other app can send either, so only known values. A package alone does nothing, the page asks for the code.
     */
    static String zielAus(String ansicht, String link) {
        if (ansicht != null && ANSICHTEN.contains(ansicht)) return ansicht;
        String vor = "kairos://koppeln/";
        if (link != null && link.startsWith(vor) && PAKET.matcher(link.substring(vor.length())).matches())
            return "koppeln=" + link.substring(vor.length());
        return "";
    }

    /** What is left of the address after a restart. Not “neu” and packages, they would be triggered again. */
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

    /** Other addresses that another app may open. No intent:, file:, content: or javascript:. */
    static boolean nachAussen(String adresse) {
        if (adresse == null) return false;
        if (adresse.regionMatches(true, 0, "mailto:", 0, 7) || adresse.regionMatches(true, 0, "obsidian://", 0, 11)) return true;
        Matcher m = WEB.matcher(adresse);
        return m.find() && !m.group(1).toLowerCase(Locale.ROOT).startsWith(HOST);
    }

    /** File name without folders and control characters */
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
