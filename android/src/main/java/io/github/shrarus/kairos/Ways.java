package io.github.shrarus.kairos;

import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;

/**
 * Where a tap on a widget, a notification or the tile leads. Everything is explicit and unchangeable: nobody who holds such an intent can turn it into something else.
 * The address only keeps the intents apart, Android ignores the extras for that.
 */
final class Ways {
    static final String ANSICHT = "ansicht", TAT = "tat", SCHRITT = "schritt", WO = "wo", MARKE = "marke";
    private static final int FEST = PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT;

    private Ways() { }

    /** Opens the app with a view, or simply opens it if ansicht is empty */
    static Intent zurAnsicht(Context c, String ansicht) {
        Intent i = new Intent(c, MainActivity.class).setAction(Intent.ACTION_MAIN).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        if (ansicht.isEmpty()) return i.addCategory(Intent.CATEGORY_LAUNCHER);
        return i.setAction(Intent.ACTION_VIEW).setData(adresse("ansicht", ansicht)).putExtra(ANSICHT, ansicht);
    }

    /** Opens the app and does something there, see Rules.tatAus */
    static Intent zurTat(Context c, String tat, String id) {
        return new Intent(c, MainActivity.class).setAction(Intent.ACTION_VIEW).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                .setData(adresse("tat", tat + "/" + id)).putExtra(TAT, tat).putExtra(SCHRITT, id);
    }

    static PendingIntent ansicht(Context c, String ansicht) { return PendingIntent.getActivity(c, 0, zurAnsicht(c, ansicht), FEST); }

    static PendingIntent tat(Context c, String tat, String id) { return PendingIntent.getActivity(c, 0, zurTat(c, tat, id), FEST); }

    /** To Signals, without opening the app. marke: the notification it came from, it disappears. */
    static PendingIntent signal(Context c, String aktion, String art, String id, String wo, String marke) {
        return PendingIntent.getBroadcast(c, 0, new Intent(c, Signals.class).setAction(aktion).setData(adresse(aktion, art + "/" + id + "/" + wo + "/" + marke))
                .putExtra(TAT, art).putExtra(SCHRITT, id).putExtra(WO, wo).putExtra(MARKE, marke), FEST);
    }

    private static Uri adresse(String was, String wohin) { return new Uri.Builder().scheme("kairos").authority("app").appendPath(was).appendPath(wohin).build(); }
}
