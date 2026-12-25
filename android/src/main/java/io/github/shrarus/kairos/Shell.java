package io.github.shrarus.kairos;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.Notification;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.CancellationSignal;
import android.os.ParcelFileDescriptor;
import android.print.PageRange;
import android.print.PrintAttributes;
import android.print.PrintDocumentAdapter;
import android.print.PrintManager;
import android.provider.Settings;
import android.util.Base64;
import android.view.WindowManager;
import android.webkit.MimeTypeMap;
import android.webkit.WebView;
import android.widget.Toast;

import androidx.annotation.NonNull;
import androidx.core.content.FileProvider;
import androidx.webkit.JavaScriptReplyProxy;
import androidx.webkit.WebMessageCompat;
import androidx.webkit.WebViewCompat;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.File;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.file.Files;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

/**
 * What the page gets from the app, and nothing more: save a file, share, copy, print, keep the screen on, show a notification, safeguard its own
 * storage, and what is in Phone, Reminders, Running and Widgets. The other half is in res/raw/shell.js. This way the page can read nothing from the phone, only what
 * it stored itself and what somebody shares into Kairos.
 */
final class Shell implements WebViewCompat.WebMessageListener {
    private static final int SPEICHERN = 11, ERLAUBNIS = 12;
    private static final String GEFRAGT = "gefragt";
    /** Tells the page about new ticks if it is alive right now, see tatenDa() */
    private static Runnable sager;

    private final MainActivity app;
    private final Phone telefon;
    private static final String SCHRIFT = "schrift";
    private final ExecutorService nebenher = Executors.newSingleThreadExecutor();
    private Future<JSONObject> vorab;
    private final List<JSONObject> wartet = new ArrayList<>();
    private JavaScriptReplyProxy leitung;
    private int erlaubnisNr;
    private volatile boolean waehlt;

    Shell(MainActivity app, Phone telefon) {
        this.app = app;
        this.telefon = telefon;
        vorab = lies(); // meanwhile the WebView starts, which takes longer than anything else
        sager = () -> app.runOnUiThread(this::sagTaten);
    }

    /** In line behind everything that is still being written */
    private Future<JSONObject> lies() {
        return nebenher.submit(() -> new JSONObject().put("kann", new JSONArray(Phone.kann(app))).putOpt("nachschrift", nachschrift()));
    }

    /** What shell.js gets when the page is built: K */
    JSONObject anfang() {
        Future<JSONObject> v = vorab == null ? lies() : vorab;
        vorab = null;
        try {
            return v.get().put("fassung", BuildConfig.VERSION_NAME).put("erlaubnis", erlaubnis()).put("sparsam", telefon.sparsam());
        } catch (JSONException | ExecutionException e) {
            throw new IllegalStateException(e);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new IllegalStateException(e);
        }
    }

    /** Always only our own page in the main window. The WebView has already checked the address, checking twice does no harm. */
    @Override
    public void onPostMessage(@NonNull WebView web, @NonNull WebMessageCompat post, @NonNull Uri herkunft, boolean haupt, @NonNull JavaScriptReplyProxy zurueck) {
        if (!haupt || !Rules.HERKUNFT.equals(herkunft.toString()) || post.getData() == null) return;
        leitung = zurueck;
        int nr = 0;
        try {
            JSONObject a = new JSONObject(post.getData());
            nr = a.getInt("nr");
            String was = a.getString("was");
            JSONObject d = a.optJSONObject("daten");
            if (d == null) d = new JSONObject();
            switch (was) {
                case "bereit":
                    gut(nr);
                    app.offen(this::raus);
                    sagTaten();
                    break;
                case "da":
                    gut(nr);
                    app.gebaut();
                    break;
                case "merken": merke(nr, a.getString("stand")); break;
                case "speichern": speichere(nr, a.getString("name"), a.getString("daten")); break;
                case "teilen": teile(nr, a.getString("titel"), a.getString("text"), a.getJSONArray("dateien")); break;
                case "kopieren":
                    app.getSystemService(ClipboardManager.class).setPrimaryClip(ClipData.newPlainText("Kairos", a.getString("text")));
                    gut(nr);
                    break;
                case "drucken": drucke(nr, web, a.getString("titel")); break;
                case "wach":
                    wach(a.getBoolean("an"));
                    gut(nr);
                    break;
                case "mitteilen":
                    teileMit(a.getString("titel"), a.getString("text"), a.getString("marke"));
                    gut(nr);
                    break;
                case "erlaubnis": frageErlaubnis(nr); break;
                case "tafel": case "planen": case "lauf": case "getan": case "kurz": draussen(nr, was, d); break;
                default: if (!telefon.tu(was, d, antwort(nr))) fehler(nr, "Unknown");
            }
        } catch (JSONException | RuntimeException e) {
            fehler(nr, "Not possible");
        }
    }

