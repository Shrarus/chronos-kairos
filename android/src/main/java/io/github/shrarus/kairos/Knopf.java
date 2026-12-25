package io.github.shrarus.kairos;

import android.app.Activity;
import android.content.res.ColorStateList;
import android.graphics.Canvas;
import android.graphics.ColorFilter;
import android.graphics.Paint;
import android.graphics.PixelFormat;
import android.graphics.Rect;
import android.graphics.Typeface;
import android.graphics.drawable.Drawable;
import android.graphics.drawable.RippleDrawable;
import android.view.View;
import android.widget.Button;

import androidx.annotation.NonNull;

/** The main button of the page for the few places where there is no page: a full area, in the look “arkan” with ends that dissolve into dots. */
final class Knopf extends Drawable {
    private final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final float dichte;
    private final boolean punkte;

    private Knopf(int farbe, float dichte, boolean punkte) {
        p.setColor(farbe);
        this.dichte = dichte;
        this.punkte = punkte;
    }

    static Button bau(Activity app, int text, Board farben, View.OnClickListener tu) {
        float d = app.getResources().getDisplayMetrics().density;
        Button b = new Button(app);
        b.setText(text);
        b.setTextSize(17);
        b.setTextColor(farben.grund);
        b.setTypeface(Typeface.create("sans-serif-medium", Typeface.NORMAL));
        b.setAllCaps(false);
        b.setStateListAnimator(null); // no shadow, it would show the outline behind the dots
        b.setMinimumWidth(Math.round(208 * d));
        b.setMinimumHeight(Math.round(52 * d));
        b.setBackground(new RippleDrawable(ColorStateList.valueOf(0x66ffffff), new Knopf(farben.zeichen, d, arkan(app)), null));
        b.setPadding(Math.round(28 * d), Math.round(8 * d), Math.round(28 * d), Math.round(8 * d));
        b.setOnClickListener(tu);
        return b;
    }

    /** The look with the dots, also as long as the page has not said anything */
    static boolean arkan(Activity app) {
        String look = Notes.einst(app).getString("look", "");
        return !look.equals("nacht") && !look.equals("stadt");
    }

    @Override
    public void draw(@NonNull Canvas c) {
        Rect r = getBounds();
        float ende = punkte ? (float) Dots.KANTE * dichte : 0;
        c.drawRect(r.left + ende, r.top, r.right - ende, r.bottom, p);
        if (!punkte) return;
        c.save();
        c.clipRect(r);
        for (Dots d : Dots.kante(r.height() / dichte)) {
            c.drawCircle(r.left + d.x * dichte, r.top + d.y * dichte, d.r * dichte, p);
            c.drawCircle(r.right - d.x * dichte, r.top + d.y * dichte, d.r * dichte, p);
        }
        c.restore();
    }

    @Override
    public void setAlpha(int a) { }

    @Override
    public void setColorFilter(ColorFilter f) { }

    @Override
    @SuppressWarnings("deprecation") // still abstract
    public int getOpacity() { return PixelFormat.TRANSLUCENT; }
}
