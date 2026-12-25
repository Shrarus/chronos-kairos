package io.github.shrarus.kairos;

import android.app.AlarmManager;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

import java.time.ZoneId;

/**
 * Everything that arrives without the window: buttons in notifications and widgets, alarms, restart of the phone, new time or time zone, update of the app.
 * Not visible to other apps. Its own actions only come from the intents in Ways, the others only from the system.
 */
public final class Signals extends BroadcastReceiver {
    static final String TUN = "io.github.shrarus.kairos.TUN", WECKER = "io.github.shrarus.kairos.WECKER", ENDE = "io.github.shrarus.kairos.ENDE", WEG = "io.github.shrarus.kairos.WEG",
            TAG = "io.github.shrarus.kairos.TAG";

    @Override
    public void onReceive(Context c, Intent i) {
        String was = i.getAction();
        if (was == null) return;
        switch (was) {
            case TUN: tu(c, i.getStringExtra(Ways.TAT), i.getStringExtra(Ways.SCHRITT), i.getStringExtra(Ways.WO), i.getStringExtra(Ways.MARKE)); break;
            case WECKER: Reminders.weiter(c); break;
            case ENDE:
                Running.amEnde(c);
                neu(c);
                break;
            case WEG: Running.weggewischt(c); break;
            case TAG: Widgets.alle(c); break;
            case Intent.ACTION_BOOT_COMPLETED: case Intent.ACTION_MY_PACKAGE_REPLACED: case Intent.ACTION_TIME_CHANGED: case Intent.ACTION_TIMEZONE_CHANGED:
                Reminders.weiter(c);
                allesNeu(c);
                break;
            default:
        }
    }

    /** Remembers it for the page and shows it at once out here */
    static void tu(Context c, String art, String id, String wo, String marke) {
        if (art == null || id == null) return;
        if (marke != null && !marke.isEmpty()) Reminders.weg(c, marke);
        String von = wo == null ? "" : wo;
        switch (art) {
            case "fertig": case "offen": case "morgen":
                if (!Rules.istSchritt(id)) return;
                if (!art.equals("offen") && id.equals(Running.lies(c).optString("id"))) Running.stopp(c, von, false);
                Notes.merkTat(c, art, id, von, System.currentTimeMillis());
                break;
            case "start": if (Rules.istSchritt(id)) Running.start(c, id, von); break;
            case "pause": Running.stopp(c, von, true); break;
            case "stopp": Running.stopp(c, von, false); break;
            default: return;
        }
        neu(c);
    }

    private static void neu(Context c) {
        Reminders.raeume(c);
        Widgets.alle(c);
        Shell.tatenDa();
    }

    /** After a change of the lock or the look, a restart and the like */
    static void allesNeu(Context c) {
        if (Lock.verdeckt(c)) Reminders.verdecke(c);
        Running.zeig(c);
        Widgets.alle(c);
    }

    /** Shortly after midnight the widgets move on to the next day. It does not wake the phone, nobody looks at them then. */
    static void mitternacht(Context c, boolean an) {
        AlarmManager m = c.getSystemService(AlarmManager.class);
        if (an) m.setWindow(AlarmManager.RTC, Rules.mitternacht(System.currentTimeMillis(), ZoneId.systemDefault()), 600_000, Ways.signal(c, TAG, "", "", "", "")); // without a window it could take up to an hour
        else m.cancel(Ways.signal(c, TAG, "", "", "", ""));
    }
}
