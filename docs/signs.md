# The falling signs

In the looks Arcane rain and Ultra arcane rain, signs of alchemy fall behind every page. This file says where they come from. The drawings are in `js/signs.js`, one line per sign. The app shows all of them under Battlefield, **?**, “Falling signs”.

Rules for this list:

- No sign is invented. Every one goes back to a source below.
- The drawings are redrawn as simple strokes, because a sign in the rain is often only 17 to 40 pixels tall. They are not facsimiles of a manuscript.
- Only Europe and the Greek tradition kept long tables of signs. For the other cultures the rain uses what their alchemy did use: diagrams, vessels, or the written names of the substances. The table says which.

| Origin | Signs | What they are | Source |
|---|---|---|---|
| Europe, early modern | 71 | Substances, vessels, operations and times. Many are known from Isaac Newton's papers, several are rare | Unicode block [Alchemical Symbols](https://en.wikipedia.org/wiki/Alchemical_Symbols_(Unicode_block)), U+1F700 to U+1F773. The code points after that are astrology and asteroids and are left out |
| Metals and planets | 7 | Gold, silver, quicksilver, copper, iron, tin and lead with the signs of Sun, Moon and the five planets | [Alchemical symbol](https://en.wikipedia.org/wiki/Alchemical_symbol) |
| Twelve operations | 12 | Signs of the zodiac as a cipher for the steps of the work, from calcination to projection | Antoine-Joseph Pernety, Dictionnaire mytho-hermétique, 1758, listed in [Alchemical symbol](https://en.wikipedia.org/wiki/Alchemical_symbol) |
| Greek and Byzantine | 2 | Gold as the Sun with a ray, from a Greek list of about 1100, and the ouroboros from the sheet of [Cleopatra the Alchemist](https://en.wikipedia.org/wiki/Cleopatra_the_Alchemist) | see the links |
| Egypt | 4 | Hieroglyphs for gold, silver and electrum, and the crucible that stands for copper. Writing, not secret signs: alchemy as such is first attested in Greco-Roman Egypt | Gardiner's sign list S12, S14, S14A and N34, [Gold (hieroglyph)](https://en.wikipedia.org/wiki/Gold_(hieroglyph)) |
| Islamic world | 3 | Two suns shining on a globe, and the full and the quarter moon, from the pictures to Ibn Umayl's Silvery Water. The square of nine fields from the tradition of Jabir ibn Hayyan | [Suns, moons and silvery water](https://alchemywebsite.com/Alchemical_Symbolism_Suns_Moons_and_Silvery_water.html), [the square of three](https://mysteriouswritings.com/geber-the-number-17-and-the-3x3-magic-square/) |
| India | 7 | Three of the five elements of tantra: square, crescent and egg. Fire is a triangle and air a circle there, both shapes already fall as European signs. Four vessels (yantra) of Rasashastra, drawn after their descriptions | [Tattva](https://en.wikipedia.org/wiki/Tattva), [yantras](https://rasashastraclasses.blogspot.com/2021/01/yantra-prakarana.html), [Rasa Jala Nidhi](https://www.wisdomlib.org/hinduism/book/rasa-jala-nidhi-volume-1/d/doc219235.html), [Rasashala](https://artsandculture.google.com/story/VAVBaP1RF0y-KQ) |
| China | 27 | The eight trigrams, among them true yang (lead) and true yin (mercury). The twelve sovereign hexagrams, which set the phases of the fire: yang grows line by line and recedes again. The characters for cinnabar and elixir, for mercury and for the five agents | Fabrizio Pregadio, [Alchemy and cosmology](https://goldenelixir.com/jindan/jindan_intro_2.html), [fire phases](https://goldenelixir.com/jindan/ill_firephases.html) |
| Buddhist Asia | 2 | The five elements stacked as a tower (gorintō, stupa) and the jewel for the ether. Signs of the elements, not a table of alchemy | [Gorintō](https://en.wikipedia.org/wiki/Gorint%C5%8D) |

## How they fall

The calculation is in `js/rain.js`.

- Every sign falls alone. It has its own size, depth, speed and a slight swing. Gravity against air resistance gives the final speed, the wind comes from a field without sources, so it never sweeps the signs together. Slow veils of fractional noise decide where many fall and where few.
- The signs of the two front layers meet what the page really shows: the upper edges of panels and buttons, headings, the circle of the eye, the bodies of the lenses, the ridge of the terrain on the battlefield. There a sign breaks into the pieces of its own strokes. At a hard edge they jump and stay lying, on something round they slide along, at a heading only drops are left.
- Over what you highlight, signs break into square pixels instead. Highlighted is what the mouse rests on, what the keyboard has focused, what is selected, and the entry of an open sheet.

## The cards

If something stays highlighted, the pixels over it can form a card: one of the 22 numbered cards of the deck by Arthur Edward Waite and Pamela Colman Smith, London 1909. The pixels do not fade in, they travel. Which pixel becomes which point of the card is calculated as optimal transport: all ways together, squared, are as short as possible. On the way an eddy bends each path, and the picture fills in along Hilbert's curve.

The cards are computed from the state of what you highlight. The same state gives the same card, upright or reversed. Chance has no part in it. What each card stands for is deliberately not written down, neither here nor in the app.

A card lies in a free place, leaves all text and buttons clear, takes no click and disappears after a few seconds, or at once when you type, click, scroll or highlight something else. There is never more than one, and half a minute of rest follows, less when you highlight something new for longer. In power saving there are none. Without motion the card simply stands there for a moment.

Apart from these cards the rain means nothing for your plan. On the [Mission Board](mission-board.md#the-omens) some of the same signs do have a meaning. The signs of the six areas, in the eye and on the peaks, are something else: the app computes them from the name of the area.

## Where the cards come from

`js/tarot.js` holds 22 cards as dots of light: the numbered cards of the Rider-Waite-Smith deck, from 0, The Fool, to XXI, The World. Names and numbers are those of the deck, so Strength is VIII and Justice is XI.

- **The deck.** Drawn by Pamela Colman Smith after instructions by Arthur Edward Waite, published by William Rider & Son, London, in December 1909. It is in the public domain: it was published before 1931, Waite died in 1942 and Smith in 1951.
- **The scans.** The drawings follow scans of a deck printed in 1909 or 1910, not one of the recolored editions since 1971 and not a modern redrawing. The scans are in the category “Rider-Waite-Smith tarot deck (Geldard)” on [Wikimedia Commons](https://commons.wikimedia.org/wiki/Category:Rider-Waite-Smith_tarot_deck_(Geldard)), each one marked there as public domain. They were taken from the smaller copies in the folder `tarot/rider-waite` of [mixvlad/TarotCards](https://github.com/mixvlad/TarotCards). The scans themselves are not part of this project.
- **From the scan to the lines.** An automatic outline looked muddy, because the deck is full of hatching. So every card was drawn again by hand: a grid was laid over the scan, and the contours were followed as curves, simplified where a small picture would only show a blur. Faces, hands and folds have fewer strokes than on the card, hatching is left out, a few black areas have a light raster. The wreath of The World, the roses, the leaves and the curls are simple forms at the places where the card has them. Frame, numbers and titles are lettering of our own after the letters of the deck.
- **From the lines to the dots.** The curves are in `tools/tarot.txt`. `tools/tarot.py` lays dots along them at equal distances, 3600 at most for a card, and writes them into `js/tarot.js`. If a card has too many, the dots move apart, then the shortest inner lines are left out, those of the background first.
- **The order.** A quarter of the frame and the long contours of the figure come first. So the first 700 dots already show the card, and a small screen can stop there.
