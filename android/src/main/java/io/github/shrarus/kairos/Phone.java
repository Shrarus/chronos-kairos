package io.github.shrarus.kairos;

import android.app.StatusBarManager;
import android.appwidget.AppWidgetManager;
import android.content.ActivityNotFoundException;
import android.content.BroadcastReceiver;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.content.pm.ShortcutInfo;
import android.content.pm.ShortcutManager;
import android.graphics.drawable.Icon;
import android.media.AudioAttributes;
import android.os.Build;
import android.os.PowerManager;
import android.os.VibrationAttributes;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.provider.CalendarContract;
import android.speech.RecognizerIntent;
import android.view.HapticFeedbackConstants;
import android.view.View;

import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.time.ZoneId;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.function.Consumer;

/** What only a phone can do and what needs the open window for it: vibration, full screen, voice, calendar, app lock, home screen. The names are listed in js/shell.js. */
final class Phone {
    static final int SPRICH = 13;
    private static final String KURZ = "kurz";
    static final String TEILEN = ".Teilen", AUSWAHL = ".Auswahl";

    /** null as an answer: it did not work */
    interface Antwort { void gib(JSONObject daten); }

    private final MainActivity app;
    private final Voice stimme;
    private Antwort gesprochen;
    private boolean voll;
    private BroadcastReceiver akku;

    Phone(MainActivity app) {
        this.app = app;
        stimme = new Voice(app);
    }

    /** What this phone offers. The page shows nothing else. */
    static List<String> kann(Context c) {
        PackageManager pm = c.getPackageManager();
        List<String> l = new ArrayList<>(List.of("vollbild", "stille", "sperre", "planen", "tafel", "lauf", "getan", "teilziel", "kurz", "rand", "zurueck", "lage"));
        if (vibrator(c).hasVibrator()) l.add("spueren");
        if (Voice.da(c)) l.add("vorlesen");
        if (sprichIntent().resolveActivity(pm) != null) l.add("sprich");
        if (new Intent(Intent.ACTION_INSERT).setData(CalendarContract.Events.CONTENT_URI).resolveActivity(pm) != null) l.add("kalender");
        AppWidgetManager w = c.getSystemService(AppWidgetManager.class); // missing on devices without a home screen
        if (w != null && w.isRequestPinAppWidgetSupported()) l.add("anheften");
        if (Build.VERSION.SDK_INT >= 33) l.add("kachel");
        return l;
    }

    /** false: unknown command */
    boolean tu(String was, JSONObject d, Antwort a) throws JSONException {
        switch (was) {
            case "spueren": spuere(d.getString("art"), (float) d.optDouble("kraft", .5)); break;
            case "vollbild": vollbild(d.getBoolean("an")); break;
            case "vorlesen": stimme.lies(d.getString("text"), d.optString("sprache"), ganz -> a.gib(ganz == null ? null : eins("ganz", ganz))); return true;
            case "stille": stimme.still(); break;
            case "sprich": sprich(a); return true;
            case "kalender": kalender(d); break;
            case "sperre":
                app.sperre().stelle(d.getBoolean("an"), d.optInt("nach"), d.optBoolean("zeige"), warum -> {
                    Signals.allesNeu(app);
                    a.gib(warum.isEmpty() ? eins("an", Lock.an(app)) : dazu(eins("an", Lock.an(app)), "warum", warum));
                });
                return true;
            case "lage": a.gib(dazu(dazu(eins("sperre", Lock.an(app)), "gesichert", Lock.gesichert(app)), "widgets", Widgets.zahl(app))); return true;
            case "anheften": a.gib(eins("an", Widgets.hefteAn(app, d.getString("welches")))); return true;
            case "kachel": kachel(a); return true;
            case "teilziel":
                schalte(TEILEN, d.getBoolean("teilen"));
                schalte(AUSWAHL, d.getBoolean("auswahl"));
                break;
            case "rand": app.faerbe(d.getString("oben"), d.getString("unten"), d.getString("grund"), d.optString("look")); break;
            case "zurueck": app.hatOffen(d.getBoolean("an")); break;
            default: return false;
        }
        a.gib(new JSONObject());
        return true;
    }

    private static JSONObject eins(String name, Object wert) { return dazu(new JSONObject(), name, wert); }

    private static JSONObject dazu(JSONObject o, String name, Object wert) {
        try {
            return o.put(name, wert);
        } catch (JSONException e) {
            throw new IllegalStateException(e);
        }
    }

