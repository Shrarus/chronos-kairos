package io.github.shrarus.kairos;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.SystemClock;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.CookieManager;
import android.webkit.PermissionRequest;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.Toast;
import android.window.OnBackInvokedDispatcher;

import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.webkit.WebViewAssetLoader;
import androidx.webkit.WebViewCompat;
import androidx.webkit.WebViewFeature;

import org.json.JSONException;
import org.json.JSONObject;

import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;

/** Das eine Fenster der App: eine WebView mit der Webseite aus assets/web. Was die Seite darüber hinaus darf, steht in Huelle. */
public final class MainActivity extends Activity {
    private static final int DATEI = 21;
    private static final String ANSICHT = "ansicht";

    private FrameLayout rahmen;
    private WebView web;
    private Huelle huelle;
    private ValueCallback<Uri[]> auswahl;
    private boolean bereit;
    private String spaeter = "";
    private long abgestuerzt = -60_000;

    @Override
    protected void onCreate(Bundle alt) {
        super.onCreate(alt);
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        rahmen = new FrameLayout(this);
        rahmen.setBackgroundColor(Color.BLACK);
        setContentView(rahmen);
        huelle = new Huelle(this);
        if (Build.VERSION.SDK_INT >= 33)
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::zurueck);
        // Beim Wiederherstellen und aus der Liste der letzten Apps käme sonst ein alter Kurzbefehl noch einmal
        boolean neu = alt == null && (getIntent().getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) == 0;
        baue(neu ? ziel(getIntent()) : alt == null ? "" : alt.getString(ANSICHT, ""));
    }

    private static String ziel(Intent i) {
        return Regeln.zielAus(i.getStringExtra(ANSICHT), i.getDataString());
    }

    /* ==================== Seite aufbauen ==================== */
    @SuppressLint({"SetJavaScriptEnabled", "RequiresFeature"})
    private void baue(String ziel) {
        int fassung;
        try {
            fassung = Regeln.webviewFassung(WebSettings.getDefaultUserAgent(this));
            if (fassung < Regeln.WEBVIEW_MIN || !WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT)
                    || !WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) {
                zuAlt();
                return;
            }
            web = new WebView(this);
        } catch (RuntimeException e) { // gar keine WebView da, oder sie wird gerade aktualisiert
            zuAlt();
            return;
        }
        bereit = false;
        raender(fassung >= Regeln.WEBVIEW_RAENDER);

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setGeolocationEnabled(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setUseWideViewPort(true);
        s.setBuiltInZoomControls(true); // zwei Finger vergrößern, wie im Browser
        s.setDisplayZoomControls(false);
        CookieManager.getInstance().setAcceptCookie(false);
        web.setBackgroundColor(Color.BLACK);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        // Sonst bietet das Handy an, die Schlüssel für GitHub und die KI im Google-Konto zu speichern
        web.setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_NO_EXCLUDE_DESCENDANTS);
        web.setWebViewClient(new Seite());
        web.setWebChromeClient(new Fenster());

        Set<String> nurWir = Set.of(Regeln.HERKUNFT);
        WebViewCompat.addWebMessageListener(web, "kairosHuelle", nurWir, huelle);
        WebViewCompat.addDocumentStartJavaScript(web, huelleSkript(), nurWir);

        rahmen.removeAllViews();
        rahmen.addView(web, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        ViewCompat.requestApplyInsets(rahmen);
        web.loadUrl(ziel.isEmpty() ? Regeln.SEITE : Regeln.SEITE + "#" + ziel);
        web.requestFocus();
    }

    private String huelleSkript() {
        try (InputStream ein = getResources().openRawResource(R.raw.huelle)) {
            byte[] b = new byte[ein.available()];
            int n = 0;
            for (int k; n < b.length && (k = ein.read(b, n, b.length - n)) > 0; ) n += k;
            JSONObject k = new JSONObject().put("fassung", BuildConfig.VERSION_NAME).put("erlaubnis", huelle.erlaubnis()).putOpt("nachschrift", huelle.nachschrift());
            return new String(b, 0, n, StandardCharsets.UTF_8).trim() + "(" + k + ")";
        } catch (IOException | JSONException e) {
            throw new IllegalStateException(e);
        }
    }

    /**
     * Die Seite geht bis unter Statusleiste, Kamera und Gestenleiste und hält mit env(safe-area-inset-…) selbst Abstand.
     * Ältere WebViews melden diese Ränder nicht, dort hält der Rahmen den Abstand. Die Tastatur verkleinert die Seite in beiden Fällen,
     * so wie es interactive-widget=resizes-content im Browser tut.
     */
    private void raender(boolean seiteKannEs) {
        int[] arten = {WindowInsetsCompat.Type.statusBars(), WindowInsetsCompat.Type.navigationBars(), WindowInsetsCompat.Type.captionBar(),
                WindowInsetsCompat.Type.displayCutout()};
        ViewCompat.setOnApplyWindowInsetsListener(rahmen, (v, w) -> {
            Insets rand = w.getInsets(WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout());
            int tastatur = w.getInsets(WindowInsetsCompat.Type.ime()).bottom;
            WindowInsetsCompat.Builder b = new WindowInsetsCompat.Builder(w).setInsets(WindowInsetsCompat.Type.ime(), Insets.NONE);
            if (seiteKannEs) v.setPadding(0, 0, 0, tastatur);
            else v.setPadding(rand.left, rand.top, rand.right, Math.max(rand.bottom, tastatur));
            for (int art : arten) {
                Insets i = w.getInsets(art);
                b.setInsets(art, !seiteKannEs ? Insets.NONE : tastatur > 0 ? Insets.of(i.left, i.top, i.right, 0) : i);
            }
            return b.build();
        });
    }

    /* ==================== Was die WebView darf ==================== */
    private final class Seite extends WebViewClient {
        private final WebViewAssetLoader.PathHandler dateien = new WebViewAssetLoader.AssetsPathHandler(MainActivity.this);
        /** Alles unter unserer Adresse kommt aus assets/web. Einen Server dahinter gibt es nicht. */
        private final WebViewAssetLoader lader = new WebViewAssetLoader.Builder().setDomain(Regeln.HOST)
                .addPathHandler("/", pfad -> dateien.handle("web/" + (pfad.isEmpty() ? "index.html" : pfad))).build();

        @Override
        public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
            return lader.shouldInterceptRequest(r.getUrl());
        }

        /** Das Fenster verlässt die eigene Seite nie. Links gehen in den Browser, aber nur nach einem Tippen. */
        @Override
        public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
            String adresse = r.getUrl().toString();
            if (r.isForMainFrame() && Regeln.eigeneSeite(adresse)) return false;
            if (r.hasGesture() && Regeln.nachAussen(adresse)) oeffneAussen(adresse);
            return true;
        }

        @Override
        public void onPageStarted(WebView v, String adresse, android.graphics.Bitmap bild) {
            bereit = false;
            huelle.seiteWeg();
            if (Regeln.eigeneSeite(adresse)) return;
            v.stopLoading();
            v.loadUrl(Regeln.SEITE);
        }

        @Override
        public void onPageFinished(WebView v, String adresse) {
            bereit = true;
            String z = spaeter;
            spaeter = "";
            gehZu(z);
        }

        /** Android hat den Prozess der Seite beendet, meist aus Speichermangel. Ohne diese Antwort stürzt die ganze App ab. */
        @Override
        public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail warum) {
            if (v != web) return true;
            String wo = Regeln.merkbar(v.getUrl());
            boolean schonWieder = SystemClock.elapsedRealtime() - abgestuerzt < 10_000;
            abgestuerzt = SystemClock.elapsedRealtime();
            weg();
            if (schonWieder) zuAlt();
            else baue(wo);
            return true;
        }
    }

    private final class Fenster extends WebChromeClient {
        @Override
        public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> antwort, FileChooserParams wie) {
            if (auswahl != null) auswahl.onReceiveValue(null);
            auswahl = antwort;
            try {
                // Bewusst alle Arten: Sicherungen stehen je nach Handy als json, als Text oder ganz ohne Art im Ordner
                startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*")
                        .putExtra(Intent.EXTRA_ALLOW_MULTIPLE, wie.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE), DATEI);
                return true;
            } catch (ActivityNotFoundException e) {
                auswahl = null;
                Toast.makeText(MainActivity.this, R.string.keine_app, Toast.LENGTH_LONG).show();
                return false;
            }
        }

        /** Kamera, Mikrofon und Ähnliches braucht die Seite nicht */
        @Override
        public void onPermissionRequest(PermissionRequest r) {
            r.deny();
        }
    }

    private void oeffneAussen(String adresse) {
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(adresse)).addCategory(Intent.CATEGORY_BROWSABLE).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        } catch (ActivityNotFoundException | SecurityException e) {
            Toast.makeText(this, R.string.keine_app, Toast.LENGTH_LONG).show();
        }
    }

    /* ==================== Kurzbefehle, Zurück, Ergebnisse ==================== */
    @Override
    protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        gehZu(ziel(i));
    }

    /** ziel stammt immer aus Regeln, enthält also nur Buchstaben, Ziffern, - _ und = */
    private void gehZu(String ziel) {
        if (ziel.isEmpty() || web == null) return;
        if (bereit) web.evaluateJavascript("location.hash='" + ziel + "'", null);
        else spaeter = ziel;
    }

    /** Erst schließt die Seite, was oben liegt (js/start.js), dann geht es zur vorigen Ansicht, dann aus der App. Sie bleibt dabei im Hintergrund offen. */
    private void zurueck() {
        if (web == null) {
            finish();
            return;
        }
        WebView v = web;
        boolean[] fertig = {false};
        Runnable weiter = () -> {
            if (fertig[0] || v != web) return;
            fertig[0] = true;
            if (v.canGoBack()) v.goBack();
            else moveTaskToBack(true);
        };
        v.evaluateJavascript("typeof P==='object'&&!!P.zurueck&&P.zurueck()", r -> {
            if ("true".equals(r)) fertig[0] = true;
            else weiter.run();
        });
        v.postDelayed(weiter, 600); // falls die Seite nicht antwortet
    }

    @Override
    @SuppressLint("GestureBackNavigation") // nur bis Android 12, danach gilt der Aufruf in onCreate
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        zurueck();
    }

    @Override
    protected void onActivityResult(int nummer, int wie, Intent was) {
        super.onActivityResult(nummer, wie, was);
        if (huelle.ergebnis(nummer, wie, was) || nummer != DATEI || auswahl == null) return;
        List<Uri> l = new ArrayList<>();
        if (wie == RESULT_OK && was != null) {
            if (was.getClipData() != null) for (int i = 0; i < was.getClipData().getItemCount(); i++) l.add(was.getClipData().getItemAt(i).getUri());
            else l.add(was.getData());
        }
        // Eine fremde Dateiauswahl könnte sonst auf Dateien der App selbst zeigen
        l.removeIf(u -> u == null || !"content".equals(u.getScheme()) || String.valueOf(u.getAuthority()).startsWith(getPackageName()));
        auswahl.onReceiveValue(l.isEmpty() ? null : l.toArray(new Uri[0]));
        auswahl = null;
    }

    @Override
    public void onRequestPermissionsResult(int nummer, String[] rechte, int[] antworten) {
        super.onRequestPermissionsResult(nummer, rechte, antworten);
        huelle.erlaubnisDa(nummer);
    }

    @Override
    protected void onSaveInstanceState(Bundle b) {
        super.onSaveInstanceState(b);
        if (web != null) b.putString(ANSICHT, Regeln.merkbar(web.getUrl()));
    }

    @Override
    protected void onResume() {
        super.onResume();
        huelle.wiederDa();
    }

    @Override
    protected void onDestroy() {
        huelle.ende();
        weg();
        super.onDestroy();
    }

    private void weg() {
        if (web == null) return;
        rahmen.removeView(web);
        web.destroy();
        web = null;
    }

    /* ==================== Hinweis statt Seite ==================== */
    private void zuAlt() {
        ViewCompat.setOnApplyWindowInsetsListener(rahmen, null);
        int m = Math.round(24 * getResources().getDisplayMetrics().density);
        LinearLayout l = new LinearLayout(this);
        l.setOrientation(LinearLayout.VERTICAL);
        l.setPadding(m, 3 * m, m, 3 * m);
        l.addView(text(R.string.alt_titel, 22, R.color.text));
        l.addView(text(R.string.alt_text, 16, R.color.leise));
        l.addView(knopf(R.string.alt_knopf, v -> oeffneAussen("https://play.google.com/store/apps/details?id=com.google.android.webview")));
        l.addView(knopf(R.string.nochmal, v -> baue("")));
        ScrollView r = new ScrollView(this);
        r.addView(l);
        rahmen.removeAllViews();
        rahmen.setPadding(0, 0, 0, 0);
        rahmen.addView(r);
    }

    private TextView text(int was, int gross, int farbe) {
        TextView t = new TextView(this);
        t.setText(was);
        t.setTextSize(gross);
        t.setTextColor(getColor(farbe));
        t.setPadding(0, 0, 0, Math.round(16 * getResources().getDisplayMetrics().density));
        return t;
    }

    private Button knopf(int was, View.OnClickListener tu) {
        Button b = new Button(this);
        b.setText(was);
        b.setAllCaps(false);
        b.setGravity(Gravity.CENTER);
        b.setOnClickListener(tu);
        return b;
    }
}
