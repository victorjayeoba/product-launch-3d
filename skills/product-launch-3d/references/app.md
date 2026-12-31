# Apps and websites

An app has no weight, no edges and no shine, so a film of its screens is a screen recording. **Take one thing out of the app and make it a real object:** the message, the ticket, the photo, the button. Give it thickness, light and a journey. That object is your product now.

## Find the thing

Ask what people actually send, make or get with it. One thing, not a tour of the features.

| App               | The thing          | Where it could go                                           |
| ----------------- | ------------------ | ----------------------------------------------------------- |
| Asking neighbours | The question       | Down a street built from the answers                        |
| Banking           | One payment        | Across a table, from one phone into another                 |
| Notes             | One line of a note | It gets heavier and louder as more of it is written         |
| A website         | The page itself    | A slab of glass standing in a room, its parts sliding apart |

If the app is about many things and not one moment, `world.md` has another kind of film. The rest of this page still holds, apart from how full a page may be.

The `app` starter uses the first one. Find your own: a film where cards fly down a street again is somebody else's film.

## The shape that works

1. **So close it's strange.** The glass, a cursor, the first letters.
2. **The press.** The button is a real part. It rises a little, then goes down hard. The sound stops.
3. **The jump.** On the drums, the thing leaves the screen and is as big as a table.
4. **What it does out there.** One place, one journey, one number that climbs.
5. **Home.** The same phone on a table, with the result on it, and the name.

## Real screens

Ask for them before the storyboard: full size screenshots from the phone, the font if they have it, the exact colours. They go in the film's `brand` folder.

- **A page that stands still** is the screenshot: `phone.show(await picture("/film/brand/home.png"))`.
- **A page that moves** (typing, a number going up) is painted with `sheet()`. Paint only the part that moves and put the screenshot under it: `g.drawImage(shot.image, 0, 0, w, h)`.
- **An app that isn't built yet**: see below.
- Painted words copy the app's own: same font, colour, spacing and wording. Keep them bigger than real life in close shots.
- Never show a feature it doesn't have. Made-up names, numbers and messages are fine as an example. Made-up reviews, user counts and results are not.

Pages are painted on a canvas in centimetres, with 0, 0 at the top left.

```js
import { phone, picture } from "parts";
import { sheet, write } from "screens";

const shot = await picture("/film/brand/chat.png");
const p = phone();
const chat = sheet(p.screen.w, p.screen.h, (g, w, h, said = "") => {
  g.drawImage(shot.image, 0, 0, w, h);
  write(g, said, 0.5, 12.9, 0.42);
});
// in the shot
p.show(chat.paint(text.slice(0, keys.filter((at) => at <= t).length)));
```

A page is painted again only when what you give `paint` has changed, so give it the whole state: a number, a text or `{ count, cursor }`.

The page is painted once at the start with no state, so give it a default, as `said = ""` does here.

`phone.at(x, y, up)` turns a spot on the page into a spot on the phone, for a real button or anything that lands on it. `box(g, x, y, w, h, corner, color)` paints a round-cornered shape.

## An app that isn't built yet

Design only the pages the film shows, three at most, and list in the plan everything you made up, so the person can say what the app won't do.

- **One big thing on each page**: a number, a line, a list of five. Real apps are full of small things, and none of them can be read in a film.
- One typeface, two weights, and one colour for the thing that matters. That colour comes back outside the phone too.
- Real example words, never "Item 1". People's names, prices and dishes that add up.
- Leave out what every phone has: the clock, the battery, the row of tabs.
- End on the name and one line. "Coming soon", a date or a link only if they gave it.

For the storyboard, the pages are the stand-in. Paint them roughly first, with the real words at the real size, because the drawings show them.

## Typing

`film.json` holds it once: `"typing": { "text": "Anyone got a ladder?", "from": 0.35, "to": 2.05 }`. In `film.js`, `typed(film.typing)` gives the second each letter lands. In `sound.py`, `typing(film["typing"])` puts a key click on each of them. Same sum, so they always match.

More than 25 letters is too long to watch.

## Paper, cards and crowds

`leaf(w, h, draw, { bend })` is real paper, lit by the lamps: a receipt, a ticket, a letter. Leave parts of the page unpainted for torn edges. Cards glow like screens, paper doesn't, so never use a card for a receipt.

`card(w, h, draw)` is one page as a thick piece of glass, for the thing the film is about. `crowd(w, h, pages, places)` makes hundreds: a few pages, shared out over many places. `crowd.glow(bright, grown)` lights each card and grows its badge, so a wave can run through them.

- **The main card stays a third of the picture**, however big the crowd gets. Move it along with the camera, as the `yes` shot in the starter does.
- **Keep the crowd at half its brightness.** At full, the main card is lost among them.
- **Put the climbing number on the main card**, not in a corner. `climb(u, total)` starts slowly and runs away.
- Cards that pass close are readable for a second at most: four or five words.
- Leave a dark, empty corner for the words, and take cards out to get it.

## Light for screens

- A light screen lights itself. It needs lamps only for the metal edge and the button.
- A dark screen vanishes in a dark room. Light its edges: `seenIn(yaw, 90, 14)` gives the place where a lamp shows up in the right edge, `-90` the left, `0` the glass. It works for a phone that stands up. For one that lies down or leans back, move the lamp up or down in steps of 20 until it shows.
- A button in the brand's colour turns muddy under weak light. Give it a big lamp in front, power 15 or more.
- The screen going dark after the press is worth a second of film: `phone.show(page, brightness)`.

`LAUNCH views` is for things with six sides. For an app, go from the storyboard straight to the stills.