    /* ---- Vibration ---- The signs of the system itself, so they feel like everywhere else on the phone and follow its setting for touch feedback.
       Only the tremor of a shake is a pattern of its own, for that the app needs the permission to vibrate. */
    @SuppressWarnings("deprecation") // VibratorManager exists only from Android 12 on, and for a phone with one motor it is the same
    private static Vibrator vibrator(Context c) { return c.getSystemService(Vibrator.class); }

    private void spuere(String art, float kraft) {
        if (art.equals("beben")) {
            bebe(Math.max(0, Math.min(1, kraft)));
            return;
        }
        View v = app.getWindow().getDecorView();
        boolean neu = Build.VERSION.SDK_INT >= 30;
        switch (art) {
            case "tick": v.performHapticFeedback(Build.VERSION.SDK_INT >= 34 ? HapticFeedbackConstants.SEGMENT_TICK : HapticFeedbackConstants.CLOCK_TICK); break;
            case "schwer": v.performHapticFeedback(HapticFeedbackConstants.LONG_PRESS); break;
            case "gut": v.performHapticFeedback(neu ? HapticFeedbackConstants.CONFIRM : HapticFeedbackConstants.CONTEXT_CLICK); break;
            case "nein": v.performHapticFeedback(neu ? HapticFeedbackConstants.REJECT : HapticFeedbackConstants.LONG_PRESS); break;
            default: v.performHapticFeedback(HapticFeedbackConstants.CONTEXT_CLICK);
        }
    }

