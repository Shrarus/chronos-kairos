package io.github.shrarus.kairos;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.res.Configuration;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.ColorFilter;
import android.graphics.Paint;
import android.graphics.PixelFormat;
import android.graphics.Rect;
import android.graphics.drawable.Drawable;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.SystemClock;
import android.view.View;
import android.view.ViewGroup;
import android.view.ViewTreeObserver;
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
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.Toast;
import android.window.BackEvent;
import android.window.OnBackAnimationCallback;
import android.window.OnBackInvokedCallback;
import android.window.OnBackInvokedDispatcher;

import androidx.annotation.NonNull;
import androidx.annotation.RequiresApi;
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

/** The one window of the app: a WebView with the web page from assets/web. What else the page may do is in Shell and Phone. */
public final class MainActivity extends Activity {
    private static final int DATEI = 21;
    private static final String ANSICHT = "ansicht";

    private static final String OBEN = "rand_oben", UNTEN = "rand_unten", GRUND = "rand_grund";
    /** So long at most the start picture stays while the page is being built */
    private static final long GEDULD = 3000;

    private FrameLayout rahmen;
    private WebView web;
    private Shell huelle;
    private Phone telefon;
    private Lock sperre;
    private final Rand rand = new Rand();
    private final List<Runnable> nachDemOeffnen = new ArrayList<>();
    private ValueCallback<Uri[]> auswahl;
    private boolean bereit, zeigt;
    private String spaeter = "";
    private long abgestuerzt = -60_000;

    @Override
    protected void onCreate(Bundle alt) {
        super.onCreate(alt);
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        if (Build.VERSION.SDK_INT >= 29) getWindow().setNavigationBarContrastEnforced(false); // the strip behind it has the color of the page
        rahmen = new FrameLayout(this);
        SharedPreferences p = Notes.einst(this);
        rand.setz(p.getInt(OBEN, Color.BLACK), p.getInt(UNTEN, Color.BLACK), p.getInt(GRUND, Color.BLACK));
        rahmen.setBackground(rand);
        setContentView(rahmen);
        warte();
        telefon = new Phone(this);
        huelle = new Shell(this, telefon);
        sperre = new Lock(this, rahmen, this::geoeffnet);
        stelleZurueck();
        // Otherwise an old shortcut would come again when restoring and from the list of recent apps
        boolean neu = alt == null && (getIntent().getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) == 0;
        baue(neu ? nimm(getIntent()) : alt == null ? "" : alt.getString(ANSICHT, ""));
    }

    /**
     * What an intent wants. Anybody can send one, so nothing in it is believed: a view must be known, a text becomes plain text and only ever lands in the
     * field for a new entry, where the person sees it before anything is saved.
     * Returns the view, everything else goes to the page as an event.
     */
    private String nimm(Intent i) {
        try {
            String was = String.valueOf(i.getAction());
            if (was.equals(Intent.ACTION_SEND) || was.equals(Intent.ACTION_PROCESS_TEXT)) {
                String text = was.equals(Intent.ACTION_SEND) ? Rules.hinein(i.getCharSequenceExtra(Intent.EXTRA_SUBJECT), i.getCharSequenceExtra(Intent.EXTRA_TEXT))
                        : Rules.hinein(null, i.getCharSequenceExtra(Intent.EXTRA_PROCESS_TEXT));
                if (text.isEmpty()) Toast.makeText(this, R.string.kein_text, Toast.LENGTH_LONG).show();
                else huelle.melde("hinein", new JSONObject().put("text", text));
                return "";
            }
            String id = i.getStringExtra(Ways.SCHRITT), tat = Rules.tatAus(i.getStringExtra(Ways.TAT), id);
            if (tat.isEmpty()) return Rules.zielAus(i.getStringExtra(Ways.ANSICHT), i.getDataString(), Phone.kurzwege(this));
            huelle.melde("auf", new JSONObject().put("was", tat).put("id", Rules.istSchritt(id) ? id : ""));
        } catch (JSONException | RuntimeException e) {
            // Extras that cannot be read: then the app simply opens
        }
        return "";
    }

