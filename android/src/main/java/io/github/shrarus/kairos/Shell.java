package io.github.shrarus.kairos;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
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
import android.util.AtomicFile;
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
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.util.ArrayList;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * What the page gets from the app, and nothing more: save a file, share, copy, print, keep the screen on, show a notification, safeguard its own
 * storage. The other half is in res/raw/shell.js. This way the page can read nothing from the phone, only what it stored itself.
 */
final class Shell implements WebViewCompat.WebMessageListener {
    private static final int SPEICHERN = 11, ERLAUBNIS = 12;
    private static final String KANAL = "erinnerungen", GEFRAGT = "gefragt";

    private final Activity app;
    private final ExecutorService nebenher = Executors.newSingleThreadExecutor();
    private JavaScriptReplyProxy leitung;
    private int erlaubnisNr;
    private volatile boolean waehlt;

    Shell(Activity app) {
        this.app = app;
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
            switch (a.getString("was")) {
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
                default: fehler(nr, "Unknown");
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

    private void antworte(int nr, String fehler) {
        app.runOnUiThread(() -> {
            try {
                sende(new JSONObject().put("nr", nr).put("erlaubnis", erlaubnis()).putOpt("fehler", fehler));
            } catch (JSONException e) {
                throw new IllegalStateException(e);
            }
        });
    }

    private void gut(int nr) { antworte(nr, null); }
    private void fehler(int nr, String text) { antworte(nr, text); }

    private void sage(int text) {
        app.runOnUiThread(() -> Toast.makeText(app, text, Toast.LENGTH_LONG).show());
    }

    /* ---- Safeguard the page's storage ---- shell.js says why. The file is in the app's folder, like the storage of the WebView itself,
       and in no backup. */
    private AtomicFile nachschriftDatei() { return new AtomicFile(new File(app.getNoBackupFilesDir(), "nachschrift.json")); }

    private void merke(int nr, String stand) {
        nebenher.execute(() -> {
            AtomicFile datei = nachschriftDatei();
            FileOutputStream aus = null;
            try {
                aus = datei.startWrite();
                aus.write(stand.getBytes(StandardCharsets.UTF_8));
                datei.finishWrite(aus);
                gut(nr);
            } catch (IOException e) {
                if (aus != null) datei.failWrite(aus);
                fehler(nr, "No space left");
            }
        });
    }

    /** The last remembered state or null */
    JSONObject nachschrift() {
        try {
            return new JSONObject(new String(nachschriftDatei().readFully(), StandardCharsets.UTF_8));
        } catch (IOException | JSONException e) {
            return null; // none there yet, or unreadable: then the storage of the WebView applies
        }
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
                    app.startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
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
    private NotificationManager mitteilungen() { return app.getSystemService(NotificationManager.class); }

    String erlaubnis() { return mitteilungen().areNotificationsEnabled() ? "granted" : "default"; }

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
        if (leitung != null) antworte(0, null);
    }

    private void teileMit(String titel, String text, String marke) {
        if (!"granted".equals(erlaubnis())) return;
        mitteilungen().createNotificationChannel(new NotificationChannel(KANAL, app.getString(R.string.erinnerungen), NotificationManager.IMPORTANCE_DEFAULT));
        Intent auf = new Intent(app, MainActivity.class).setAction(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER);
        mitteilungen().notify(marke, 1, new Notification.Builder(app, KANAL).setSmallIcon(R.drawable.zeichen_einfarbig).setColor(app.getColor(R.color.zeichen))
                .setContentTitle(titel).setContentText(text.replace('\n', ' ')).setStyle(new Notification.BigTextStyle().bigText(text)).setAutoCancel(true)
                .setContentIntent(PendingIntent.getActivity(app, 0, auf, PendingIntent.FLAG_IMMUTABLE)).build());
    }

    /** The page reloads or is gone: whatever it left open no longer applies */
    void seiteWeg() {
        leitung = null;
        erlaubnisNr = 0;
        wach(false);
    }

    void ende() {
        seiteWeg();
        nebenher.shutdown();
    }
}