    /* ---- Answers ---- */
    @SuppressLint("RequiresFeature") // MainActivity checks this before registering
    private void sende(JSONObject a) {
        try {
            if (leitung != null) leitung.postMessage(a.toString());
        } catch (RuntimeException e) {
            // The page has been reloaded in the meantime, nobody wants the answer any more
        }
    }

    private void antworte(int nr, String fehler, JSONObject daten) {
        app.runOnUiThread(() -> {
            try {
                sende(new JSONObject().put("nr", nr).put("erlaubnis", erlaubnis()).putOpt("fehler", fehler).putOpt("daten", daten));
            } catch (JSONException e) {
                throw new IllegalStateException(e);
            }
        });
    }

    private void gut(int nr) { antworte(nr, null, null); }
    private void fehler(int nr, String text) { antworte(nr, text, null); }

    /** An answer may come much later. If the page has been reloaded by then, its number belongs to nobody or to somebody else. */
    private Phone.Antwort antwort(int nr) {
        JavaScriptReplyProxy fuer = leitung;
        return daten -> {
            if (leitung == fuer) antworte(nr, daten == null ? "Not possible" : null, daten);
        };
    }

    /* ---- Events ---- What happens in the app and concerns the page: a shared text, a tap on a widget. If the page is still loading or the app lock is closed, they wait. */
    void melde(String name, JSONObject daten) {
        try {
            JSONObject a = new JSONObject().put("nr", 0).put("ereignis", name).put("daten", daten);
            if (name.equals("sparsam") || name.equals("zurueckzug")) sende(a); // only the present counts
            else {
                wartet.add(a);
                if (leitung != null) app.offen(this::raus);
            }
        } catch (JSONException e) {
            throw new IllegalStateException(e);
        }
    }

    private void raus() {
        if (leitung == null) return;
        for (JSONObject a : wartet) sende(a);
        wartet.clear();
    }

    /** Ticks from widgets and notifications. The page confirms each one once it is in the plan, until then it gets the list again and again. */
    private void sagTaten() {
        if (leitung == null) return;
        JSONArray l = Notes.gibTaten(app);
        try {
            if (l.length() > 0) sende(new JSONObject().put("nr", 0).put("ereignis", "tun").put("daten", new JSONObject().put("liste", l)));
        } catch (JSONException e) {
            throw new IllegalStateException(e);
        }
    }

    /** From Signals and QuickTile, on the main thread like everything here */
    static void tatenDa() { if (sager != null) sager.run(); }

    /** The rows in the widgets are as high as the text of the phone is large. Android does not tell the app about a change while it is closed, so it looks when it is opened. */
    void schriftNeu() {
        Context c = app.getApplicationContext();
        float jetzt = app.getResources().getConfiguration().fontScale;
        if (Notes.einst(c).getFloat(SCHRIFT, 1) == jetzt) return;
        Notes.einst(c).edit().putFloat(SCHRIFT, jetzt).apply();
        nebenher.execute(() -> Widgets.alle(c));
    }

    /** What the page leaves for the time without it */
    private void draussen(int nr, String was, JSONObject d) {
        Context c = app.getApplicationContext();
        nebenher.execute(() -> {
            try {
                switch (was) {
                    case "tafel": if (!Notes.schreib(c, Notes.TAFEL, d.toString())) throw new IOException(); break;
                    case "planen": Reminders.plane(c, d.toString()); break;
                    case "lauf": Running.setze(c, d); break;
                    case "kurz": Phone.kurz(c, d.getJSONArray("liste")); break;
                    default: Notes.getan(c, d.getJSONArray("nrn"));
                }
                if (was.equals("tafel")) Reminders.raeume(c);
                if (!was.equals("planen") && !was.equals("kurz")) Widgets.alle(c);
                gut(nr);
                if (was.equals("tafel")) Widgets.vorschau(c);
            } catch (IOException | JSONException | RuntimeException e) {
                fehler(nr, "Not possible");
            }
        });
    }

