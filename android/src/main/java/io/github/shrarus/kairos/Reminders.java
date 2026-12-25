package io.github.shrarus.kairos;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.os.Build;
import android.service.notification.StatusBarNotification;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.Iterator;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * Reminders while the app is closed. The page hands over the next seven days ({an, offen, l:[…]}, see js/phone-system.js), from then on nobody needs it.
 * Only one alarm is set, always for the next reminder. It is not exact, a reminder may come up to ten minutes late: for exact ones Android wants a permission that is meant for alarm clocks.
 * One entry: k name, z from when and b until when it makes sense (local time), art frueh, abend, termin or plan, titel, id of a step, text, and lines of steps in zeilen, with ohne without their names. The text is put together
 * only when it appears, so that what has been ticked in the meantime is no longer in it.
 */
final class Reminders {
    static final String KANAL = "erinnerungen";
    private static final long FENSTER = 600_000, TAG = 86_400_000;

    private Reminders() { }

    static void plane(Context c, String plan) {
        Notes.schreib(c, Notes.PLAN, plan);
        weiter(c);
    }

    /** Shows what is due and sets the alarm for the next one. Also after a restart, a new time zone or an update of the app. */
    static synchronized void weiter(Context c) {
        JSONObject p = Notes.lies(c, Notes.PLAN), da = Notes.lies(c, Notes.DA);
        JSONArray l = p.optJSONArray("l");
        Map<String, JSONObject> stand = Notes.stand(c);
        ZoneId zone = ZoneId.systemDefault();
        long jetzt = System.currentTimeMillis(), naechster = Long.MAX_VALUE;
        boolean neu = false;
        for (int i = 0; p.optBoolean("an") && l != null && i < l.length(); i++) {
            JSONObject e = l.optJSONObject(i);
            if (e == null || e.optString("k").isEmpty() || da.has(e.optString("k"))) continue;
            long ab = Rules.ms(e.optString("z"), zone), bis = Rules.ms(e.optString("b"), zone);
            if (ab < 0 || bis < ab) continue;
            int lage = Rules.lage(ab, bis, 2000, jetzt);
            if (lage < 0) {
                naechster = Math.min(naechster, ab);
                continue;
            }
            try {
                da.put(e.optString("k"), jetzt);
                neu = true;
            } catch (JSONException x) {
                throw new IllegalStateException(x);
            }
            if (lage == 0) zeige(c, e, stand, p.optBoolean("offen"));
        }
        if (neu) {
            for (Iterator<String> i = da.keys(); i.hasNext(); ) if (da.optLong(i.next()) < jetzt - 14 * TAG) i.remove();
            Notes.schreib(c, Notes.DA, da.toString());
        }
        stelle(c, naechster);
    }

