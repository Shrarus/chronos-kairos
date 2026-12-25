package io.github.shrarus.kairos;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.KeyguardManager;
import android.content.Context;
import android.content.Intent;
import android.hardware.biometrics.BiometricManager;
import android.hardware.biometrics.BiometricPrompt;
import android.os.Build;
import android.os.CancellationSignal;
import android.os.SystemClock;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

import java.util.function.Consumer;

/**
 * App lock: fingerprint, face or the code of the phone. It keeps out whoever has the unlocked phone in hand for a moment. It does not encrypt the plan, Android does
 * that with the whole storage. The keys stay in the phone's own lock, Kairos learns only yes or no.
 * Without a screen lock on the phone there is nothing to ask for, so nobody is locked out then.
 */
final class Lock {
    static final int NUMMER = 14;
    private static final String AN = "sperre", NACH = "sperre_nach", ZEIGE = "sperre_zeige";
    /** The question of older phones is a window of its own. Whoever comes back from it, or from turning the phone, has not been away. */
    private static final long GNADE = 1500, UNTERWEGS = 600_000;
    /** They hold for the process: if Android ends it, the next start asks again */
    private static boolean offen;
    private static long weggang;

    private final Activity app;
    private final FrameLayout rahmen;
    private final Runnable danach;
    private View davor;
    private Consumer<Boolean> wartet;
    private boolean unterwegs;
    private int grund;

    /** danach: called as soon as the page may be seen again */
    Lock(Activity app, FrameLayout rahmen, Runnable danach) {
        this.app = app;
        this.rahmen = rahmen;
        this.danach = danach;
        verbirg();
    }

    static boolean gesichert(Context c) { return c.getSystemService(KeyguardManager.class).isDeviceSecure(); }

    static boolean an(Context c) { return Notes.einst(c).getBoolean(AN, false) && gesichert(c); }

    /** Titles of steps do not belong in widgets and notifications while the app is locked, unless the person wants it that way */
    static boolean verdeckt(Context c) { return an(c) && !Notes.einst(c).getBoolean(ZEIGE, false); }

    boolean zu() { return davor != null; }

    /** The color of the closed lock, for the strips behind the bars of the phone */
    int grund() { return grund; }

    /** The app itself opens a window that comes back with a result, for example to choose a file */
    void kurzWeg() { unterwegs = true; }

    void start() {
        long fort = weggang == 0 ? 0 : SystemClock.elapsedRealtime() - weggang;
        boolean eigen = unterwegs && fort < UNTERWEGS;
        unterwegs = false;
        if (zu()) {
            if (!an(app)) auf(); // the screen lock has been removed in the meantime
            return;
        }
        if (an(app) && (!offen || !eigen && fort > Math.max(GNADE, Notes.einst(app).getInt(NACH, 0) * 60_000L))) schliesse();
        else offen = true;
        weggang = 0;
    }

    void stopp() { if (!zu() && offen) weggang = SystemClock.elapsedRealtime(); }

    /** Asks by itself once. Whoever cancels gets the button, otherwise the question would come again and again. */
    void frage() { if (zu() && wartet == null && davor.getTag() == null) entsperre(); }

    private void entsperre() {
        davor.setTag(true);
        pruefe(ja -> { if (ja) auf(); });
    }