    private void sage(int text) {
        app.runOnUiThread(() -> Toast.makeText(app, text, Toast.LENGTH_LONG).show());
    }

    /* ---- Safeguard the page's storage ---- shell.js says why. The file is in the app's folder, like the storage of the WebView itself,
       and in no backup. */
    private static final String NACHSCHRIFT = "nachschrift.json";

    private void merke(int nr, String stand) {
        nebenher.execute(() -> {
            if (Notes.schreib(app, NACHSCHRIFT, stand)) gut(nr);
            else fehler(nr, "No space left");
        });
    }

    /** The last remembered state as text or null. The page takes it apart, and only if it needs it: with a large plan that is a good part of the start. */
    private String nachschrift() {
        String s = Notes.text(app, NACHSCHRIFT);
        return s.isEmpty() ? null : s;
    }

    /* ---- Save a file ---- The content waits in the app's cache while the folder is being chosen. So it also survives
       Android ending the app in the meantime. */
    private File ablage() { return new File(app.getCacheDir(), "speichern"); }

    private void speichere(int nr, String name, String daten) {
        if (waehlt) {
            fehler(nr, "A file is already being saved");
            return;
        }
        waehlt = true;
        nebenher.execute(() -> {
            try {
                Files.write(ablage().toPath(), Base64.decode(daten, Base64.DEFAULT));
            } catch (IOException | IllegalArgumentException e) {
                waehlt = false;
                fehler(nr, "No space left");
                sage(R.string.nicht_gespeichert);
                return;
            }
            app.runOnUiThread(() -> {
                String datei = Rules.dateiname(name), typ = MimeTypeMap.getSingleton().getMimeTypeFromExtension(Rules.endung(datei));
                try {
                    app.hole(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                            .setType(typ == null ? "application/octet-stream" : typ).putExtra(Intent.EXTRA_TITLE, datei), SPEICHERN);
                    gut(nr);
                } catch (ActivityNotFoundException e) {
                    waehlt = false;
                    fehler(nr, "No file picker");
                    sage(R.string.keine_app);
                }
            });
        });
    }

    /** true if the result belonged here */
    boolean ergebnis(int nummer, int wie, Intent was) {
        if (nummer != SPEICHERN) return false;
        waehlt = false;
        Uri ziel = wie == Activity.RESULT_OK && was != null ? was.getData() : null;
        File ablage = ablage();
        nebenher.execute(() -> {
            if (ziel != null) {
                boolean da = false;
                try (InputStream ein = Files.newInputStream(ablage.toPath()); OutputStream aus = app.getContentResolver().openOutputStream(ziel, "wt")) {
                    byte[] b = new byte[65536];
                    for (int n; (n = ein.read(b)) > 0; ) aus.write(b, 0, n);
                    aus.flush();
                    da = true;
                } catch (IOException | RuntimeException e) {
                    // The message below says so
                }
                sage(da ? R.string.gespeichert : R.string.nicht_gespeichert);
            }
            ablage.delete();
        });
        return true;
    }

    /* ---- Share ---- */
    private void teile(int nr, String titel, String text, JSONArray dateien) {
        nebenher.execute(() -> {
            try {
                File ordner = new File(app.getCacheDir(), "teilen");
                File[] alt = ordner.listFiles();
                if (alt != null) for (File f : alt) f.delete();
                Files.createDirectories(ordner.toPath());
                ArrayList<Uri> l = new ArrayList<>();
                String typ = "text/plain";
                for (int i = 0; i < dateien.length(); i++) {
                    JSONObject d = dateien.getJSONObject(i);
                    File f = new File(ordner, Rules.dateiname(d.getString("name")));
                    Files.write(f.toPath(), Base64.decode(d.getString("daten"), Base64.DEFAULT));
                    l.add(FileProvider.getUriForFile(app, app.getPackageName() + ".teilen", f));
                    String t = MimeTypeMap.getSingleton().getMimeTypeFromExtension(Rules.endung(f.getName()));
                    typ = dateien.length() > 1 || t == null ? "*/*" : t;
                }
                Intent i = new Intent(l.size() > 1 ? Intent.ACTION_SEND_MULTIPLE : Intent.ACTION_SEND).setType(typ);
                if (!text.isEmpty()) i.putExtra(Intent.EXTRA_TEXT, text);
                if (!titel.isEmpty()) i.putExtra(Intent.EXTRA_SUBJECT, titel);
                if (l.size() == 1) i.putExtra(Intent.EXTRA_STREAM, l.get(0));
                if (l.size() > 1) i.putParcelableArrayListExtra(Intent.EXTRA_STREAM, l);
                if (!l.isEmpty()) {
                    // The read permission covers only these files and only the app that is chosen in the end
                    ClipData c = ClipData.newRawUri(null, l.get(0));
                    for (int k = 1; k < l.size(); k++) c.addItem(new ClipData.Item(l.get(k)));
                    i.setClipData(c);
                    i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                }
                app.runOnUiThread(() -> {
                    app.startActivity(Intent.createChooser(i, null));
                    gut(nr);
                });
            } catch (IOException | JSONException | RuntimeException e) {
                fehler(nr, "Sharing failed");
            }
        });
    }