    Lock sperre() { return sperre; }

    /** Now or as soon as the app lock is open */
    void offen(Runnable was) {
        if (sperre.zu()) nachDemOeffnen.add(was);
        else was.run();
    }

    private void geoeffnet() {
        List<Runnable> l = new ArrayList<>(nachDemOeffnen);
        nachDemOeffnen.clear();
        for (Runnable r : l) r.run();
        stelleZurueck();
        if (web != null) web.requestFocus();
    }

    /** Opens a window of the phone that comes back with a result. The app lock does not count that as going away. */
    void hole(Intent i, int nummer) {
        startActivityForResult(i, nummer);
        sperre.kurzWeg();
    }

    /* ==================== Start picture ==================== */
    /** The start picture stays until the page is built. Without this there would be a black screen in between, with a large plan for a second. */
    private void warte() {
        rahmen.getViewTreeObserver().addOnPreDrawListener(new ViewTreeObserver.OnPreDrawListener() {
            @Override
            public boolean onPreDraw() {
                if (!zeigt) return false;
                rahmen.getViewTreeObserver().removeOnPreDrawListener(this);
                return true;
            }
        });
        rahmen.postDelayed(this::zeige, GEDULD);
    }

    /** From here on there is something to see: the page, the app lock or the notice that the WebView is too old */
    private void zeige() {
        zeigt = true;
        rahmen.invalidate();
    }

    /** The page has built its view */
    void gebaut() {
        zeige();
        reportFullyDrawn(); // so the start time can be read off the phone
    }

    /* ==================== Build the page ==================== */
    @SuppressLint({"SetJavaScriptEnabled", "RequiresFeature"})
    private void baue(String ziel) {
        seiteOffen = true;
        int fassung;
        try {
            fassung = Rules.webviewFassung(WebSettings.getDefaultUserAgent(this));
            if (fassung < Rules.WEBVIEW_MIN || !WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT)
                    || !WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) {
                zuAlt();
                return;
            }
            web = new WebView(this);
        } catch (RuntimeException e) { // there is no WebView at all, or it is being updated right now
            zuAlt();
            return;
        }
        bereit = false;
        raender();

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setGeolocationEnabled(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setUseWideViewPort(true);
        s.setBuiltInZoomControls(true); // two fingers zoom in, as in the browser
        s.setDisplayZoomControls(false);
        // Android raises every letter to 8 pixels before it enlarges the text. Labels that the page keeps small for large text would double.
        s.setMinimumFontSize(1);
        s.setMinimumLogicalFontSize(1);
        CookieManager.getInstance().setAcceptCookie(false);
        web.setBackgroundColor(Color.BLACK);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        // Otherwise the phone offers to save the keys for GitHub and the AI in the Google account
        web.setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_NO_EXCLUDE_DESCENDANTS);
        web.setWebViewClient(new Seite());
        web.setWebChromeClient(new Fenster());

        Set<String> nurWir = Set.of(Rules.HERKUNFT);
        WebViewCompat.addWebMessageListener(web, "kairosHuelle", nurWir, huelle);
        WebViewCompat.addDocumentStartJavaScript(web, huelleSkript(), nurWir);

        rahmen.removeAllViews();
        rahmen.addView(web, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        ViewCompat.requestApplyInsets(rahmen);
        web.loadUrl(ziel.isEmpty() ? Rules.SEITE : Rules.SEITE + "#" + ziel);
        if (sperre.zu()) sperre.wiederDavor();
        else web.requestFocus();
        stelleZurueck();
    }

    private String huelleSkript() {
        try (InputStream ein = getResources().openRawResource(R.raw.shell)) {
            byte[] b = new byte[ein.available()];
            int n = 0;
            for (int k; n < b.length && (k = ein.read(b, n, b.length - n)) > 0; ) n += k;
            return new String(b, 0, n, StandardCharsets.UTF_8).trim() + "(" + huelle.anfang() + ")";
        } catch (IOException e) {
            throw new IllegalStateException(e);
        }
    }

