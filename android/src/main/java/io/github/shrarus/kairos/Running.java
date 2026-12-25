package io.github.shrarus.kairos;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.PendingIntent;
import android.content.ComponentName;
import android.content.Context;
import android.os.Build;
import android.os.Bundle;
import android.service.quicksettings.TileService;
import android.text.TextUtils;
import android.text.format.DateFormat;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.Date;
import java.util.List;

/**
 * The running time outside the page: a notification that stays, with a clock that Android itself keeps going, and the state for widget and tile. So no service has to run and nothing
 * uses the battery. lauf.json: {id, t title, ab start, p:{pa,pw,pk,pr} for a pomodoro, zeige: as a notification?, weg: swiped away, pause: stopped, but can go on}.
 * Starting and stopping out here goes into the queue in Notes with its time, the page books it later.
 */
final class Running {
    private static final String KANAL = "lauf", MARKE = "lauf";
    private static final long AUFHEBEN = 7_200_000;

    private Running() { }

    static boolean laeuft(JSONObject l) { return l.has("id") && !l.optBoolean("pause"); }

    static JSONObject lies(Context c) { return Notes.lies(c, Notes.LAUF); }

    /** From the page, an empty object if nothing runs. While it does not know yet what was started or stopped out here, its word does not count. */
    static synchronized void setze(Context c, JSONObject neu) {
        JSONArray offen = Notes.taten(c);
        for (int i = 0; i < offen.length(); i++) if (offen.optJSONObject(i).optString("art").startsWith("st")) return;
        JSONObject alt = lies(c);
        if (!Rules.istSchritt(neu.optString("id"))) {
            if (alt.optBoolean("pause")) return;
            schreib(c, null);
            return;
        }
        boolean gleich = alt.optString("id").equals(neu.optString("id")) && alt.optLong("ab") == neu.optLong("ab") && !alt.optBoolean("pause");
        try {
            schreib(c, neu.put("weg", gleich && alt.optBoolean("weg")));
        } catch (JSONException e) {
            throw new IllegalStateException(e);
        }
    }

    static synchronized void start(Context c, String id, String wo) {
        JSONObject alt = lies(c), tafel = Notes.lies(c, Notes.TAFEL);
        if (laeuft(alt)) {
            if (alt.optString("id").equals(id)) return;
            Notes.merkTat(c, "stopp", alt.optString("id"), wo, bis(alt));
        }
        long jetzt = System.currentTimeMillis();
        Notes.merkTat(c, "start", id, wo, jetzt);
        String titel = Board.titel(c, id);
        JSONObject p = tafel.optJSONObject("pomo");
        try {
            JSONObject neu = new JSONObject().put("id", id).put("t", titel.isEmpty() && id.equals(alt.optString("id")) ? alt.optString("t") : titel).put("ab", jetzt).put("zeige", tafel.optBoolean("zeile"));
            if (p != null) neu.put("p", new JSONObject().put("pa", jetzt).put("pw", p.optLong("pw")).put("pk", p.optLong("pk")).put("pr", p.optInt("pr")));
            schreib(c, neu);
        } catch (JSONException e) {
            throw new IllegalStateException(e);
        }
    }

    /** weiter: it can be continued from the notification */
    static synchronized void stopp(Context c, String wo, boolean weiter) {
        JSONObject l = lies(c);
        if (!laeuft(l)) {
            if (!weiter) schreib(c, null);
            return;
        }
        Notes.merkTat(c, "stopp", l.optString("id"), wo, bis(l));
        try {
            schreib(c, weiter ? new JSONObject().put("id", l.optString("id")).put("t", l.optString("t")).put("zeige", l.optBoolean("zeige")).put("pause", true) : null);
        } catch (JSONException e) {
            throw new IllegalStateException(e);
        }
    }

    /** A pomodoro ends at its end, even if nobody notices until later */
    private static long bis(JSONObject l) { return Math.min(System.currentTimeMillis(), ende(l)); }

    private static long ende(JSONObject l) {
        JSONObject p = l.optJSONObject("p");
        return p == null || p.optLong("pw") <= 0 ? Long.MAX_VALUE : Rules.pomoEnde(p.optLong("pa"), p.optLong("pw"), p.optLong("pk"), Math.max(1, Math.min(50, p.optInt("pr"))));
    }

    /** End of the rounds if a pomodoro runs, otherwise 0. The clock in the widget then counts down. */
    static long ziel(JSONObject l) { return ende(l) == Long.MAX_VALUE ? 0 : ende(l); }

    private static void schreib(Context c, JSONObject l) {
        if (l == null) Notes.weg(c, Notes.LAUF);
        else Notes.schreib(c, Notes.LAUF, l.toString());
        zeig(c);
    }

    /** The person has swiped it away: it does not come back until the next start */
    static synchronized void weggewischt(Context c) {
        JSONObject l = lies(c);
        if (l.optBoolean("pause")) Notes.weg(c, Notes.LAUF);
        else if (l.has("id")) try {
            Notes.schreib(c, Notes.LAUF, l.put("weg", true).toString());
        } catch (JSONException e) {
            throw new IllegalStateException(e);
        }
    }

