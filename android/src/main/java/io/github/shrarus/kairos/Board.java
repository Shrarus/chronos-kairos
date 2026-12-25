package io.github.shrarus.kairos;

import android.content.Context;
import android.graphics.Color;

import org.json.JSONArray;
import org.json.JSONObject;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

/**
 * What widgets, tile and notifications know about the plan: the extract from the page (js/phone-system.js writes it after every change) with the ticks from out here on top.
 * It covers seven days, so the widget is right the next morning too, without anybody having opened the app.
 */
final class Board {
    static final class Zeile {
        final String id, titel, zeit;
        final int minuten, spaet;
        final boolean fertig;

        /** zeit: 09:30 or empty. spaet: days after the date it was meant for */
        Zeile(String id, String titel, String zeit, int minuten, int spaet, boolean fertig) {
            this.id = id;
            this.titel = titel;
            this.zeit = zeit;
            this.minuten = minuten;
            this.spaet = spaet;
            this.fertig = fertig;
        }
    }

    final List<Zeile> heute = new ArrayList<>();
    /** The next day that has open steps, and these steps. null: nothing in the days the extract covers */
    LocalDate dannTag;
    final List<Zeile> dann = new ArrayList<>();
    /** Hours per weekday, Monday first */
    final double[] plan = new double[7], frei = new double[7];
    int wochentag, fertig;
    /** Has the page ever written anything? Are the widgets turned off in Kairos? */
    boolean da, aus;
    int grund, text, leise, zeichen, warn;

    private Board() { }

    /** Only the colors of the look */
    static Board farbig(Context c) {
        Board b = new Board();
        b.farben(c, Notes.lies(c, Notes.TAFEL).optJSONObject("farben"));
        return b;
    }

    static Board von(Context c) {
        Board b = new Board();
        JSONObject t = Notes.lies(c, Notes.TAFEL);
        LocalDate heute = LocalDate.now();
        b.da = t.has("l");
        b.aus = t.optBoolean("aus");
        b.farben(c, t.optJSONObject("farben"));
        b.wochentag = heute.getDayOfWeek().getValue() - 1;
        if (!b.da || b.aus) return b;
        b.schritte(t, heute, Notes.stand(c));
        JSONObject last = t.optJSONObject("last");
        if (last != null && Rules.istTag(last.optString("ab"))) {
            int ab = (int) ChronoUnit.DAYS.between(LocalDate.parse(last.optString("ab")), Rules.montag(heute));
            for (int i = 0; i < 7; i++) {
                b.plan[i] = stunde(last.optJSONArray("plan"), ab + i);
                b.frei[i] = stunde(last.optJSONArray("frei"), ab + i);
            }
        }
        return b;
    }

    private static double stunde(JSONArray l, int i) {
        double h = l == null || i < 0 ? 0 : l.optDouble(i, 0);
        return Double.isFinite(h) ? Math.max(0, h) : 0;
    }

    private void schritte(JSONObject t, LocalDate heute, Map<String, JSONObject> stand) {
        JSONArray l = t.optJSONArray("l");
        List<Zeile> hinten = new ArrayList<>();
        for (int i = 0; l != null && i < l.length(); i++) {
            JSONObject x = l.optJSONObject(i);
            if (x == null || !Rules.istTag(x.optString("d")) || !Rules.istSchritt(x.optString("id"))) continue;
            LocalDate tag = LocalDate.parse(x.optString("d"));
            boolean f = x.optBoolean("f");
            String zeit = x.optString("z");
            JSONObject a = stand.get(x.optString("id"));
            LocalDate am = a == null || !Rules.istTag(a.optString("d")) ? heute : LocalDate.parse(a.optString("d"));
            if (a != null) switch (a.optString("art")) {
                case "fertig": f = true; tag = am; break;
                case "offen": f = false; break;
                default: // moved to tomorrow, there the time of day no longer holds. The page does the same.
                    tag = am.plusDays(1);
                    zeit = "";
                    f = false;
            }
            if (f && !tag.equals(heute)) continue; // what was finished on another day is no longer interesting
            boolean spaeter = tag.isAfter(heute);
            Zeile z = new Zeile(x.optString("id"), x.optString("t"), zeit, x.optInt("m"), f || spaeter ? 0 : (int) ChronoUnit.DAYS.between(tag, heute), f);
            if (spaeter) {
                if (dannTag == null || tag.isBefore(dannTag)) {
                    dannTag = tag;
                    dann.clear();
                }
                if (tag.equals(dannTag)) dann.add(z);
            } else if (f) hinten.add(z);
            else this.heute.add(z);
        }
        fertig = hinten.size();
        this.heute.addAll(hinten);
    }

    private void farben(Context c, JSONObject f) {
        JSONObject o = f == null ? new JSONObject() : f;
        grund = Rules.farbe(o.optString("grund"), Color.BLACK);
        text = Rules.farbe(o.optString("text"), c.getColor(R.color.text));
        leise = Rules.farbe(o.optString("leise"), c.getColor(R.color.leise));
        zeichen = Rules.farbe(o.optString("zeichen"), c.getColor(R.color.zeichen));
        warn = Rules.farbe(o.optString("warn"), c.getColor(R.color.warn));
    }

    /** Invented steps for the picture in the list of widgets */
    static Board beispiel(Context c) {
        Board b = new Board();
        b.da = true;
        b.farben(c, null);
        b.heute.add(new Zeile("a", c.getString(R.string.probe_1), "09:30", 45, 0, false));
        b.heute.add(new Zeile("b", c.getString(R.string.probe_2), "", 60, 0, false));
        b.heute.add(new Zeile("c", c.getString(R.string.probe_3), "", 20, 0, true));
        b.fertig = 1;
        double[] p = {3, 4.5, 6.5, 2, 3.5, 1, 0}, f = {5, 5, 5, 5, 5, 2, 0};
        System.arraycopy(p, 0, b.plan, 0, 7);
        System.arraycopy(f, 0, b.frei, 0, 7);
        b.wochentag = 1;
        return b;
    }

    /** The title of a step that a notification or a widget has named, empty if it is unknown */
    static String titel(Context c, String id) {
        JSONArray l = Notes.lies(c, Notes.TAFEL).optJSONArray("l");
        for (int i = 0; l != null && i < l.length(); i++) if (l.optJSONObject(i) != null && id.equals(l.optJSONObject(i).optString("id"))) return l.optJSONObject(i).optString("t");
        return "";
    }

    /** The step that the timer in the widget starts: the first one that is still open today */
    static Zeile naechster(Context c) {
        for (Zeile z : von(c).heute) if (!z.fertig) return z;
        return null;
    }
}