    /* ---- Print ---- The page keeps its print layout until the print window is closed. The answer tells it so. */
    private void drucke(int nr, WebView web, String titel) {
        String name = titel.isEmpty() ? "Kairos" : titel;
        PrintDocumentAdapter seite = web.createPrintDocumentAdapter(name);
        app.getSystemService(PrintManager.class).print(name, new PrintDocumentAdapter() {
            @Override
            public void onStart() { seite.onStart(); }

            @Override
            public void onLayout(PrintAttributes alt, PrintAttributes neu, CancellationSignal halt, LayoutResultCallback zurueck, Bundle mehr) {
                seite.onLayout(alt, neu, halt, zurueck, mehr);
            }

            @Override
            public void onWrite(PageRange[] seiten, ParcelFileDescriptor ziel, CancellationSignal halt, WriteResultCallback zurueck) {
                seite.onWrite(seiten, ziel, halt, zurueck);
            }

            @Override
            public void onFinish() {
                seite.onFinish();
                gut(nr);
            }
        }, null);
    }

    void wach(boolean an) {
        if (an) app.getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        else app.getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    }

    /* ---- Notifications ---- */
    String erlaubnis() { return Reminders.amt(app).areNotificationsEnabled() ? "granted" : "default"; }

    private void frageErlaubnis(int nr) {
        if ("granted".equals(erlaubnis())) {
            gut(nr);
            return;
        }
        // Android asks at most twice. After that, or if they were turned off, only the settings help.
        boolean gefragt = app.getPreferences(Context.MODE_PRIVATE).getBoolean(GEFRAGT, false);
        if (Build.VERSION.SDK_INT >= 33 && app.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
                && (!gefragt || app.shouldShowRequestPermissionRationale(Manifest.permission.POST_NOTIFICATIONS))) {
            erlaubnisNr = nr;
            app.getPreferences(Context.MODE_PRIVATE).edit().putBoolean(GEFRAGT, true).apply();
            app.requestPermissions(new String[] {Manifest.permission.POST_NOTIFICATIONS}, ERLAUBNIS);
            return;
        }
        gut(nr);
        app.startActivity(new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, app.getPackageName()));
    }

    void erlaubnisDa(int nummer) {
        if (nummer == ERLAUBNIS && erlaubnisNr > 0) gut(erlaubnisNr);
        erlaubnisNr = 0;
    }

    /** Back from the settings: notifications may be on now */
    void wiederDa() {
        if (leitung != null) antworte(0, null, null);
        sagTaten();
    }

    private void teileMit(String titel, String text, String marke) {
        if (!"granted".equals(erlaubnis())) return;
        boolean verdeckt = Lock.verdeckt(app); // the page goes on behind the lock
        String t = verdeckt ? app.getString(R.string.kurz) : titel, x = verdeckt ? app.getString(R.string.wartet) : text;
        Reminders.zeig(app, marke, Reminders.grund(app, Reminders.KANAL).setContentTitle(t).setContentText(x.replace('\n', ' ')).setStyle(new Notification.BigTextStyle().bigText(x))
                .setAutoCancel(true).setContentIntent(Ways.ansicht(app, "")));
    }

    /** The page reloads or is gone: whatever it left open no longer applies */
    void seiteWeg() {
        leitung = null;
        erlaubnisNr = 0;
        wach(false);
    }

    void ende() {
        seiteWeg();
        sager = null;
        nebenher.shutdown();
    }
}
