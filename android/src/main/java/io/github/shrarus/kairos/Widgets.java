package io.github.shrarus.kairos;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.appwidget.AppWidgetProviderInfo;
import android.content.ComponentName;
import android.content.Context;
import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.Typeface;
import android.os.Build;
import android.os.Bundle;
import android.os.SystemClock;
import android.text.SpannableString;
import android.text.Spanned;
import android.text.style.StrikethroughSpan;
import android.util.SizeF;
import android.util.TypedValue;
import android.view.View;
import android.widget.RemoteViews;

import org.json.JSONObject;

import java.time.LocalDate;
import java.time.format.TextStyle;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/**
 * The three widgets: Today, Quick add, Workload. They draw from the extract in Notes and never start the page. Ticks work at once, the page applies them later.
 * The rows of “Today” are ordinary views and not a scrolling list: for a list Android wants an intent that others could change, and what does not fit is one tap away.
 */
public final class Widgets {
    /** One class each, because the phone tells them apart by that. The names are in the manifest and must stay, otherwise the widgets on the home screens are gone. */
    public abstract static class Basis extends AppWidgetProvider {
        @Override
        public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
            Board b = Board.von(c);
            for (int id : ids) male(c, m, id, getClass(), b);
            Signals.mitternacht(c, true);
        }

        @Override
        public void onAppWidgetOptionsChanged(Context c, AppWidgetManager m, int id, Bundle neu) { male(c, m, id, getClass(), Board.von(c)); }

