# The Mission Board

A holographic board with all goals. From the front it is a simple, structured picture. Turned a little, it opens into the depth of time, with every stage and step behind each goal. Everything on it is calculated by the app itself, on your device. No AI is involved.

The signs say what is wrong or right without a written word. Rest on one and the [ritual pop-up](#the-ritual-pop-up) says what it means. The button **Logos** at the top right spells everything out, with chances and numbers.

The button beside the crucible changes the [drawing](#three-drawings) of the whole board: phylogenetic trees, a Gothic church or a microchip.

## What you see

| On the board | Meaning |
|---|---|
| Plate | one mission. The seal comes from its name, the star from its area. The larger the plate, the higher its priority |
| Coin below the seal | the symbol you chose for the area. Without a choice there is none |
| Arc around it | chance of keeping the date (stones in the church, the outline in the chip) |
| Small rods or dots at the top | place in the order |
| Signs beside it | the most serious omens, at most three. Circle: watch. Diamond: problem. Spiked: breaks |
| Chess piece beside it | threat level, the same as on the battlefield |
| Line between two plates | one waits for the other. A red one breaks, or shows a fight for the same hours |
| Strand into the depth | the way to the date. Gates are the date itself and the ends of the calculated runs |
| Large shapes in the depth | months, marked with the twelve hexagrams of the firing times. The bright part is the load |
| Middle | how much of the whole plan holds |
| Signs at the lower left | parked missions |

## Three drawings

All three show the same board. Places, sizes and numbers stay when you switch, only the lines change. The choice is stored on the device.

| | Phylogenetic trees | Gothic church | Microchip |
|---|---|---|---|
| The board | a round tree of descent, always slightly in motion | a rose window with an arcade | a wafer with a bond pad for each of the next ninety days |
| A mission | plate with the star of its area | an oculus with one foil per step, finished steps have an eye | a housing with one pin per step, finished steps are bright |
| Its steps | leaves. A longer last piece means more hours, a bar at the end means done, a triangle overdue | marks on the way into the depth | lanes to the pad of the day they are due |
| Its stages | nodes where the branch divides | lancets in its part of the window | gates on the way into the depth |
| Between the missions | branches that part early or late, see below | vault ribs in the order of the priority | lanes from the core, more of them for more hours |
| A month in the depth | a ring | a bay of the nave with piers, arch and ribs, its hexagram is the keystone | a layer of the board |

From the front the leaves lie in the plane of the board. Turned, each one moves to the depth of its date, and the tree opens in space.

Where the lines come from:

- **Kinship of the missions.** Two missions are close when they want hours in the same months, share an area or wait for each other. The two closest are joined, again and again, and a joint lies as deep as the distance at which it was made (UPGMA, Sokal and Michener 1958). Branches with the same way are drawn as one bundle (hierarchical edge bundling, Holten 2006).
- **Arches.** Pointed arches are struck with two centers on the springing line. The nested squares follow the rule *ad quadratum*, each has half the area of the one around it, as in Roriczer's booklet on pinnacles (1486).
- **Lanes.** A maze router lays them (Lee 1961, here as an A* search in eight directions). Length, bends and places that are already used cost something, housings are walls.

## The ritual pop-up

Rest on anything on the board and a small window opens beside it, never over it. Click a mission and a large one opens on the side where its plate is not. On the phone both are one sheet at the bottom, and the board makes room above it. The text always has the same two sizes. Long names wrap, they never shrink.

The turning circle beside the text says the same in shapes. In the large one, from the outside in:

| Part | Meaning |
|---|---|
| Ticks | weeks. The bright ones lead to the target date, the diamond is the date, the triangle the probable end |
| Three tilted hoops | only movement |
| Inscription | the name in alchemical signs, one per letter. The omens are set into it |
| Marks on the thin line | the steps: dot done, diamond open, triangle overdue |
| Thick arc | chance of keeping the date. It does not turn, so it reads like a clock |
| Star and seal | area and name |

## What you can do

| Action | With the mouse | With a finger | Without dragging |
|---|---|---|---|
| Turn the board | drag the empty space | the same | slider at the lower right, arrow keys on the board |
| Look closer | wheel | two fingers | `+` and `-` |
| Change the priority | drag a plate closer to the middle, or higher in Pillars and Stream | hold it a moment first | “More important” and “Less important”, arrow keys on a plate |
| Change the category | drag it to another pillar | the same | open the goal |
| Move the date | drag it sideways in Stream | the same | ways out in Logos |
| Link two missions | drop one on the other | the same | predecessors in the entry |
| Move a step to another mission | drag the leaf (or turn the board and drag the step) to the other plate | the same | the field above it in the entry |
| Park and resume | drag it to the lower left and back | the same | “Park”, “Resume” |
| Dive into one mission | double-click | tap it, “Dive in” | “Dive in” |
| Change the drawing | button beside the crucible | the same | the same, or the command list |

There are four formations: Circle, Pillars (columns are categories, your own ones too), Stream (sideways is time) and Free (put everything where you want it).

**Priority counts in the whole app.** The order is the order of your goals. After the first change on the board it also counts in the forecast, on the battlefield, in “Up next” and in the value of a step, which Today and Auto-schedule use. How much one place is worth is set under Features, “Mission Board”. Before the first change, only deadlines decide.

## Trial

The crucible at the top right opens a trial. In a trial you can reorder, move, park and link as you like, and change the hours per week. The plan stays as it is. Rings show where everything stood, the signs show what gets better or worse, and Logos shows both states side by side. “Find an order” tries out orders on its own and stops when no single move helps any more. “Apply to the plan” makes the trial real in one step that can be undone. Trials can be saved.

“Ways out” in Logos answers the question of how a mission could still work. For each kind of change (priority, hours per week, later date, parking something else, cutting hours) it looks for the smallest one with which the hours are enough in 80% of the runs, and names what the other missions lose by it.

## The omens

Every sign is a real alchemical sign, listed in [signs.md](signs.md). What it once meant is only the reason for the choice.

| Sign | Omen | When |
|---|---|---|
| caput mortuum | Likely to be missed | the chance of missing the date reaches the limit for enemies |
| lead, Saturn | Runs late | in half of the runs it ends after its date |
| retort | Little room | usually on time, late in the slowest 15% of the runs |
| hour | Too few hours | hours that only fit in after the date, and how many are missing per week |
| aqua fortis | Collision | another mission takes the same hours. Without it, the hours would be enough in at least 8 of 100 runs more |
| lodestone | Waits for another mission | that one is parked, too late, or lower in your order |
| ouroboros | Goes in a circle | two things wait for each other |
| putrefaction | Lies idle | its first hour comes only in four weeks or later, because others go first |
| quicksilver | Not structured yet | no steps, no date or no estimates |
| day and night | No days set aside | work for the next four weeks, but hardly any of it has a day |
| ashes | Overdue steps | how many, and since when |
| multiplication | Your habits speak against it | the hours are enough, your earlier deadlines say otherwise |
| digestion | Behind its own plan | fewer steps done than planned by today |
| fermentation | Month too full | more hours planned in a month than there are |
| separation | Too many fronts | many missions share few hours in the next four weeks |
| silver | Money needed | costs that are not saved yet, and how much per month |
| calcination | Step too large | one step takes longer than one and a half weeks of all your hours |
| air | Weak ground | a step you are less than 50% sure of |
| fixation | Date cannot move | the date is fixed |
| precipitate, sublimation | Worse, better than before | in a trial |
| crucible | Changed in this trial | what the trial does to this mission |
| night | Parked | its hours and dates do not count |
| gold, Sun | Holds | nothing speaks against it |

## The mathematics

- **Simulation.** Each arrangement is calculated 1000 times. In every run the hours of each step vary between best and worst case and your pace varies too. The steps are put into the free hours of your weeks in the order of deadline and priority, after the steps they wait for. The share of runs that end in time is the chance that the hours are enough.
- **Experience.** The [forecast](architecture.md#files) learns from the deadlines you kept and missed how much later your steps get done. It is combined with the simulation to one chance per mission.
- **Priority as days.** One place in the order counts like ten days of deadline (adjustable), so a slightly less important mission with a much closer date can still go first.
- **Collisions.** The same runs are repeated without each of the other missions. The one whose absence helps most is in the way.
- **Finding an order.** A local search: every mission is tried at every place, the best move is kept, until nothing improves the sum of the chances. Each place away from the start costs a little, so that small gains do not turn everything around. It finds a good order, not necessarily the best one.

Numbers of runs that are close together are not a real difference: with 1000 runs, two or three points can be chance. All runs use the same random numbers, so differences between two arrangements are more reliable than the values themselves.

## Where the ideas come from

| Idea | Seen in |
|---|---|
| Trying out a plan without changing the real one | [scenarios in Jira Plans](https://support.atlassian.com/jira-software-cloud/docs/what-are-scenarios-in-advanced-roadmaps) |
| Linking by dragging, broken links in red | [project dependencies in Linear](https://linear.app/docs/project-dependencies) |
| Slack, overloaded months, leveling | [Microsoft Project](https://support.microsoft.com/en-US/project/show-slack-in-your-project-in-project-desktop) |
| Diving into one thing, everything related around it | [TheBrain](https://thebrain.com/blog/navigating-beyond-the-plex) |
| Order by the cost of delay | [weighted shortest job first](https://www.productplan.com/glossary/weighted-shortest-job-first/) |
| Watching how fast a buffer is used up | [critical chain](https://www.pmi.org/learning/library/evm-predict-buffer-penetration-105) |

## Limits

- Hours without an estimate are assumed, and the omen says so.
- Switching between many missions costs time that the calculation does not know.
- Groups of your own and free places only order the picture. They change no number.
- On a slow device the board draws fewer dots and less glow, in up to three steps, until it runs smoothly. It stays that way until the page is loaded again. What it shows is the same.
