package io.github.shrarus.kairos;

import android.annotation.SuppressLint;
import android.graphics.drawable.Icon;
import android.os.Build;
import android.service.quicksettings.Tile;
import android.service.quicksettings.TileService;

/** Tile in the quick settings: a new step, or stop while the timer runs. The title of the step is not shown, the tile can be seen on the lock screen too. */
public final class QuickTile extends TileService {
    @Override
    public void onStartListening() {
        Tile t = getQsTile();
        if (t == null) return;
        boolean an = Running.laeuft(Running.lies(this));
        t.setState(an ? Tile.STATE_ACTIVE : Tile.STATE_INACTIVE);
        t.setLabel(getString(an ? R.string.uhr_stopp : R.string.neuer_schritt));
        t.setIcon(Icon.createWithResource(this, an ? R.drawable.kachel_uhr : R.drawable.kachel));
        t.updateTile();
    }

    @Override
    public void onClick() {
        if (!Running.laeuft(Running.lies(this))) {
            if (isLocked()) unlockAndRun(this::oeffne);
            else oeffne();
        } else if (isLocked() && Lock.an(this)) unlockAndRun(this::halte);
        else halte();
    }

    private void halte() {
        Signals.tu(this, "stopp", "", "kachel", "");
        onStartListening();
    }

    @SuppressLint("StartActivityAndCollapseDeprecated") // the new one exists only from Android 14 on
    @SuppressWarnings("deprecation")
    private void oeffne() {
        if (Build.VERSION.SDK_INT >= 34) startActivityAndCollapse(Ways.ansicht(this, "neu"));
        else startActivityAndCollapse(Ways.zurAnsicht(this, "neu"));
    }
}