    @SuppressWarnings("deprecation") // the call with AudioAttributes is only for Android 8 to 12
    private void bebe(float kraft) {
        Vibrator v = vibrator(app);
        boolean stufen = v.hasAmplitudeControl();
        long[] zeiten = stufen ? new long[] {40, 30, 60, 30, 90, 40, 70, 50, 50, 60, 40} : new long[] {0, Math.round(60 + 120 * kraft), 60, Math.round(40 + 60 * kraft)};
        VibrationEffect e;
        if (stufen) {
            int[] stark = {60, 0, 130, 0, 255, 0, 170, 0, 100, 0, 50};
            for (int i = 0; i < stark.length; i++) stark[i] = Math.round(stark[i] * (.35f + .65f * kraft));
            e = VibrationEffect.createWaveform(zeiten, stark, -1);
        } else e = VibrationEffect.createWaveform(zeiten, -1);
        // As touch feedback, so that whoever has turned that off in the settings of the phone gets no tremor either
        if (Build.VERSION.SDK_INT >= 33) v.vibrate(e, VibrationAttributes.createForUsage(VibrationAttributes.USAGE_TOUCH));
        else v.vibrate(e, new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ASSISTANCE_SONIFICATION).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build());
    }

    /* ---- Full screen ---- A swipe from the edge brings the bars back for a moment, that is the way out that everybody knows */
    private void vollbild(boolean an) {
        voll = an;
        WindowInsetsControllerCompat w = WindowCompat.getInsetsController(app.getWindow(), app.getWindow().getDecorView());
        w.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
        if (an) w.hide(WindowInsetsCompat.Type.systemBars());
        else w.show(WindowInsetsCompat.Type.systemBars());
    }

    /* ---- Voice entry ---- The phone's own window does the listening. Kairos gets the text only, never the microphone. */
    private static Intent sprichIntent() {
        return new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
    }

    private void sprich(Antwort a) {
        if (gesprochen != null) gesprochen.gib(null);
        gesprochen = a;
        try {
            app.hole(sprichIntent().putExtra(RecognizerIntent.EXTRA_PROMPT, app.getString(R.string.sprich)).putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1), SPRICH);
        } catch (ActivityNotFoundException | SecurityException e) {
            gesprochen = null;
            a.gib(null);
        }
    }

    void gesprochen(Intent was) {
        Antwort a = gesprochen;
        gesprochen = null;
        ArrayList<String> l = was == null ? null : was.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS);
        if (a != null) a.gib(eins("text", l == null || l.isEmpty() ? "" : Rules.hinein(null, l.get(0))));
    }

    /* ---- Calendar ---- Opens a new event there, filled in. It is saved only if the person does so, and no permission is needed for that. */
    private void kalender(JSONObject d) throws JSONException {
        boolean ganz = d.optBoolean("ganztags");
        String von = d.getString("von"), bis = d.optString("bis");
        if (bis.isEmpty()) bis = von;
        // Noon is the same day in every time zone a calendar app may use for “all day”
        if (ganz || von.length() == 10) {
            ganz = true;
            von = von.substring(0, 10) + "T12:00";
            bis = bis.substring(0, 10) + "T12:00";
        }
        long ab = Rules.ms(von, ZoneId.systemDefault()), ende = Rules.ms(bis, ZoneId.systemDefault());
        if (ab < 0 || ende < ab) throw new JSONException("time");
        app.startActivity(new Intent(Intent.ACTION_INSERT).setData(CalendarContract.Events.CONTENT_URI).putExtra(CalendarContract.EXTRA_EVENT_BEGIN_TIME, ab)
                .putExtra(CalendarContract.EXTRA_EVENT_END_TIME, ende).putExtra(CalendarContract.EXTRA_EVENT_ALL_DAY, ganz)
                .putExtra(CalendarContract.Events.TITLE, Rules.kuerze(d.optString("titel"), 300)).putExtra(CalendarContract.Events.DESCRIPTION, Rules.kuerze(d.optString("notiz"), 4000)));
    }

    /* ---- Home screen, quick settings, share menu ---- */
    private void kachel(Antwort a) {
        if (Build.VERSION.SDK_INT >= 33)
            app.getSystemService(StatusBarManager.class).requestAddTileService(new ComponentName(app, QuickTile.class), app.getString(R.string.neuer_schritt),
                    Icon.createWithResource(app, R.drawable.kachel), app.getMainExecutor(),
                    wie -> a.gib(eins("an", wie == StatusBarManager.TILE_ADD_REQUEST_RESULT_TILE_ADDED || wie == StatusBarManager.TILE_ADD_REQUEST_RESULT_TILE_ALREADY_ADDED)));
        else a.gib(null);
    }

    /** Entry in the share menu or in the menu for selected text */
    private void schalte(String name, boolean an) {
        ComponentName n = new ComponentName(app.getPackageName(), "io.github.shrarus.kairos" + name);
        int soll = an ? PackageManager.COMPONENT_ENABLED_STATE_DEFAULT : PackageManager.COMPONENT_ENABLED_STATE_DISABLED;
        PackageManager pm = app.getPackageManager();
        if (pm.getComponentEnabledSetting(n) != soll) pm.setComponentEnabledSetting(n, soll, PackageManager.DONT_KILL_APP);
    }

    /** Behind the four fixed shortcuts: the views that are used most. Android wants this away from the main thread, so Shell calls it from its own. */
    static void kurz(Context c, JSONArray l) throws JSONException {
        ShortcutManager m = c.getSystemService(ShortcutManager.class);
        List<ShortcutInfo> neu = new ArrayList<>();
        Set<String> ids = new HashSet<>();
        for (int i = 0; i < l.length() && neu.size() < 3; i++) {
            String id = l.getJSONObject(i).getString("id"), name = Rules.hinein(null, l.getJSONObject(i).getString("name"));
            if (!Rules.istAnsicht(id) || name.isEmpty() || !ids.add(id)) continue;
            neu.add(new ShortcutInfo.Builder(c, "ansicht-" + id).setShortLabel(Rules.kuerze(name, 25)).setRank(neu.size())
                    .setIcon(Icon.createWithResource(c, R.drawable.befehl_ansicht)).setIntent(Ways.zurAnsicht(c, id)).build());
        }
        SharedPreferences p = Notes.einst(c);
        if (ids.equals(p.getStringSet(KURZ, Set.of()))) return;
        if (m.setDynamicShortcuts(neu)) p.edit().putStringSet(KURZ, ids).apply(); // false: too often in a short time, the next change tries again
    }

    static Set<String> kurzwege(Context c) { return Notes.einst(c).getStringSet(KURZ, Set.of()); }

    /* ---- Life of the window ---- */
    boolean sparsam() { return app.getSystemService(PowerManager.class).isPowerSaveMode(); }

    void start(Consumer<Boolean> sparsam) {
        akku = new BroadcastReceiver() {
            @Override
            public void onReceive(Context c, Intent i) { sparsam.accept(sparsam()); }
        };
        app.registerReceiver(akku, new IntentFilter(PowerManager.ACTION_POWER_SAVE_MODE_CHANGED)); // only the system can send this
        sparsam.accept(sparsam());
    }

    void stopp() {
        if (akku != null) app.unregisterReceiver(akku);
        akku = null;
        stimme.still();
    }

    /** The page reloads: what it had turned on goes with it */
    void seiteWeg() {
        stimme.still();
        if (voll) vollbild(false);
    }
}
