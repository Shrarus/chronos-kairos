package io.github.shrarus.kairos;

import android.content.Context;
import android.content.Intent;
import android.media.AudioAttributes;
import android.media.AudioFocusRequest;
import android.media.AudioManager;
import android.os.Handler;
import android.os.Looper;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;

import java.util.List;
import java.util.Locale;
import java.util.function.Consumer;

/** Reads a text aloud with the voice of the phone. Only while the app is visible: Android 17 no longer lets anyone begin in the background, and nobody expects it either. */
final class Voice {
    private static final AudioAttributes ART = new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA)
            .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build();

    private final Context c;
    private final Handler haupt = new Handler(Looper.getMainLooper());
    private TextToSpeech stimme;
    private AudioFocusRequest fokus;
    private Consumer<Boolean> fertig;
    /** Every reading has its own number, so that a late message of the last one does not end the next */
    private int lauf;

    Voice(Context c) { this.c = c.getApplicationContext(); }

    static boolean da(Context c) {
        return !c.getPackageManager().queryIntentServices(new Intent(TextToSpeech.Engine.INTENT_ACTION_TTS_SERVICE), 0).isEmpty();
    }

    /** ende gets true if it was read to the end, false if somebody stopped it, null if the phone has no voice for it */
    void lies(String text, String sprache, Consumer<Boolean> ende) {
        still();
        List<String> stuecke = Rules.stuecke(text, 600);
        if (stuecke.isEmpty()) {
            ende.accept(true);
            return;
        }
        fertig = ende;
        int nr = ++lauf;
        stimme = new TextToSpeech(c, wie -> haupt.post(() -> {
            if (nr != lauf || stimme == null) return;
            if (wie == TextToSpeech.SUCCESS) los(nr, stuecke, Locale.forLanguageTag(sprache.isEmpty() ? "en" : sprache));
            else schluss(nr, null);
        }));
    }

    private void los(int nr, List<String> stuecke, Locale sprache) {
        if (stimme.setLanguage(sprache) < TextToSpeech.LANG_AVAILABLE) {
            schluss(nr, null);
            return;
        }
        AudioManager ton = c.getSystemService(AudioManager.class);
        fokus = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK).setAudioAttributes(ART)
                .setOnAudioFocusChangeListener(wie -> {
                    if (wie == AudioManager.AUDIOFOCUS_LOSS || wie == AudioManager.AUDIOFOCUS_LOSS_TRANSIENT) schluss(nr, false);
                }, haupt).build();
        if (ton.requestAudioFocus(fokus) == AudioManager.AUDIOFOCUS_REQUEST_FAILED) { // a phone call, for example
            schluss(nr, false);
            return;
        }
        stimme.setAudioAttributes(ART);
        String letztes = String.valueOf(stuecke.size() - 1);
        stimme.setOnUtteranceProgressListener(new UtteranceProgressListener() {
            @Override
            public void onStart(String id) { }

            @Override
            public void onDone(String id) {
                if (letztes.equals(id)) haupt.post(() -> schluss(nr, true));
            }

            @Override
            @SuppressWarnings("deprecation") // still abstract
            public void onError(String id) { haupt.post(() -> schluss(nr, null)); }

            @Override
            public void onError(String id, int warum) { onError(id); }
        });
        for (int i = 0; i < stuecke.size(); i++)
            if (stimme.speak(stuecke.get(i), TextToSpeech.QUEUE_ADD, null, String.valueOf(i)) != TextToSpeech.SUCCESS) {
                schluss(nr, null);
                return;
            }
    }

    void still() { schluss(lauf, false); }

    private void schluss(int nr, Boolean ganz) {
        if (nr != lauf || stimme == null) return;
        lauf++;
        stimme.stop();
        stimme.shutdown(); // otherwise the connection to the speech service stays open the whole time
        stimme = null;
        if (fokus != null) c.getSystemService(AudioManager.class).abandonAudioFocusRequest(fokus);
        fokus = null;
        Consumer<Boolean> f = fertig;
        fertig = null;
        if (f != null) f.accept(ganz);
    }
}
