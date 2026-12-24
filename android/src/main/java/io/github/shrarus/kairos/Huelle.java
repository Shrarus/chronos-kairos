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
 * Was die Seite von der App bekommt, und nicht mehr: Datei speichern, teilen, kopieren, drucken, Bildschirm anlassen, Mitteilung zeigen, den eigenen
 * Speicher absichern. Die andere Hälfte steht in res/raw/huelle.js. Lesen kann die Seite über diesen Weg nichts vom Handy, nur was sie selbst abgelegt hat.
 */
final class Huelle implements WebViewCompat.WebMessageListener {
    private static final int SPEICHERN = 11, ERLAUBNIS = 12;
    private static final String KANAL = "erinnerungen", GEFRAGT = "gefragt";

    private final Activity app;
    private final ExecutorService nebenher = Executors.newSingleThreadExecutor();
    private JavaScriptReplyProxy leitung;
    private int erlaubnisNr;
    private volatile boolean waehlt;

    Huelle(Activity app) {
        this.app = app;
    }

    /** Immer nur die eigene Seite im Hauptfenster. Die Adresse hat die WebView schon geprüft, doppelt schadet nicht. */
    @Override
    public void onPostMessage(@NonNull WebView web, @NonNull WebMessageCompat post, @NonNull Uri herkunft, boolean haupt, @NonNull JavaScriptReplyProxy zurueck) {
        if (!haupt || !Regeln.HERKUNFT.equals(herkunft.toString()) || post.getData() == null) return;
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
                default: fehler(nr, "Unbekannt");
            }
        } catch (JSONException | RuntimeException e) {
            fehler(nr, "Nicht möglich");
        }
    }

    /* ---- Antworten ---- */
    @SuppressLint("RequiresFeature") // MainActivity prüft das vor dem Anmelden
    private void sende(JSONObject a) {
        try {
            if (leitung != null) leitung.postMessage(a.toString());
        } catch (RuntimeException e) {
            // Die Seite ist inzwischen neu geladen, die Antwort will niemand mehr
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

    /* ---- Speicher der Seite absichern ---- Warum, steht in huelle.js. Die Datei liegt im Ordner der App wie der Speicher der WebView selbst
       und in keinem Backup. */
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
                fehler(nr, "Kein Platz");
            }
        });
    }

    /** Der zuletzt gemerkte Stand oder null */
    JSONObject nachschrift() {
        try {
            return new JSONObject(new String(nachschriftDatei().readFully(), StandardCharsets.UTF_8));
        } catch (IOException | JSONException e) {
            return null; // noch keine da, oder unlesbar: Dann gilt der Speicher der WebView
        }
    }

    /* ---- Datei speichern ---- Der Inhalt wartet im Zwischenspeicher der App, während der Ordner gewählt wird. So übersteht er auch,
       dass Android die App währenddessen beendet. */
    private File ablage() { return new File(app.getCacheDir(), "speichern"); }

    private void speichere(int nr, String name, String daten) {
        if (waehlt) {
            fehler(nr, "Es wird schon eine Datei gespeichert");
            return;
        }
        waehlt = true;
        nebenher.execute(() -> {
            try {
                Files.write(ablage().toPath(), Base64.decode(daten, Base64.DEFAULT));
            } catch (IOException | IllegalArgumentException e) {
                waehlt = false;
                fehler(nr, "Kein Platz");
                sage(R.string.nicht_gespeichert);
                return;
            }
            app.runOnUiThread(() -> {
                String datei = Regeln.dateiname(name), typ = MimeTypeMap.getSingleton().getMimeTypeFromExtension(Regeln.endung(datei));
                try {
                    app.startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                            .setType(typ == null ? "application/octet-stream" : typ).putExtra(Intent.EXTRA_TITLE, datei), SPEICHERN);
                    gut(nr);
                } catch (ActivityNotFoundException e) {
                    waehlt = false;
                    fehler(nr, "Keine Dateiauswahl");
                    sage(R.string.keine_app);
                }
            });
        });
    }

    /** true, wenn das Ergebnis hierher gehörte */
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
                    // Die Meldung unten sagt es
                }
                sage(da ? R.string.gespeichert : R.string.nicht_gespeichert);
            }
            ablage.delete();
        });
        return true;
    }

    /* ---- Teilen ---- */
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
                    File f = new File(ordner, Regeln.dateiname(d.getString("name")));
                    Files.write(f.toPath(), Base64.decode(d.getString("daten"), Base64.DEFAULT));
                    l.add(FileProvider.getUriForFile(app, app.getPackageName() + ".teilen", f));
                    String t = MimeTypeMap.getSingleton().getMimeTypeFromExtension(Regeln.endung(f.getName()));
                    typ = dateien.length() > 1 || t == null ? "*/*" : t;
                }
                Intent i = new Intent(l.size() > 1 ? Intent.ACTION_SEND_MULTIPLE : Intent.ACTION_SEND).setType(typ);
                if (!text.isEmpty()) i.putExtra(Intent.EXTRA_TEXT, text);
                if (!titel.isEmpty()) i.putExtra(Intent.EXTRA_SUBJECT, titel);
                if (l.size() == 1) i.putExtra(Intent.EXTRA_STREAM, l.get(0));
                if (l.size() > 1) i.putParcelableArrayListExtra(Intent.EXTRA_STREAM, l);
                if (!l.isEmpty()) {
                    // Das Leserecht gilt nur für diese Dateien und nur für die App, die am Ende gewählt wird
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
                fehler(nr, "Teilen ging nicht");
            }
        });
    }

    /* ---- Drucken ---- Die Seite behält ihr Drucklayout, bis das Druckfenster zu ist. Das erfährt sie über die Antwort. */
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

    /* ---- Mitteilungen ---- */
    private NotificationManager mitteilungen() { return app.getSystemService(NotificationManager.class); }

    String erlaubnis() { return mitteilungen().areNotificationsEnabled() ? "granted" : "default"; }

    private void frageErlaubnis(int nr) {
        if ("granted".equals(erlaubnis())) {
            gut(nr);
            return;
        }
        // Android fragt höchstens zweimal. Danach, oder wenn sie ausgeschaltet wurden, helfen nur die Einstellungen.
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

    /** Zurück aus den Einstellungen: Vielleicht sind Mitteilungen jetzt an */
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

    /** Die Seite lädt neu oder ist fort: Was sie offen gelassen hat, gilt nicht mehr */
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
