package io.github.shrarus.kairos;

import android.content.Context;
import android.content.SharedPreferences;
import android.util.AtomicFile;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

/**
 * What the app knows without the page: a small extract of the plan for widgets and reminders, the running timer, and what has been ticked outside the page
 * and still has to be applied there. The plan itself is only in the page. Small JSON files in the app's own folder, in no backup.
 */
final class Notes {
    static final String TAFEL = "tafel.json", PLAN = "planen.json", LAUF = "lauf.json", TUN = "tun.json", DA = "gemeldet.json";
    private static final int MAX_TATEN = 300;
    /** Handed to the page since this process began. It may already be working on them, so they are no longer taken back quietly. */
    private static final Set<String> gesendet = new HashSet<>();

    private Notes() { }

    private static AtomicFile datei(Context c, String name) { return new AtomicFile(new File(c.getNoBackupFilesDir(), name)); }

    static synchronized String text(Context c, String name) {
        try {
            return new String(datei(c, name).readFully(), StandardCharsets.UTF_8);
        } catch (IOException e) {
            return ""; // none there yet
        }
    }

    /** The content, or an empty object if there is none or it cannot be read */
    static JSONObject lies(Context c, String name) {
        try {
            return new JSONObject(text(c, name));
        } catch (JSONException e) {
            return new JSONObject();
        }
    }

    static synchronized boolean schreib(Context c, String name, String text) {
        AtomicFile d = datei(c, name);
        FileOutputStream aus = null;
        try {
            aus = d.startWrite();
            aus.write(text.getBytes(StandardCharsets.UTF_8));
            d.finishWrite(aus);
            return true;
        } catch (IOException e) {
            if (aus != null) d.failWrite(aus);
            return false;
        }
    }

    static synchronized void weg(Context c, String name) { datei(c, name).delete(); }

    static SharedPreferences einst(Context c) { return c.getSharedPreferences("app", Context.MODE_PRIVATE); }

    /* ==================== What the page still has to apply ==================== */
    static synchronized JSONArray taten(Context c) {
        JSONArray l = lies(c, TUN).optJSONArray("l");
        return l == null ? new JSONArray() : l;
    }

    /**
     * Remembers one tick: fertig, offen, morgen, start or stopp, each with its time, because the page may learn of it only days later.
     * A tick that is taken back before the page has heard of it leaves nothing behind.
     */
    static synchronized void merkTat(Context c, String art, String id, String wo, long wann) {
        try {
            JSONArray alt = taten(c), neu = new JSONArray();
            boolean auf = false;
            for (int i = 0; i < alt.length(); i++) {
                JSONObject a = alt.getJSONObject(i);
                if (id.equals(a.optString("id")) && !gesendet.contains(a.optString("nr")) && gegenteil(a.optString("art"), art)) auf = true;
                else neu.put(a);
            }
            if (!auf) neu.put(new JSONObject().put("nr", UUID.randomUUID().toString().substring(0, 13)).put("art", art).put("id", id)
                    .put("t", wann).put("d", LocalDate.now().toString()).put("wo", wo));
            while (neu.length() > MAX_TATEN) neu.remove(0);
            schreib(c, TUN, new JSONObject().put("l", neu).toString());
        } catch (JSONException e) {
            throw new IllegalStateException(e);
        }
    }

    private static boolean gegenteil(String a, String b) {
        return a.equals("fertig") && b.equals("offen") || a.equals("offen") && b.equals("fertig");
    }

    /** The list for the page, which confirms with getan() */
    static synchronized JSONArray gibTaten(Context c) {
        JSONArray l = taten(c);
        for (int i = 0; i < l.length(); i++) gesendet.add(l.optJSONObject(i).optString("nr"));
        return l;
    }

    static synchronized void getan(Context c, JSONArray nrn) {
        Set<String> weg = new HashSet<>();
        for (int i = 0; i < nrn.length(); i++) weg.add(nrn.optString(i));
        JSONArray alt = taten(c), neu = new JSONArray();
        for (int i = 0; i < alt.length(); i++) if (!weg.contains(alt.optJSONObject(i).optString("nr"))) neu.put(alt.optJSONObject(i));
        gesendet.removeAll(weg);
        if (neu.length() == 0) weg(c, TUN);
        else try {
            schreib(c, TUN, new JSONObject().put("l", neu).toString());
        } catch (JSONException e) {
            throw new IllegalStateException(e);
        }
    }

    /**
     * Step → the last thing that was done with it out here: art is fertig, offen or morgen, d the day on which it happened.
     * Widgets and reminders put this over the extract of the page.
     */
    static Map<String, JSONObject> stand(Context c) {
        Map<String, JSONObject> m = new HashMap<>();
        JSONArray l = taten(c);
        for (int i = 0; i < l.length(); i++) {
            JSONObject a = l.optJSONObject(i);
            if (a != null && !a.optString("art").startsWith("st")) m.put(a.optString("id"), a);
        }
        return m;
    }
}