    /** Sign, one sentence and the main button on the ground of the look. It scrolls, so that the button can also be reached in a small split window. */
    private void schliesse() {
        offen = false;
        Board farben = Board.farbig(app);
        grund = farben.grund;
        int m = Math.round(16 * app.getResources().getDisplayMetrics().density);
        LinearLayout l = new LinearLayout(app);
        l.setOrientation(LinearLayout.VERTICAL);
        l.setGravity(Gravity.CENTER);
        l.setPadding(m, m, m, 3 * m); // a little above the middle it looks centered
        ImageView bild = new ImageView(app);
        bild.setImageResource(Knopf.arkan(app) ? R.drawable.zeichen : R.drawable.zeichen_einfarbig);
        if (!Knopf.arkan(app)) bild.setColorFilter(farben.zeichen);
        bild.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO);
        l.addView(bild, new LinearLayout.LayoutParams(10 * m, 10 * m));
        TextView t = new TextView(app);
        t.setText(R.string.gesperrt);
        t.setTextSize(20);
        t.setGravity(Gravity.CENTER);
        t.setTextColor(farben.text);
        t.setPadding(0, m / 2, 0, 2 * m);
        l.addView(t, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT));
        l.addView(Knopf.bau(app, R.string.entsperren, farben, v -> entsperre()), new LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT));
        ScrollView r = new ScrollView(app);
        r.setFillViewport(true);
        r.setFocusable(false); // otherwise Android lays its gray veil for the keyboard focus over the whole screen after a key
        r.setBackgroundColor(grund);
        r.addView(l);
        for (int i = 0; i < rahmen.getChildCount(); i++) rahmen.getChildAt(i).setVisibility(View.INVISIBLE);
        rahmen.addView(r, new FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));
        davor = r;
    }

    private void auf() {
        offen = true;
        weggang = SystemClock.elapsedRealtime(); // the question of the phone may still lie in front, then onStart comes only after this
        if (davor == null) return;
        rahmen.removeView(davor);
        davor = null;
        for (int i = 0; i < rahmen.getChildCount(); i++) rahmen.getChildAt(i).setVisibility(View.VISIBLE);
        danach.run();
    }

    /** The page has been built anew while the lock is closed: it goes behind it */
    void wiederDavor() {
        if (davor == null) return;
        if (davor.getParent() != null) rahmen.removeView(davor);
        for (int i = 0; i < rahmen.getChildCount(); i++) rahmen.getChildAt(i).setVisibility(View.INVISIBLE);
        rahmen.addView(davor);
    }

    /** Turning it on and off needs the same proof as opening. Answers whether it is on now and why not: ohne = no screen lock, nein = not confirmed */
    void stelle(boolean an, int nach, boolean zeige, Consumer<String> antwort) {
        boolean vorher = an(app);
        if (an && !gesichert(app)) {
            Notes.einst(app).edit().putBoolean(AN, false).apply();
            verbirg();
            antwort.accept("ohne");
        } else if (an == vorher) {
            merke(an, nach, zeige);
            antwort.accept("");
        } else pruefe(ja -> {
            if (ja) merke(an, nach, zeige);
            antwort.accept(ja ? "" : "nein");
        });
    }

    private void merke(boolean an, int nach, boolean zeige) {
        Notes.einst(app).edit().putBoolean(AN, an).putInt(NACH, Math.max(0, Math.min(60, nach))).putBoolean(ZEIGE, zeige).apply();
        offen = true;
        verbirg();
    }

    /** In the list of recent apps there is only an empty card. Before Android 13 that works only together with a ban on screenshots. */
    private void verbirg() {
        boolean an = an(app);
        if (Build.VERSION.SDK_INT >= 33) app.setRecentsScreenshotEnabled(!an);
        else if (an) app.getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
        else app.getWindow().clearFlags(WindowManager.LayoutParams.FLAG_SECURE);
    }

    @SuppressLint("MissingPermission") // USE_BIOMETRIC is in the manifest
    @SuppressWarnings("deprecation") // the window of KeyguardManager is only for Android 8 to 10
    private void pruefe(Consumer<Boolean> dann) {
        if (wartet != null) {
            dann.accept(false);
            return;
        }
        wartet = dann;
        if (Build.VERSION.SDK_INT >= 30) {
            new BiometricPrompt.Builder(app).setTitle(app.getString(R.string.entsperren_titel))
                    .setAllowedAuthenticators(BiometricManager.Authenticators.BIOMETRIC_WEAK | BiometricManager.Authenticators.DEVICE_CREDENTIAL).build()
                    .authenticate(new CancellationSignal(), app.getMainExecutor(), new BiometricPrompt.AuthenticationCallback() {
                        @Override
                        public void onAuthenticationSucceeded(BiometricPrompt.AuthenticationResult r) { fertig(true); }

                        @Override
                        public void onAuthenticationError(int warum, CharSequence text) { fertig(false); }
                    });
            return;
        }
        Intent i = app.getSystemService(KeyguardManager.class).createConfirmDeviceCredentialIntent(app.getString(R.string.entsperren_titel), null);
        if (i == null) fertig(true); // no screen lock any more
        else app.startActivityForResult(i, NUMMER);
    }

    /** From onActivityResult, for phones before Android 11 */
    void ergebnis(boolean ja) { fertig(ja); }

    private void fertig(boolean ja) {
        Consumer<Boolean> f = wartet;
        wartet = null;
        if (f != null) f.accept(ja);
    }
}
