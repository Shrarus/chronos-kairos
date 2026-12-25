package io.github.shrarus.kairos;

import java.util.ArrayList;
import java.util.List;

/** The pictures of the widgets are made of dots, like everything in Kairos. Only the positions are worked out here, Widgets paints them. */
final class Dots {
    /** Empty, lit, too much */
    static final int LEER = 0, VOLL = 1, ZUVIEL = 2;

    final float x, y, r;
    final int art;

    private Dots(double x, double y, double r, int art) {
        this.x = (float) x;
        this.y = (float) y;
        this.r = (float) r;
        this.art = art;
    }

    /** Share of the free hours that is taken. More than 9 times is no longer interesting, no free hours at all counts as completely full. */
    static double anteil(double plan, double frei) {
        return plan <= 0 ? 0 : frei <= 0 ? 9 : Math.min(9, plan / frei);
    }

    /**
     * Three rows of dots around the middle, clockwise from the top. What goes beyond the free hours begins a fourth row outside,
     * so that too much can be seen by its shape and not only by its color.
     */
    static List<Dots> ring(double groesse, double teil) {
        List<Dots> l = new ArrayList<>();
        double m = groesse / 2, schritt = groesse / 23, r = m - schritt * .55;
        for (int reihe = 0; reihe < 4; reihe++) {
            double rad = r - reihe * schritt;
            int n = (int) Math.round(2 * Math.PI * (r - 1.5 * schritt) / schritt); // the same number in every row, so the dots form rays
            for (int i = 0; i < n; i++) {
                double wo = (i + (reihe % 2 == 0 ? .5 : 0)) / n, w = wo * 2 * Math.PI - Math.PI / 2;
                double x = m + Math.cos(w) * rad, y = m + Math.sin(w) * rad;
                if (reihe == 0) {
                    if (wo < teil - 1) l.add(new Dots(x, y, schritt * .36, ZUVIEL));
                } else if (wo < teil) l.add(new Dots(x, y, schritt * (.46 - reihe * .05), VOLL));
                else l.add(new Dots(x, y, schritt * .17, LEER));
            }
        }
        return l;
    }

    /** Seven columns, Monday to Sunday. Quiet dots up to the free hours, lit ones up to what is planned, and what lies above the free hours is too much. */
    static List<Dots> woche(double breit, double hoch, double[] plan, double[] frei, int heute) {
        List<Dots> l = new ArrayList<>();
        double max = 1;
        for (int i = 0; i < 7; i++) max = Math.max(max, Math.max(plan[i], frei[i]));
        double spalte = breit / 7, schritt = Math.min(spalte / 4.2, hoch / 9);
        int hoehe = (int) Math.floor((hoch - schritt * 1.6) / schritt);
        for (int t = 0; t < 7; t++) {
            int voll = stufen(plan[t], max, hoehe), grenze = stufen(frei[t], max, hoehe);
            for (int s = 0; s < 3; s++) {
                double x = spalte * (t + .5) + (s - 1) * schritt;
                for (int k = 0; k < Math.max(voll, grenze); k++) {
                    int art = k >= voll ? LEER : k >= grenze ? ZUVIEL : VOLL;
                    l.add(new Dots(x, hoch - schritt * (1.9 + k), schritt * (art == LEER ? .16 : .4), art));
                }
                // The line below today
                if (t == heute) l.add(new Dots(x, hoch - schritt * .5, schritt * .3, VOLL));
            }
        }
        return l;
    }

    /** Anything at all is at least one dot */
    private static int stufen(double wert, double max, int hoehe) {
        return wert <= 0 ? 0 : (int) Math.max(1, Math.round(wert / max * hoehe));
    }

    /** One row: so much of the day is done */
    static List<Dots> band(double breit, double hoch, int fertig, int alle) {
        List<Dots> l = new ArrayList<>();
        int n = Math.max(1, (int) Math.floor(breit / (hoch * 1.5)));
        for (int i = 0; i < n; i++) {
            boolean an = alle > 0 && fertig > 0 && (i < Math.round((double) n * fertig / alle) || i == 0);
            l.add(new Dots(breit * (i + .5) / n, hoch / 2, hoch * (an ? .42 : .2), an ? VOLL : LEER));
        }
        return l;
    }

    /** So wide is the end of a main button */
    static final double KANTE = 17;

    /** The left end of the main button: the area dissolves into dots, as on the page. Mirrored it is the right one. */
    static List<Dots> kante(double hoch) {
        List<Dots> l = new ArrayList<>();
        int spalten = 5, reihen = Math.max(1, (int) Math.round(hoch * spalten / KANTE));
        double g = KANTE / spalten, h = hoch / reihen;
        for (int s = 0; s < spalten; s++)
            for (int k = s % 2; k < reihen; k++) l.add(new Dots(g * (s + .5), h * (k + (s % 2 == 0 ? .5 : 0)), g * (.14 + .13 * s), VOLL));
        return l;
    }
}