    /** Two alarms for the same moment: the first is precise enough but waits while the phone sleeps deeply, the second may wake it then. Whichever comes first moves both on. */
    private static void stelle(Context c, long wann) {
        AlarmManager m = c.getSystemService(AlarmManager.class);
        PendingIntent a = Ways.signal(c, Signals.WECKER, "a", "", "", ""), b = Ways.signal(c, Signals.WECKER, "b", "", "", "");
        if (wann == Long.MAX_VALUE) {
            m.cancel(a);
            m.cancel(b);
            return;
        }
        m.setWindow(AlarmManager.RTC_WAKEUP, wann, FENSTER, a);
        m.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, wann + FENSTER / 2, b);
    }

    private static void zeige(Context c, JSONObject e, Map<String, JSONObject> stand, boolean offen) {
        String id = e.optString("id"), art = e.optString("art"), marke = e.optString("k"), titel = e.optString("titel");
        if (!id.isEmpty() && (!Rules.istSchritt(id) || !nochOffen(stand.get(id)))) return;
        StringBuilder text = new StringBuilder(e.optString("text"));
        JSONArray zeilen = e.optJSONArray("zeilen");
        if (zeilen != null) {
            for (int i = 0; i < zeilen.length(); i++) {
                JSONObject z = zeilen.optJSONObject(i);
                JSONArray l = z == null ? null : z.optJSONArray("l");
                List<String> namen = new ArrayList<>();
                Set<String> da = new HashSet<>();
                for (int k = 0; l != null && k < l.length(); k++) {
                    JSONObject x = l.optJSONObject(k);
                    if (x == null) continue;
                    if (nochOffen(stand.get(x.optString("id")))) namen.add(x.optString("t"));
                    da.add(x.optString("id"));
                }
                // Moved to this day from out here, and the page does not know yet
                if (z != null && z.has("tag")) for (Map.Entry<String, JSONObject> a : stand.entrySet())
                    if (a.getValue().optString("art").equals("morgen") && !da.contains(a.getKey()) && Rules.amTagDanach(a.getValue().optString("d"), z.optString("tag"))) {
                        String t = Board.titel(c, a.getKey());
                        if (!t.isEmpty()) namen.add(t);
                    }
                if (!namen.isEmpty()) text.append(text.length() > 0 ? "\n" : "")
                        .append(Rules.zeile(namen.size(), z.optString("eins"), z.optString("viele"), z.optBoolean("ohne") ? List.of() : namen));
            }
            if (text.length() == 0) return; // everything has been done in the meantime
        }

        boolean schritt = !id.isEmpty();
        PendingIntent auf = schritt ? Ways.tat(c, "oeffne", id) : art.equals("frueh") ? Ways.tat(c, "tagesstart", "") : art.equals("abend") ? Ways.tat(c, "feierabend", "") : Ways.ansicht(c, "heute");
        boolean verdeckt = Lock.verdeckt(c);
        Notification.Builder n = grund(c, KANAL).setAutoCancel(true).setCategory(Notification.CATEGORY_REMINDER).setContentIntent(auf)
                .setContentTitle(verdeckt ? c.getString(R.string.kurz) : titel).setContentText(verdeckt ? c.getString(R.string.wartet) : text.toString().replace('\n', ' '))
                .setVisibility(offen && !verdeckt ? Notification.VISIBILITY_PUBLIC : Notification.VISIBILITY_PRIVATE)
                .setPublicVersion(grund(c, KANAL).setContentTitle(c.getString(R.string.kurz)).setContentText(c.getString(R.string.wartet)).build());
        if (!verdeckt) n.setStyle(new Notification.BigTextStyle().bigText(text));
        if (schritt && !e.optBoolean("ohne")) { // nobody can tick off a step that is not named
            n.addAction(knopf(c, R.string.fertig, Ways.signal(c, Signals.TUN, "fertig", id, "mitteilung", marke)));
            n.addAction(knopf(c, R.string.morgen, Ways.signal(c, Signals.TUN, "morgen", id, "mitteilung", marke)));
            if (e.optBoolean("uhr")) n.addAction(knopf(c, R.string.uhr_start, Ways.signal(c, Signals.TUN, "start", id, "mitteilung", marke)));
        }
        zeig(c, marke, n);
    }

    /* ==================== What all notifications share ==================== */
    static NotificationManager amt(Context c) { return c.getSystemService(NotificationManager.class); }

    static Notification.Builder grund(Context c, String kanal) {
        amt(c).createNotificationChannel(kanal.equals(KANAL) ? new NotificationChannel(KANAL, c.getString(R.string.erinnerungen), NotificationManager.IMPORTANCE_DEFAULT)
                : new NotificationChannel(kanal, c.getString(R.string.laufende_zeit), NotificationManager.IMPORTANCE_LOW));
        return new Notification.Builder(c, kanal).setSmallIcon(R.drawable.zeichen_einfarbig).setColor(c.getColor(R.color.zeichen));
    }

    /** With the app lock on, whoever only holds the phone in hand cannot change anything from the lock screen (from Android 12 on) */
    static Notification.Action knopf(Context c, int name, PendingIntent los) {
        return sicher(c, new Notification.Action.Builder(null, c.getString(name), los));
    }

    private static Notification.Action sicher(Context c, Notification.Action.Builder b) {
        if (Build.VERSION.SDK_INT >= 31) b.setAuthenticationRequired(Lock.an(c));
        return b.build();
    }

    static void zeig(Context c, String marke, Notification.Builder n) { amt(c).notify(marke, 1, n.build()); }

    static void weg(Context c, String marke) { amt(c).cancel(marke, 1); }

    private static boolean nochOffen(JSONObject a) { return a == null || Rules.nochOffen(a.optString("art"), a.optString("d"), LocalDate.now().toString()); }

    /** Reminders of steps that have been done or moved by now go away on their own, no matter where that happened: in the app, in a widget or in another reminder */
    static void raeume(Context c) {
        Set<String> erledigt = new HashSet<>();
        JSONArray l = Notes.lies(c, Notes.TAFEL).optJSONArray("l");
        for (int i = 0; l != null && i < l.length(); i++) if (l.optJSONObject(i) != null && l.optJSONObject(i).optBoolean("f")) erledigt.add(l.optJSONObject(i).optString("id"));
        for (Map.Entry<String, JSONObject> a : Notes.stand(c).entrySet()) {
            if (nochOffen(a.getValue())) erledigt.remove(a.getKey());
            else erledigt.add(a.getKey());
        }
        if (erledigt.isEmpty()) return;
        for (StatusBarNotification s : amt(c).getActiveNotifications()) if (erledigt.contains(Rules.schrittAus(s.getTag()))) weg(c, s.getTag());
    }

    /** The app lock is on now: what is already standing there loses its contents, too. The way to the step stays, it leads through the lock. */
    static void verdecke(Context c) {
        for (StatusBarNotification s : amt(c).getActiveNotifications()) {
            Notification alt = s.getNotification();
            if (!KANAL.equals(alt.getChannelId()) || s.getTag() == null) continue;
            Notification.Builder n = grund(c, KANAL).setAutoCancel(true).setOnlyAlertOnce(true).setCategory(Notification.CATEGORY_REMINDER).setContentIntent(alt.contentIntent)
                    .setContentTitle(c.getString(R.string.kurz)).setContentText(c.getString(R.string.wartet)).setVisibility(Notification.VISIBILITY_PRIVATE);
            if (alt.actions != null) for (Notification.Action a : alt.actions) n.addAction(sicher(c, new Notification.Action.Builder(a)));
            zeig(c, s.getTag(), n);
        }
    }
}