    /** The end of all rounds, by alarm. If the page is open it was faster and there is nothing left to do. */
    static synchronized void amEnde(Context c) {
        JSONObject l = lies(c);
        if (!laeuft(l) || System.currentTimeMillis() < ende(l) - 2000) {
            zeig(c);
            return;
        }
        stopp(c, "mitteilung", false);
        if (!l.optBoolean("zeige")) return;
        String id = l.optString("id");
        boolean verdeckt = Lock.verdeckt(c);
        Reminders.zeig(c, "pomo", Reminders.grund(c, Reminders.KANAL).setAutoCancel(true).setCategory(Notification.CATEGORY_REMINDER).setContentTitle(c.getString(R.string.pomo_ende))
                .setContentText(verdeckt ? c.getString(R.string.kurz) : l.optString("t")).setContentIntent(Ways.tat(c, "oeffne", id)).setVisibility(Notification.VISIBILITY_PRIVATE)
                .setPublicVersion(Reminders.grund(c, Reminders.KANAL).setContentTitle(c.getString(R.string.pomo_ende)).build())
                .addAction(Reminders.knopf(c, R.string.fertig, Ways.signal(c, Signals.TUN, "fertig", id, "mitteilung", "pomo"))));
    }

    /** Notification, alarm for the end, tile */
    static synchronized void zeig(Context c) {
        JSONObject l = lies(c);
        AlarmManager m = c.getSystemService(AlarmManager.class);
        PendingIntent wecker = Ways.signal(c, Signals.ENDE, "", "", "", "");
        long ende = laeuft(l) ? ende(l) : Long.MAX_VALUE;
        if (ende == Long.MAX_VALUE) m.cancel(wecker);
        else m.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, ende, wecker);
        TileService.requestListeningState(c, new ComponentName(c, QuickTile.class));
        if (!l.has("id") || !l.optBoolean("zeige")) Reminders.weg(c, MARKE);
        else if (!l.optBoolean("weg")) Reminders.zeig(c, MARKE, mitteilung(c, l, ende));
    }

    private static Notification.Builder mitteilung(Context c, JSONObject l, long ende) {
        String id = l.optString("id");
        boolean pause = l.optBoolean("pause"), verdeckt = Lock.verdeckt(c);
        String titel = verdeckt || l.optString("t").isEmpty() ? c.getString(R.string.laufende_zeit) : l.optString("t");
        Notification.Builder n = uhr(c, l, ende).setContentTitle(titel).setContentText(pause ? c.getString(R.string.angehalten) : pausenText(c, l)).setContentIntent(Ways.tat(c, "fokus", id))
                .setDeleteIntent(Ways.signal(c, Signals.WEG, "", "", "", "")).setCategory(Build.VERSION.SDK_INT >= 31 ? Notification.CATEGORY_STOPWATCH : Notification.CATEGORY_PROGRESS)
                .setVisibility(Notification.VISIBILITY_PRIVATE).setPublicVersion(uhr(c, l, ende).setContentTitle(c.getString(pause ? R.string.angehalten : R.string.laufende_zeit)).build());
        if (pause) n.setTimeoutAfter(AUFHEBEN).addAction(Reminders.knopf(c, R.string.weiter, Ways.signal(c, Signals.TUN, "start", id, "mitteilung", "")));
        else {
            n.setOngoing(true).addAction(Reminders.knopf(c, R.string.pause, Ways.signal(c, Signals.TUN, "pause", id, "mitteilung", "")))
                    .addAction(Reminders.knopf(c, R.string.stopp, Ways.signal(c, Signals.TUN, "stopp", id, "mitteilung", "")));
            // Android 16 and later: as a live update at the top of the list, on the lock screen and as a small clock in the status bar
            if (Build.VERSION.SDK_INT >= 36) {
                Bundle b = new Bundle();
                b.putBoolean("android.requestPromotedOngoing", true); // Notification.EXTRA_REQUEST_PROMOTED_ONGOING exists only from 16 QPR1 on
                n.addExtras(b);
            }
        }
        return n.addAction(Reminders.knopf(c, R.string.fertig, Ways.signal(c, Signals.TUN, "fertig", id, "mitteilung", "")));
    }

    private static Notification.Builder uhr(Context c, JSONObject l, long ende) {
        Notification.Builder n = Reminders.grund(c, KANAL).setOnlyAlertOnce(true).setShowWhen(false);
        if (l.optBoolean("pause")) return n;
        boolean rueckwaerts = ende != Long.MAX_VALUE;
        return n.setShowWhen(true).setWhen(rueckwaerts ? ende : l.optLong("ab")).setUsesChronometer(true).setChronometerCountDown(rueckwaerts);
    }

    /** “Breaks at 10:25, 10:55”. Without the app open nobody rings at the breaks, so at least they can be read. */
    private static String pausenText(Context c, JSONObject l) {
        JSONObject p = l.optJSONObject("p");
        if (p == null || ende(l) == Long.MAX_VALUE) return c.getString(R.string.laeuft_seit, zeit(c, l.optLong("ab")));
        List<String> z = new ArrayList<>();
        for (long t : Rules.pausen(p.optLong("pa"), p.optLong("pw"), p.optLong("pk"), Math.max(1, Math.min(50, p.optInt("pr"))))) if (t > System.currentTimeMillis()) z.add(zeit(c, t));
        String bis = c.getString(R.string.bis, zeit(c, ende(l)));
        return z.isEmpty() ? bis : bis + ". " + c.getString(R.string.pausen, TextUtils.join(", ", z.subList(0, Math.min(4, z.size()))));
    }

    private static String zeit(Context c, long t) { return DateFormat.getTimeFormat(c).format(new Date(t)); }
}