    /**
     * The frame keeps the distance to the status bar, camera and gesture bar, the same for every WebView. Since version 144 the page could do this
     * itself with env(safe-area-inset-…), but then its dialogs would lie under the status bar in portrait mode. So it learns nothing about the insets.
     * Nobody sees a difference: the frame paints the strips in the colors that the page has at these edges (Rand). The keyboard makes the page smaller, just as
     * interactive-widget=resizes-content does in the browser. In full screen the bars are gone and with them the distance, only the camera keeps its own.
     */
    private void raender() {
        int[] arten = {WindowInsetsCompat.Type.statusBars(), WindowInsetsCompat.Type.navigationBars(), WindowInsetsCompat.Type.captionBar(),
                WindowInsetsCompat.Type.displayCutout(), WindowInsetsCompat.Type.ime()};
        ViewCompat.setOnApplyWindowInsetsListener(rahmen, (v, w) -> {
            Insets r = w.getInsets(WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout());
            v.setPadding(r.left, r.top, r.right, Math.max(r.bottom, w.getInsets(WindowInsetsCompat.Type.ime()).bottom));
            rand.lege(r.top, r.bottom);
            WindowInsetsCompat.Builder b = new WindowInsetsCompat.Builder(w).setDisplayCutout(null);
            for (int art : arten) b.setInsets(art, Insets.NONE);
            return b.build();
        });
    }

    /** Paints the strips behind status bar and gesture bar, everything else in the ground color. In front of the page the lock has only one color. */
    private final class Rand extends Drawable {
        private final Paint p = new Paint();
        private int oben, unten, grund, hoeheOben, hoeheUnten;

        void setz(int oben, int unten, int grund) {
            this.oben = oben;
            this.unten = unten;
            this.grund = grund;
            invalidateSelf();
        }

        void lege(int oben, int unten) {
            hoeheOben = oben;
            hoeheUnten = unten;
            invalidateSelf();
        }

        @Override
        public void draw(@NonNull Canvas c) {
            Rect r = getBounds();
            boolean zu = sperre != null && sperre.zu();
            streifen(c, r, r.top, r.bottom, zu ? sperre.grund() : grund);
            if (zu) return;
            streifen(c, r, r.top, r.top + hoeheOben, oben);
            streifen(c, r, r.bottom - hoeheUnten, r.bottom, unten);
        }

        private void streifen(Canvas c, Rect r, int von, int bis, int farbe) {
            p.setColor(farbe);
            c.drawRect(r.left, von, r.right, bis, p);
        }

        @Override
        public void setAlpha(int a) { }

        @Override
        public void setColorFilter(ColorFilter f) { }

        @Override
        @SuppressWarnings("deprecation") // still abstract
        public int getOpacity() { return PixelFormat.OPAQUE; }
    }

    /** The colors of the look for the edges, also for the next start, and for the start picture from Android 12 on */
    void faerbe(String oben, String unten, String grund, String look) {
        int g = Rules.farbe(grund, Color.BLACK), o = Rules.farbe(oben, g), u = Rules.farbe(unten, g);
        SharedPreferences p = Notes.einst(this);
        if (Build.VERSION.SDK_INT >= 31 && !look.equals(p.getString("look", "")))
            getSplashScreen().setSplashScreenTheme(look.equals("nacht") ? R.style.Kairos_Nacht : look.equals("stadt") ? R.style.Kairos_Stadt : R.style.Kairos);
        p.edit().putInt(OBEN, o).putInt(UNTEN, u).putInt(GRUND, g).putString("look", look).apply();
        rand.setz(o, u, g);
        if (web != null) web.setBackgroundColor(g);
    }

