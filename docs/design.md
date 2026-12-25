# Design

A tool for every day that looks encoded to others and reads precisely for the person whose plan it is. Black ground, light made of dots and fine lines, dense instruments, calm numbers.

## Principles

1. **Meaning first.** Every position, height, line, color and movement stands for something in the plan and can be explained in one sentence. What means nothing stays quietly in the background. One exception is deliberate: the cards that sometimes form from the arcane rain are computed from the plan like everything else, but what each of them stands for is not explained anywhere. You find out by using the app, see [signs.md](signs.md#the-cards).
2. **Work starts in the instrument.** No greeting in front of the map, no explanatory text above it. Explanations are behind the question mark and in the labels for screen readers.
3. **Impressive at first glance, exact at the second.** The answer can be found within a few seconds, with the real numbers.
4. **Honest.** Missing estimates and small numbers are stated. Examples are recognizable as examples. The plan is described, the person is not judged.
5. **Calm.** Motion is slow and has a purpose. Nothing blinks all the time. Without motion the picture is complete.

## Three looks

| Look | Id | Character |
|---|---|---|
| Arcane rain | `arkan` | The default. Deep black, violet and ultraviolet light made of dot patterns. Alchemical signs fall one by one behind the pages and break at their edges, see [signs.md](signs.md) |
| Code rain | `nacht` | Black and green, falling characters, narrow bold headings |
| Neon city | `stadt` | Night blue and cyan, a city in the rain |

Designs are made for Arcane rain first and then checked in the other two. Colors are never fixed in the code. Styles use the variables from `css/base.css`, canvases use the palette `Look.f`.

| Variable | Role |
|---|---|
| `--ground`, `--bg`, `--soft`, `--soft2` | grounds, from dark to light |
| `--ink`, `--mut` | text, subdued text |
| `--line`, `--line2` | hairlines, emphasized lines |
| `--act`, `--actink` | leading color for everything that can be operated, and the text on it |
| `--warn`, `--good` | danger, on track |
| `--beruf` to `--leben` | the six areas in text and borders, with `--m-` in front as surfaces in charts |
| `--fd`, `--ft`, `--fm` | fonts for headings, text and numbers |

## Symbols

- **Six areas, six dot patterns.** Honeycomb, Fibonacci lattice, wave rings, grid, Sierpiński triangle, scattered dots. An area can be recognized without its color too.
- **Five lenses, five bodies.** Fault zones is a tetrahedron with a radiation sign, Resources an icosahedron with a drop, Targeting an octahedron with a rifle, Lattice a cube with a knot, and Chronicle a dodecahedron with a spiral, far away on the horizon.
- **Targeting on the map** (`js/aim.js`) is one instrument, not a collection of rings: an astrolabe aims, a beam counts the days, a seal on the ground holds the next days and steps, a course leads from step to step. Nothing in it is decoration:
  - Astrolabe: the scales on the back of the old instrument in their usual order, degrees outside, then zodiac and calendar ([example in Oxford](https://www.mhs.ox.ac.uk/astrolabe/catalogue/backReport/Astrolabe_ID=120.html)). Each day of the calendar stands where the sun is on that day. A vernier shows tenths of a degree.
  - Hours: the rulers follow the Chaldean order Saturn, Jupiter, Mars, Sun, Venus, Mercury, Moon, the first hour of a day belongs to the planet of that day ([planetary hours](https://en.wikipedia.org/wiki/Planetary_hours)). The old hours begin at sunrise and change their length. The app does not know where you are, so it counts equal hours from 6:00.
  - Sigil: drawn the old way, as a line over the numbers of a magic square, here the square of Mars after Agrippa. The numbers are the places of the steps by deadline, the line follows the recommended order. The more tangled the line, the further the order is from a plain list of deadlines.
  - Star: the polygon {n/k} with as many corners as there are next steps, seven at most, woven over and under.
  - It is built stroke by stroke in about one second, then only the star, the vernier of 27 marks and the sphere turn. Without motion it stands there at once.
- **The eye** shows the open steps and the progress of each area. In the large view of the map it stays as an instrument over the horizon. Mountains and labels leave its place free, and pointing at its ring names the areas.
- **The Mission Board** speaks in signs. Without Logos no name and no number stands on it. Every sign tells its meaning when you point at it, and Logos writes all of it out. How serious an omen is shows in its frame: circle, diamond, spiked. Depth is time, nothing else.
- **Red** always means that something has to be done: overdue, overloaded, postponed again and again. Red never comes alone, a shape goes with it.

## Surface and type

- Lines and tables before boxes. A border only around something that really is one unit.
- No gradients as decoration, no glow on surfaces, no rows of rounded cards.
- Sentence case. Capital letters only in the headings of the looks and in the short labels on the map.
- Text on canvases is at least 11 pixels, on the phone 10. A few bold labels instead of many, and none covers another.
- Contrast is at least 4.5 to 1, for large text 3 to 1, also where the rain shines through. `tests/look.js` measures this.

## Phone

The phone version is an app for one thumb, not a narrow web page.

- **Content first.** One app bar, one row of tabs, then the content. Filters and rare buttons wait in sheets, and active filters show as chips.
- **Below, not in the middle.** What is used most lies at the lower edge: bar, panels, the main button at the right thumb. Two things at the lower edge never cover each other.
- **Rows.** At least 56 pixels high, title first and across the whole width, one quiet line below it, at most two buttons at the right. Lines instead of boxes, because every box costs room on both sides.
- **One hint at a time.** A hint appears once, at its place, and leaves with the next touch.
- **Gestures are shortcuts.** Swiping, dragging, holding and shaking only repeat what a visible button does as well. What they change can be taken back in the message.
- **Movement shows where something comes from.** Views come from the side they lie on, sheets from below, about 200 milliseconds. Without motion everything appears at once.
- **Large text.** At 200 % nothing is cut off and nothing overlaps. Text wraps, tables become lists.
- **Sideways** the height belongs to the content: the bar moves to the side, heads become slim.

## Fingers and keyboard

- Everything works from 360 pixels, without scrolling the page sideways. Wide tables scroll inside themselves.
- Targets for the finger are at least 40 pixels in size, input fields have text of at least 16 pixels.
- What appears when you point with the mouse is never the only place for something important.
- Every feature can be reached with the keyboard, and the focus is visible. With fingers there is no focus frame. There is always a second way besides dragging.
- The device setting “reduce motion” applies. There is also a separate switch.

## Language

Address the reader as “you”, with simple words and short sentences, in American spelling with typographic quotation marks. No exclamation marks, no emoji, no praise, no blame. “Completed after the deadline” instead of “failures”. Technical terms are explained in half a sentence. Buttons say what happens, and the message afterwards uses the same words.
