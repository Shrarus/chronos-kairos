package io.github.shrarus.kairos;

import java.net.URI;
import java.time.DateTimeException;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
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

    private static final Set<String> ANSICHTEN = Set.of("schlachtfeld", "heute", "neu", "ki", "auslastung");
    /** What a notification, a widget or the tile may open besides a view. “oeffne” and “fokus” name a step. */
    private static final Set<String> TATEN = Set.of("sprich", "tagesstart", "feierabend", "oeffne", "fokus");
    private static final Pattern ANSICHT = Pattern.compile("[a-z][a-z0-9-]{0,39}");
    private static final Pattern SCHRITT = Pattern.compile("[A-Za-z0-9_-]{1,80}");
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
        return zielAus(ansicht, link, Set.of());
    }

    /** mehr: the views for which the page has created shortcuts of its own */
    static String zielAus(String ansicht, String link, Set<String> mehr) {
        if (ansicht != null && (ANSICHTEN.contains(ansicht) || istAnsicht(ansicht) && mehr.contains(ansicht))) return ansicht;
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

    static boolean istAnsicht(String a) { return a != null && ANSICHT.matcher(a).matches(); }

    static boolean istSchritt(String id) { return id != null && SCHRITT.matcher(id).matches(); }

    /** The tat if it is one of ours and names a step where it needs one, otherwise empty */
    static String tatAus(String tat, String id) {
        if (tat == null || !TATEN.contains(tat)) return "";
        return (tat.equals("oeffne") || tat.equals("fokus")) && !istSchritt(id) ? "" : tat;
    }

    /* ==================== Text from other apps ==================== */
    private static final int LANG = 2000;
    /** Control characters and invisible ones that can turn the direction of a text around. Tabs and line breaks are handled before. */
    private static final Pattern UNSICHTBAR = Pattern.compile("[\\p{Cc}\\p{Cf}\\p{Co}\\p{Cs}&&[^\\n\u200c\u200d]]");

    /**
     * What another app shares becomes plain text: no control characters, at most 2000 characters, several lines stay several lines.
     * The subject comes in front if the text does not contain it already. For a link that is its title.
     */
    static String hinein(CharSequence betreff, CharSequence text) {
        String b = rein(betreff).replace('\n', ' '), t = rein(text);
        return kuerze(t.isEmpty() || b.isEmpty() || t.contains(b) ? (t.isEmpty() ? b : t) : b + (t.indexOf('\n') < 0 ? " " : "\n") + t, LANG);
    }

    private static String rein(CharSequence s) {
        if (s == null) return "";
        // Whoever sends megabytes should not hold up the app while it cleans them
        String t = s.length() > 10 * LANG ? s.subSequence(0, 10 * LANG).toString() : s.toString();
        t = t.replace("\r\n", "\n").replace('\r', '\n').replace('\u2028', '\n').replace('\u2029', '\n').replace('\t', ' ').replace('\u00a0', ' ');
        t = halbeWeg(t);
        return UNSICHTBAR.matcher(t).replaceAll("").replaceAll(" *\n *", "\n").replaceAll("\n{3,}", "\n\n").replaceAll(" {2,}", " ").trim();
    }

    /** Half an emoji at the place where the text was cut */
    private static String halbeWeg(String t) {
        return !t.isEmpty() && Character.isHighSurrogate(t.charAt(t.length() - 1)) ? t.substring(0, t.length() - 1) : t;
    }

    static String kuerze(String t, int lang) {
        return t.length() <= lang ? t : halbeWeg(t.substring(0, lang - 1)).trim() + "\u2026";
    }

    /**
     * Pieces for reading aloud: line by line, long lines at the end of a sentence, a very long sentence between two words.
     * A voice takes 4000 characters at most, and between short pieces it can be stopped at once.
     */
    static List<String> stuecke(String text, int lang) {
        List<String> l = new ArrayList<>();
        for (String zeile : rein(text).split("\n")) {
            StringBuilder b = new StringBuilder();
            for (String satz : zeile.trim().split("(?<=[.!?:;]) ")) {
                while (satz.length() > lang) {
                    int wo = satz.lastIndexOf(' ', lang);
                    if (b.length() > 0) l.add(b.toString());
                    b.setLength(0);
                    String kopf = halbeWeg(satz.substring(0, wo > 0 ? wo : lang));
                    l.add(kopf);
                    satz = satz.substring(kopf.length()).trim();
                }
                if (b.length() > 0 && b.length() + satz.length() + 1 > lang) {
                    l.add(b.toString());
                    b.setLength(0);
                }
                if (b.length() > 0 && !satz.isEmpty()) b.append(' ');
                b.append(satz);
            }
            if (b.length() > 0) l.add(b.toString());
        }
        return l;
    }

    /* ==================== Time ==================== */
    /** 2027-03-10T08:00 in the time zone the phone is in right now, or -1. This way a reminder at eight stays at eight on a journey. */
    static long ms(String wann, ZoneId zone) {
        try {
            return wann == null || wann.length() != 16 ? -1 : LocalDateTime.parse(wann).atZone(zone).toInstant().toEpochMilli();
        } catch (DateTimeException e) {
            return -1;
        }
    }

    static boolean istTag(String t) {
        try {
            return t != null && t.length() == 10 && LocalDate.parse(t) != null;
        } catch (DateTimeException e) {
            return false;
        }
    }

    /** The step in the name of a reminder: plan|ID|day|time or termin|ID|day. Empty for all others. */
    static String schrittAus(String marke) {
        String[] t = marke == null ? new String[0] : marke.split("\\|");
        return t.length > 2 && (t[0].equals("plan") || t[0].equals("termin")) && istSchritt(t[1]) ? t[1] : "";
    }

    /** After what was done with a step outside: is there still something to remind of today? Moved to tomorrow counts only on the day on which that happened. */
    static boolean nochOffen(String art, String tag, String heute) { return art.isEmpty() || art.equals("offen") || art.equals("morgen") && !heute.equals(tag); }

    /** Two days as the page writes them: does the second one follow the first? */
    static boolean amTagDanach(String tag, String danach) { return istTag(tag) && istTag(danach) && LocalDate.parse(tag).plusDays(1).equals(LocalDate.parse(danach)); }

    /** Shortly after the next midnight */
    static long mitternacht(long jetzt, ZoneId zone) {
        return java.time.Instant.ofEpochMilli(jetzt).atZone(zone).toLocalDate().plusDays(1).atStartOfDay(zone).toInstant().toEpochMilli() + 5000;
    }

    /** Monday of the week in which the day lies */
    static LocalDate montag(LocalDate tag) { return tag.minusDays(tag.getDayOfWeek().getValue() - 1); }

    /** frueher: a reminder may come this much earlier, so that an inexact alarm is not late. -1 not yet, 0 now, 1 no longer worth it */
    static int lage(long zeit, long bis, long frueher, long jetzt) {
        return jetzt < zeit - frueher ? -1 : jetzt <= bis ? 0 : 1;
    }

    /* ==================== Pomodoro ==================== */
    /** End of the last round: start, work, break, number of rounds */
    static long pomoEnde(long ab, long arbeit, long pause, int runden) { return ab + (runden - 1) * (arbeit + pause) + arbeit; }

    /** When the breaks begin, without the end */
    static List<Long> pausen(long ab, long arbeit, long pause, int runden) {
        List<Long> l = new ArrayList<>();
        for (int i = 0; i < runden - 1; i++) l.add(ab + i * (arbeit + pause) + arbeit);
        return l;
    }

    /* ==================== Words ==================== */
    /** “3 steps for today: Read chapter, Write summary, Send letter and 1 more” */
    static String zeile(int n, String eins, String viele, List<String> namen) {
        StringBuilder b = new StringBuilder().append(n).append(' ').append(n == 1 ? eins : viele);
        for (int i = 0; i < Math.min(3, namen.size()); i++) b.append(i == 0 ? ": " : ", ").append(namen.get(i));
        if (!namen.isEmpty() && n > 3) b.append(" and ").append(n - 3).append(" more");
        return b.toString();
    }

    /** 0:45, 12:05 hours and minutes */
    static String dauer(long minuten) { return minuten / 60 + ":" + (minuten % 60 < 10 ? "0" : "") + minuten % 60; }

    /** Hours without a needless decimal place: 4, 5.5, 0.3 */
    static String stunden(double h) {
        long z = Math.round(Math.max(0, h) * 10);
        return z % 10 == 0 ? String.valueOf(z / 10) : z / 10 + "." + z % 10;
    }

    /* ==================== Widgets ==================== */
    /** Height of a row in dp. It grows with the text size of the phone, but a finger always hits it. */
    static int zeilenHoehe(float schrift) { return Math.max(44, Math.round(12 + 32 * schrift)); }

    /** How many rows fit under the head. The line “4 more” needs room too as soon as there are more. */
    static int zeilen(int hoehe, int kopf, int alle, float schrift) {
        int zeile = zeilenHoehe(schrift), n = Math.max(0, (hoehe - kopf) / zeile);
        if (alle <= n) return alle;
        return Math.max(0, (hoehe - kopf - Math.round(22 * schrift)) / zeile);
    }

    /** Height of the heading of the next day and of one of its rows. They are only read, not ticked, so they may be lower. */
    static int dannKopf(float schrift) { return Math.round(18 + 16 * schrift); }

    static int dannZeile(float schrift) { return Math.round(8 + 19 * schrift); }

    /** How many steps of the next day fit into what today leaves free. Without at least one the heading would be pointless. */
    static int dannZeilen(int rest, int alle, float schrift) { return Math.max(0, Math.min(alle, (rest - dannKopf(schrift)) / dannZeile(schrift))); }

    /** #rrggbb from the page as a color, otherwise the replacement */
    static int farbe(String s, int sonst) {
        return s != null && s.matches("#[0-9a-fA-F]{6}") ? 0xff000000 | Integer.parseInt(s.substring(1), 16) : sonst;
    }
}