        @Override
        public void onDisabled(Context c) { Signals.mitternacht(c, zahl(c) > 0); }
    }

    public static final class Heute extends Basis { }
    public static final class Neu extends Basis { }
    public static final class Last extends Basis { }

    private static final List<Class<? extends Basis>> ALLE = List.of(Heute.class, Neu.class, Last.class);
    private static final String VORSCHAU = "vorschau";

    private Widgets() { }

    static int zahl(Context c) {
        AppWidgetManager m = c.getSystemService(AppWidgetManager.class);
        int n = 0;
        if (m != null) for (Class<?> k : ALLE) n += m.getAppWidgetIds(new ComponentName(c, k)).length;
        return n;
    }

    /** Draws all that are on the home screen. Quick when there is none. */
    static synchronized void alle(Context c) {
        AppWidgetManager m = c.getSystemService(AppWidgetManager.class);
        if (m == null) return;
        Board b = null;
        for (Class<? extends Basis> k : ALLE)
            for (int id : m.getAppWidgetIds(new ComponentName(c, k))) {
                if (b == null) b = Board.von(c);
                male(c, m, id, k, b);
            }
        if (b != null) Signals.mitternacht(c, true);
    }

    /** The phone asks whether it should put the widget there. false: this home screen cannot do that */
    static boolean hefteAn(Context c, String welches) {
        Class<?> k = welches.equals("neu") ? Neu.class : welches.equals("last") ? Last.class : Heute.class;
        AppWidgetManager m = c.getSystemService(AppWidgetManager.class);
        return m != null && m.requestPinAppWidget(new ComponentName(c, k), null, null);
    }

    /** Android 15 and later show a real picture in the list of widgets. Once per version of the app is enough. */
    static void vorschau(Context c) {
        SharedPreferences p = Notes.einst(c);
        if (Build.VERSION.SDK_INT < 35 || p.getInt(VORSCHAU, 0) == BuildConfig.VERSION_CODE) return;
        AppWidgetManager m = c.getSystemService(AppWidgetManager.class);
        if (m == null) return;
        Board b = Board.beispiel(c);
        try {
            boolean gut = true;
            for (Class<? extends Basis> k : ALLE) gut &= m.setWidgetPreview(new ComponentName(c, k), AppWidgetProviderInfo.WIDGET_CATEGORY_HOME_SCREEN, bau(c, k, b, 250, k == Neu.class ? 56 : k == Last.class ? 110 : 180, true));
            if (gut) p.edit().putInt(VORSCHAU, BuildConfig.VERSION_CODE).apply(); // false: too often in a short time
        } catch (RuntimeException e) {
            // Then the simple picture from xml/ stays
        }
    }

    /* ==================== One widget in all its sizes ==================== */
    private static void male(Context c, AppWidgetManager m, int id, Class<?> k, Board b) {
        Bundle o = m.getAppWidgetOptions(id);
        RemoteViews v;
        List<SizeF> l = groessen(o);
        if (Build.VERSION.SDK_INT >= 31 && !l.isEmpty()) {
            Map<SizeF, RemoteViews> alle = new HashMap<>();
            for (SizeF s : l.subList(0, Math.min(4, l.size()))) alle.put(s, bau(c, k, b, s.getWidth(), s.getHeight(), false));
            v = new RemoteViews(alle);
        } else {
            int schmal = o.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 250), breit = o.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_WIDTH, 250);
            int flach = o.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT, 56), hoch = o.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, 56);
            // Upright a widget is narrow and high, sideways wide and flat
            v = new RemoteViews(bau(c, k, b, breit, flach, false), bau(c, k, b, schmal, hoch, false));
        }
        try {
            m.updateAppWidget(id, v);
        } catch (IllegalArgumentException e) {
            m.updateAppWidget(id, bau(c, k, b, 120, 56, false)); // too many pixels for this screen: then one small picture for all sizes
        }
    }

    @SuppressWarnings("deprecation") // the call with the type exists only from Android 13 on
    private static List<SizeF> groessen(Bundle o) {
        if (Build.VERSION.SDK_INT < 31) return List.of();
        ArrayList<SizeF> l = Build.VERSION.SDK_INT >= 33 ? o.getParcelableArrayList(AppWidgetManager.OPTION_APPWIDGET_SIZES, SizeF.class) : o.getParcelableArrayList(AppWidgetManager.OPTION_APPWIDGET_SIZES);
        return l == null ? List.of() : l;
    }

    private static RemoteViews bau(Context c, Class<?> k, Board b, float breit, float hoch, boolean probe) {
        return k == Heute.class ? heute(c, b, breit, hoch, probe) : k == Neu.class ? neu(c, b, breit, probe) : last(c, b, breit, hoch);
    }

    private static RemoteViews grund(Context c, Board b, int form) {
        RemoteViews v = new RemoteViews(c.getPackageName(), form);
        v.setInt(R.id.grund, "setColorFilter", b.grund);
        return v;
    }

    private static void bild(RemoteViews v, int id, int was, int farbe) {
        v.setImageViewResource(id, was);
        v.setInt(id, "setColorFilter", farbe);
    }

    private static float schrift(Context c) { return c.getResources().getConfiguration().fontScale; }

    /* ---- Today ---- */
    private static RemoteViews heute(Context c, Board b, float breit, float hoch, boolean probe) {
        RemoteViews v = grund(c, b, R.layout.w_heute);
        boolean verdeckt = !probe && Lock.verdeckt(c);
        int alle = b.heute.size(), offen = alle - b.fertig, kopf = 40 + Math.round(26 * schrift(c)), n = verdeckt ? 0 : Rules.zeilen(Math.round(hoch), kopf, alle, schrift(c));
        v.setTextColor(R.id.kopf, b.text);
        v.setTextColor(R.id.zahl, b.leise);
        v.setTextViewText(R.id.zahl, alle == 0 ? "" : breit < 170 ? b.fertig + "/" + alle : c.getString(R.string.von, b.fertig, alle));
        v.setContentDescription(R.id.zahl, alle == 0 ? "" : c.getString(R.string.von, b.fertig, alle));
        bild(v, R.id.plus, R.drawable.w_plus, b.zeichen);
        v.setOnClickPendingIntent(R.id.plus, Ways.ansicht(c, "neu"));
        v.setOnClickPendingIntent(android.R.id.background, Ways.ansicht(c, "heute"));
        v.setImageViewBitmap(R.id.band, male(c, Dots.band(breit - 28, 6, b.fertig, alle), breit - 28, 6, b));
        v.removeAllViews(R.id.liste);
        for (Board.Zeile z : b.heute.subList(0, n)) v.addView(R.id.liste, zeile(c, b, z));
        String unten = "";
        if (!b.da || b.aus) unten = c.getString(b.aus ? R.string.w_aus : R.string.w_leer);
        else if (alle == 0) unten = c.getString(R.string.w_nichts);
        else if (verdeckt) unten = c.getString(R.string.w_verdeckt);
        else if (n < alle && hoch > kopf + 20) unten = n == 0 ? c.getResources().getQuantityString(R.plurals.w_offen, offen, offen) : c.getString(R.string.w_mehr, alle - n);
        v.setTextViewText(R.id.unten, unten);
        v.setTextColor(R.id.unten, b.leise);
        v.setViewVisibility(R.id.unten, unten.isEmpty() ? View.GONE : View.VISIBLE);
        float s = schrift(c);
        dann(c, v, b, verdeckt || n < alle ? 0 : Rules.dannZeilen(Math.round(hoch) - kopf - n * Rules.zeilenHoehe(s) - (unten.isEmpty() ? 0 : Math.round(22 * s)), b.dann.size(), s));
        return v;
    }

    /** What today leaves free shows the next day with open steps, quieter and only to read: ticking belongs to today */
    private static void dann(Context c, RemoteViews v, Board b, int n) {
        v.setViewVisibility(R.id.dann, n > 0 ? View.VISIBLE : View.GONE);
        v.removeAllViews(R.id.dann);
        if (n == 0) return;
        int m = 0;
        for (Board.Zeile z : b.dann) m += z.minuten;
        int zahl = b.dann.size();
        String schritte = c.getResources().getQuantityString(R.plurals.w_schritte, zahl, zahl);
        RemoteViews k = new RemoteViews(c.getPackageName(), R.layout.w_dann_kopf);
        k.setTextViewText(R.id.tag, b.dannTag.equals(LocalDate.now().plusDays(1)) ? c.getString(R.string.morgen) : b.dannTag.getDayOfWeek().getDisplayName(TextStyle.FULL, Locale.ENGLISH));
        k.setTextColor(R.id.tag, b.text);
        k.setTextViewText(R.id.menge, m > 0 ? schritte + ", " + c.getString(R.string.stunden, Rules.stunden(m / 60.)) : schritte);
        k.setTextColor(R.id.menge, b.leise);
        v.addView(R.id.dann, k);
        for (Board.Zeile z : b.dann.subList(0, n)) {
            RemoteViews r = new RemoteViews(c.getPackageName(), R.layout.w_dann);
            bild(r, R.id.punkt, R.drawable.w_punkt, b.zeichen);
            r.setTextViewText(R.id.titel, z.titel);
            r.setTextColor(R.id.titel, b.leise);
            r.setTextViewText(R.id.unter, z.zeit.isEmpty() ? dauer(c, z.minuten) : z.zeit);
            r.setTextColor(R.id.unter, b.leise);
            v.addView(R.id.dann, r);
        }
    }

    private static String dauer(Context c, int minuten) {
        return minuten <= 0 ? "" : minuten < 60 ? c.getString(R.string.minuten, minuten) : c.getString(R.string.stunden, Rules.stunden(minuten / 60.));
    }

    private static RemoteViews zeile(Context c, Board b, Board.Zeile z) {
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.w_zeile);
        CharSequence titel = z.titel;
        if (z.fertig) {
            SpannableString s = new SpannableString(z.titel);
            s.setSpan(new StrikethroughSpan(), 0, s.length(), Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
            titel = s;
        }
        List<String> l = new ArrayList<>();
        if (!z.zeit.isEmpty()) l.add(z.zeit);
        if (z.minuten > 0) l.add(dauer(c, z.minuten));
        if (z.spaet > 0) l.add(c.getResources().getQuantityString(R.plurals.spaet, z.spaet, z.spaet));
        v.setTextViewText(R.id.titel, titel);
        v.setTextColor(R.id.titel, z.fertig ? b.leise : b.text);
        v.setTextViewText(R.id.unter, String.join(" \u00b7 ", l));
        v.setTextColor(R.id.unter, z.spaet > 0 ? b.warn : b.leise);
        v.setViewVisibility(R.id.unter, l.isEmpty() ? View.GONE : View.VISIBLE);
        bild(v, R.id.haken, z.fertig ? R.drawable.w_haken_an : R.drawable.w_haken, b.zeichen);
        v.setContentDescription(R.id.haken, c.getString(z.fertig ? R.string.w_doch : R.string.w_fertig, z.titel));
        v.setOnClickPendingIntent(R.id.haken, Ways.signal(c, Signals.TUN, z.fertig ? "offen" : "fertig", z.id, "widget", ""));
        v.setOnClickPendingIntent(R.id.zeile, Ways.tat(c, "oeffne", z.id));
        return v;
    }

    /* ---- Quick add ---- */
    private static RemoteViews neu(Context c, Board b, float breit, boolean probe) {
        RemoteViews v = grund(c, b, R.layout.w_neu);
        v.setInt(R.id.feld, "setColorFilter", b.zeichen);
        v.setTextColor(R.id.text, b.leise);
        v.setOnClickPendingIntent(R.id.tippen, Ways.ansicht(c, "neu"));
        bild(v, R.id.sprich, R.drawable.w_mikro, b.zeichen);
        v.setOnClickPendingIntent(R.id.sprich, Ways.tat(c, "sprich", ""));
        v.setViewVisibility(R.id.sprich, breit >= 190 ? View.VISIBLE : View.GONE);

        JSONObject l = probe ? new JSONObject() : Running.lies(c);
        boolean an = Running.laeuft(l);
        Board.Zeile z = an || probe ? null : Board.naechster(c);
        v.setTextViewText(R.id.text, an && !Lock.verdeckt(c) && breit >= 250 && !l.optString("t").isEmpty() ? l.optString("t") : c.getString(R.string.neuer_schritt));
        bild(v, R.id.uhr, an ? R.drawable.w_stopp : R.drawable.w_start, b.zeichen);
        v.setViewVisibility(R.id.uhr, breit >= 130 && (an || z != null || probe) ? View.VISIBLE : View.GONE);
        v.setContentDescription(R.id.uhr, an ? c.getString(R.string.uhr_stopp) : z != null && !Lock.verdeckt(c) ? c.getString(R.string.w_uhr_fuer, z.titel) : c.getString(R.string.uhr_start));
        v.setOnClickPendingIntent(R.id.uhr, an ? Ways.signal(c, Signals.TUN, "stopp", "", "widget", "") : z != null ? Ways.signal(c, Signals.TUN, "start", z.id, "widget", "") : Ways.ansicht(c, "heute"));
        v.setViewVisibility(R.id.zeit, an && breit >= 170 ? View.VISIBLE : View.GONE);
        v.setTextColor(R.id.zeit, b.text);
        long ziel = an ? Running.ziel(l) : 0, versatz = SystemClock.elapsedRealtime() - System.currentTimeMillis();
        v.setChronometerCountDown(R.id.zeit, ziel > 0);
        v.setChronometer(R.id.zeit, (ziel > 0 ? ziel : l.optLong("ab")) + versatz, null, an);
        return v;
    }

    /* ---- Workload ---- */
    private static RemoteViews last(Context c, Board b, float breit, float hoch) {
        RemoteViews v = grund(c, b, R.layout.w_last);
        double plan = b.plan[b.wochentag], frei = b.frei[b.wochentag], wp = 0, wf = 0;
        for (int i = 0; i < 7; i++) {
            wp += b.plan[i];
            wf += b.frei[i];
        }
        float innenH = Math.max(40, hoch - 20), ring = Math.min(170, Math.min(innenH, breit - 20)), rest = breit - ring - 36;
        double teil = Dots.anteil(plan, frei);
        v.setImageViewBitmap(R.id.ring, male(c, Dots.ring(ring, teil), ring, ring, b));
        v.setTextViewText(R.id.plan, Rules.stunden(plan));
        v.setTextColor(R.id.plan, teil > 1.001 ? b.warn : b.text);
        v.setTextViewTextSize(R.id.plan, TypedValue.COMPLEX_UNIT_DIP, ring * .2f);
        v.setTextViewText(R.id.frei, c.getString(R.string.w_von_h, Rules.stunden(frei)));
        v.setTextColor(R.id.frei, b.leise);
        v.setTextViewTextSize(R.id.frei, TypedValue.COMPLEX_UNIT_DIP, Math.max(9, ring * .1f));
        v.setContentDescription(R.id.ring, c.getString(R.string.w_heute_h, Rules.stunden(plan), Rules.stunden(frei)));
        boolean mitWoche = rest >= 90;
        v.setViewVisibility(R.id.rechts, mitWoche ? View.VISIBLE : View.GONE);
        if (mitWoche) {
            float h = Math.max(24, Math.min(110, innenH - 22 * schrift(c) - 4)), w = Math.min(260, rest);
            String satz = c.getString(R.string.w_woche_h, Rules.stunden(wp), Rules.stunden(wf));
            v.setTextViewText(R.id.wocheText, satz);
            v.setTextColor(R.id.wocheText, wp > wf + .05 ? b.warn : b.leise);
            v.setImageViewBitmap(R.id.woche, woche(c, b, w, h));
            v.setContentDescription(R.id.woche, satz);
        }
        v.setOnClickPendingIntent(android.R.id.background, Ways.ansicht(c, "auslastung"));
        return v;
    }

    private static Bitmap woche(Context c, Board b, float w, float h) {
        float unten = 11;
        Bitmap p = male(c, Dots.woche(w, h - unten, b.plan, b.frei, b.wochentag), w, h, b);
        Paint s = new Paint(Paint.ANTI_ALIAS_FLAG);
        float m = p.getWidth() / w;
        s.setTextSize(10 * m);
        s.setTextAlign(Paint.Align.CENTER);
        s.setTypeface(Typeface.create("sans-serif-medium", Typeface.NORMAL));
        String tage = c.getString(R.string.w_tage);
        Canvas z = new Canvas(p);
        for (int i = 0; i < 7; i++) {
            s.setColor(i == b.wochentag ? b.text : b.leise);
            z.drawText(tage.substring(i, i + 1), w / 7 * (i + .5f) * m, (h - 1.5f) * m, s);
        }
        return p;
    }

    /** Two pixels per dp are enough for dots, and the picture has to fit through the narrow way to the home screen */
    private static Bitmap male(Context c, List<Dots> l, float breit, float hoch, Board b) {
        float m = Math.min(2, c.getResources().getDisplayMetrics().density);
        Bitmap p = Bitmap.createBitmap(Math.max(1, Math.round(breit * m)), Math.max(1, Math.round(hoch * m)), Bitmap.Config.ARGB_8888);
        p.setDensity(Math.round(m * 160)); // so it appears in the size that was asked for
        Canvas z = new Canvas(p);
        Paint s = new Paint(Paint.ANTI_ALIAS_FLAG);
        for (Dots d : l) {
            s.setColor(d.art == Dots.LEER ? b.leise : d.art == Dots.VOLL ? b.zeichen : b.warn);
            if (d.art == Dots.LEER) s.setAlpha(150);
            z.drawCircle(d.x * m, d.y * m, d.r * m, s);
        }
        return p;
    }
}