    /* ==================== What the WebView may do ==================== */
    private final class Seite extends WebViewClient {
        private final WebViewAssetLoader.PathHandler dateien = new WebViewAssetLoader.AssetsPathHandler(MainActivity.this);
        /** Everything under our address comes from assets/web. There is no server behind it. */
        private final WebViewAssetLoader lader = new WebViewAssetLoader.Builder().setDomain(Rules.HOST)
                .addPathHandler("/", pfad -> dateien.handle("web/" + (pfad.isEmpty() ? "index.html" : pfad))).build();

        @Override
        public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
            return lader.shouldInterceptRequest(r.getUrl());
        }

        /** The window never leaves its own page. Links go to the browser, but only after a tap. */
        @Override
        public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
            String adresse = r.getUrl().toString();
            if (r.isForMainFrame() && Rules.eigeneSeite(adresse)) return false;
            if (r.hasGesture() && Rules.nachAussen(adresse)) oeffneAussen(adresse);
            return true;
        }

        @Override
        public void onPageStarted(WebView v, String adresse, android.graphics.Bitmap bild) {
            bereit = false;
            huelle.seiteWeg();
            telefon.seiteWeg();
            hatOffen(true);
            if (Rules.eigeneSeite(adresse)) return;
            v.stopLoading();
            v.loadUrl(Rules.SEITE);
        }

        @Override
        public void onPageFinished(WebView v, String adresse) {
            bereit = true;
            String z = spaeter;
            spaeter = "";
            gehZu(z);
        }

        @Override
        public void doUpdateVisitedHistory(WebView v, String adresse, boolean nochmal) { stelleZurueck(); }

        /** Android has ended the page's process, usually because memory ran low. Without this answer the whole app crashes. */
        @Override
        public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail warum) {
            if (v != web) return true;
            String wo = Rules.merkbar(v.getUrl());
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
                // All types on purpose: depending on the phone, backups are in the folder as json, as text or without any type
                hole(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*")
                        .putExtra(Intent.EXTRA_ALLOW_MULTIPLE, wie.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE), DATEI);
                return true;
            } catch (ActivityNotFoundException e) {
                auswahl = null;
                Toast.makeText(MainActivity.this, R.string.keine_app, Toast.LENGTH_LONG).show();
                return false;
            }
        }

        /** The page needs no camera, microphone or the like */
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

    /* ==================== Shortcuts, back, results ==================== */
    @Override
    protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        gehZu(nimm(i));
    }

    /** ziel always comes from Rules, so it only contains letters, digits, - _ and = */
    private void gehZu(String ziel) {
        if (ziel.isEmpty() || web == null) return;
        if (bereit) web.evaluateJavascript("location.hash='" + ziel + "'", null);
        else spaeter = ziel;
    }

    /* From Android 13 on the phone wants to know beforehand whether the app needs the back gesture. If it does not, the home screen already shows behind the app while the finger is still pulling. */
    private Object rueck;
    private boolean seiteOffen = true;

    /** The page says whether something is open in it that Back would close */
    void hatOffen(boolean an) {
        seiteOffen = an;
        stelleZurueck();
    }

    private void stelleZurueck() {
        if (Build.VERSION.SDK_INT < 33) return;
        boolean soll = web != null && !sperre.zu() && (seiteOffen || web.canGoBack());
        if (soll == (rueck != null)) return;
        if (soll) {
            OnBackInvokedCallback r = Build.VERSION.SDK_INT >= 34 ? new Zug() : this::zurueck;
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT, r);
            rueck = r;
        } else {
            getOnBackInvokedDispatcher().unregisterOnBackInvokedCallback((OnBackInvokedCallback) rueck);
            rueck = null;
        }
    }

    /** The page learns how far the finger has pulled, so that the sheet on top can follow it */
    @RequiresApi(34)
    private final class Zug implements OnBackAnimationCallback {
        private void sage(double weg, boolean links) {
            try {
                huelle.melde("zurueckzug", new JSONObject().put("weg", Math.round(weg * 1000) / 1000.).put("links", links));
            } catch (JSONException e) {
                throw new IllegalStateException(e);
            }
        }

        @Override
        public void onBackStarted(@NonNull BackEvent e) { sage(0, e.getSwipeEdge() == BackEvent.EDGE_LEFT); }

        @Override
        public void onBackProgressed(@NonNull BackEvent e) { sage(e.getProgress(), e.getSwipeEdge() == BackEvent.EDGE_LEFT); }

        @Override
        public void onBackCancelled() { sage(-1, true); }

        @Override
        public void onBackInvoked() { zurueck(); }
    }

    /** First the page closes whatever is on top (js/start.js), then it goes to the previous view, then out of the app. The app stays open in the background. */
    private void zurueck() {
        if (web == null) {
            finish();
            return;
        }
        if (sperre.zu()) {
            moveTaskToBack(true);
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
        v.postDelayed(weiter, 600); // in case the page does not answer
    }

    @Override
    @SuppressLint("GestureBackNavigation") // only up to Android 12, after that the call in onCreate applies
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        zurueck();
    }

    @Override
    protected void onActivityResult(int nummer, int wie, Intent was) {
        super.onActivityResult(nummer, wie, was);
        if (nummer == Lock.NUMMER) sperre.ergebnis(wie == RESULT_OK);
        if (nummer == Phone.SPRICH) telefon.gesprochen(wie == RESULT_OK ? was : null);
        if (huelle.ergebnis(nummer, wie, was) || nummer != DATEI || auswahl == null) return;
        List<Uri> l = new ArrayList<>();
        if (wie == RESULT_OK && was != null) {
            if (was.getClipData() != null) for (int i = 0; i < was.getClipData().getItemCount(); i++) l.add(was.getClipData().getItemAt(i).getUri());
            else l.add(was.getData());
        }
        // Otherwise a third-party file picker could point to files of the app itself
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
        if (web != null) b.putString(ANSICHT, Rules.merkbar(web.getUrl()));
    }

    @Override
    protected void onStart() {
        super.onStart();
        sperre.start();
        stelleZurueck();
        if (sperre.zu()) zeige();
        huelle.schriftNeu();
        telefon.start(an -> {
            try {
                huelle.melde("sparsam", new JSONObject().put("an", an));
            } catch (JSONException e) {
                throw new IllegalStateException(e);
            }
        });
    }

    @Override
    protected void onResume() {
        super.onResume();
        huelle.wiederDa();
        sperre.frage();
    }

    @Override
    protected void onStop() {
        telefon.stopp();
        sperre.stopp();
        super.onStop();
    }

    /** Larger text in the settings of the phone applies at once, without building the page anew */
    @Override
    public void onConfigurationChanged(@NonNull Configuration k) {
        super.onConfigurationChanged(k);
        if (web != null) web.getSettings().setTextZoom(Math.round(100 * k.fontScale));
        huelle.schriftNeu();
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

    /* ==================== Notice instead of the page ==================== */
    private void zuAlt() {
        stelleZurueck();
        zeige();
        ViewCompat.setOnApplyWindowInsetsListener(rahmen, null);
        int m = Math.round(24 * getResources().getDisplayMetrics().density);
        LinearLayout l = new LinearLayout(this);
        l.setOrientation(LinearLayout.VERTICAL);
        l.setPadding(m, 3 * m, m, 3 * m);
        l.addView(text(R.string.alt_titel, 22, R.color.text));
        l.addView(text(R.string.alt_text, 16, R.color.leise));
        Board farben = Board.farbig(this);
        LinearLayout.LayoutParams wo = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        wo.bottomMargin = m / 2;
        l.addView(Knopf.bau(this, R.string.alt_knopf, farben, v -> oeffneAussen("https://play.google.com/store/apps/details?id=com.google.android.webview")), wo);
        l.addView(Knopf.bau(this, R.string.nochmal, farben, v -> baue("")), wo);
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
}
