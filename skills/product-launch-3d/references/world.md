# A world of things

One bright room, one colour, real objects floating at every depth, and the app's phone among them. The camera never cuts: whatever you see at the end is what you saw at the start, and it has been through something.

`LAUNCH new my-film world` fills the folder with ten seconds of it: an app for selling what you never use. 1920 by 1080, 60 frames a second, ready to run.

## When to pick it

| The film is about                                                | Start from          |
| ---------------------------------------------------------------- | ------------------- |
| One hard product                                                 | `new my-film`       |
| One moment in an app: a message, a payment, a button             | `new my-film app`   |
| An app about many things: a shop, travel, food, music, a library | `new my-film world` |

It wants energy, colour and a list of real objects. It is wrong for quiet, serious or expensive, and for an app that has no objects in it.

## Find the story

Three things, in one line each, before any code:

1. **The things.** Eight to twelve objects from the app's own world, that a stranger names in half a second. A travel app: a suitcase, a plane, a compass. Never "a document" or "a gear".
2. **What happens to them.** One change that is the app's promise: scattered things line up, many become one, one becomes many, full becomes empty.
3. **What the colour does.** The room starts in one colour. At the press, the button's colour runs out of the button, over the screen and across the wall. It is the biggest moment in the film. Turn the sun, the `dome` and anything else that isn't the wall towards the new colour with it, or the room stops matching.

The starter goes: things in bubbles, bubbles pop, things and their pictures race into a ring round the words, the ring shuts into the phone, offers land on it, one press, the room turns red. Take the tools, not the order. Somebody else already has the film where a ring of things shuts into a phone.

## What makes it look real and not flat

The first try at this film was cards sliding over a grey page. It moved well and looked cheap. These six changes were the whole difference:

1. **Depth, everywhere.** Something close and blurred, something sharp, something far and blurred, in every frame. Put things from z -14 to z 9, and let two or three be cut off by the edge of the picture.
2. **One colour world.** The room's colour, one strong colour, dark blue instead of black, and white. Every object is painted in those with `dress()`. Real objects in their own colours look like a jumble sale. Food is the exception: a tomato is red, so let the food bring the colours and keep the room and the app to two.
3. **Real objects, lit by the room.** A photo on a card is for the ring, never for the first thing people see. The brand's own flat art comes in with `cutout()`, at different depths and among solid things: five flat pieces side by side is the cheap look again.
4. **The app's page is full.** This is the opposite of the advice in `app.md`, because here the page is seen whole, as an object. It needs its status bar, tabs, icons, small labels and pictures, or it looks like a drawing of an app. Two pages are enough. Only one number on it has to be read: that one is 30 or bigger on a page 393 wide, and the rest is texture.
5. **Light on the wall.** A bare wall is a flat colour. The shadow of a window sliding over it says there is a room.
6. **Glass.** Bubbles and frosted labels bend what is behind them, which nothing flat can do.

## The room's numbers

| What        | Value                                                                                                                                                                            |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Lens        | `mm` 50, `dist` 45 to 50 for the whole room, 32 to 37 for the phone, `f` 3.2 to 4                                                                                                |
| What fits   | At `dist` 46 the picture is 39 wide and 22 high at z 0. The phone is 15 high                                                                                                     |
| Sun         | `{ at: [-74, 80, 93], size: [9, 9], power: 900, color: "#fff3e2", seen: false }`. Small and far for clear shadows, and `seen: false` keeps it from showing as a dot in the glass |
| Softboxes   | Four weak ones, power 1 to 2.2: a tall one each side, one in front, one above. They are what the glass and the chrome reflect                                                    |
| Everywhere  | `dome: { power: 0.95, color }`, with a little of the room's colour in it                                                                                                         |
| The rest    | `ground: null`, `sky` the wall's colour, `middle: [0, 0, -4]`, `reach: 46`, `corners: 0.06`                                                                                      |
| Object size | Bubbles of radius 1.3 to 3.5. The main one 5.4 at the end                                                                                                                        |

The camera drifts the whole time, 1 to 3 degrees either way. `path()` with ten stops is one move without a pause.

## One film, one function

A cut would show that nothing carries over. So the film is one function of the film's own time, and the shots in `film.json` only slice it:

```js
export default async function (set, { marks: M, shots }) {
  // build everything once
  function world(t, u) {
    // t is seconds since the start of the film. Place every single thing, then
    return { camera, lights, dome, sky };
  }
  return Object.fromEntries(
    shots.map(([name, from]) => [name, (t, _, u) => world(from + t, u)]),
  );
}
```

Every object is placed in every frame, from its own few numbers: where it starts, where it is in the ring, where it ends, and `mix(from, to, ease(t, a, b))` between them. Keep those numbers in one table at the top, as `CAST` does, so that moving something is changing a number.

Give each object its own start, 0.02 to 0.05 s after the last one. All together looks like one picture being moved.

`LAUNCH rough my-film ring` still makes one slice again.

## The tools

From `"world"`:

| Name                                                                               | What it does                                                                                                                                                                                                                                                                                                    |
| ---------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `room(color, second, shade)`                                                       | The wall with the window's shadow. `shade` is what the shadow does to red, green and blue: `[0.6, 0.68, 0.78]` for cool walls, about `[0.8, 0.7, 0.6]` for yellow, orange and red ones, which turn muddy otherwise. `.slide(cm)` moves the shadow, `.paint(x, y, radius)` spreads the second colour in a circle |
| `onWall(camera, point)`                                                            | Where a line from the lens through a point meets the wall. Paint from there and the colour seems to come out of the button                                                                                                                                                                                      |
| `actor(thing)`                                                                     | Any object, in a soap bubble if you like. `.pose({ at, turn, size, skin, pop })` every frame: `size` is the object's radius, `skin` the bubble's (0 for none), `pop` 0 to 1 bursts it                                                                                                                           |
| `flood(phone, color)`                                                              | Gives a function `(x, y, radius)`: colour spreading over the screen from a spot on the page                                                                                                                                                                                                                     |
| `loop(count, wide, high)`                                                          | Gives a function `(i, turned)`: `{ at, turn }` of place `i` on an oval, all the same distance apart. `turned` is in whole rounds                                                                                                                                                                                |
| `float(i, t, much)`, `spin(i, t)`                                                  | Slow drifting to add to a place and to a turn                                                                                                                                                                                                                                                                   |
| `line([words], size, look)`, `letters(word, size, look)`                           | Flat words standing in the scene, one mesh for each word or letter, that glass can pass in front of. For thick letters see `cutout` in `tools.md`. `look` is `{ weight, color, tight }`                                                                                                                         |
| `solid(word)`, `onTop(word)`                                                       | Seen through glass that passes in front, or drawn over everything                                                                                                                                                                                                                                               |
| `chip(small, big, { name, symbol, color })`                                        | A label of frosted glass, with a person's first letter or an icon                                                                                                                                                                                                                                               |
| `seal(text, color, radius)`                                                        | A round sticker with a wavy edge                                                                                                                                                                                                                                                                                |
| `photo(picture, w, h, corner)`, `still(sheet)`                                     | A thick print of a picture, or of a page as it is now                                                                                                                                                                                                                                                           |
| `airy(thing)`                                                                      | No shadow, for anything that floats                                                                                                                                                                                                                                                                             |
| `page(draw)`, `bar(g)`, `icon(g, name, x, y, size, color)`, `cover`, `dot`, `face` | For drawing the app's pages. `page` makes them 393 wide, like a real phone, so sizes can be copied straight from the app                                                                                                                                                                                        |

31 icons are in `scripts/web/icons.js`. For any other, give `icon` the path of one drawn on a 24 by 24 square.

From `"moves"`: `word(text, size, look)`, `sentence(parts, size, look)`, `pointer(name)` (a mouse pointer with a name on it, its tip at 0), `fade(thing, a, u)`, `leave(t, a, b)` (starts slowly, tears away) and `bump(t, a, b)` (up and back, for a push).

`fade` needs the shot's third number, `u`: which part of the frame's many photos this one is. Everything solid fades by being left out of some of them.

### The objects

`things/product.js` in the starter has twelve: guitar, skateboard, dumbbell, camera, lamp, headphones, radio, turntable, clock, trophy, stool, controller. Use the ones that fit, and build the rest the way `look.md` says, or load a `.glb` with `model()`. `dress(thing, color)` paints it in the film's colours.

Each row of `THINGS` at the bottom of that file is `name: [function that builds it, paper colour behind it, camera for its picture]`. For your own objects change those rows, and give `things/film.json` one shot a second with the same names.

Their pictures, for the ring and for the app's pages, are taken by the same code:

```bash
LAUNCH still my-film/things 0.5 1.5 2.5     # a picture of each thing, one a second
ffmpeg -i my-film/things/out/frames/still/00.50s.png -q:v 3 my-film/photos/guitar.jpg
```

Real photos of real things are better, if they have them.

## Words

The first word is up by 0.2 s, unless the film opens on half a second of something close and strange.

They are in the scene, so `film.json` doesn't know them and the checks can't time them. Time them yourself: a third of a second for each word, plus a third, from the moment the last one lands.

- Words behind glass are lovely. Words behind a photo are a mistake: use `onTop`.
- A `pointer` is a mouse. For a finger, let the button itself go down, as the `app` starter does.
- Two sizes, one typeface. The last word is three to four times bigger than the others.
- Keep the last line, and "Concept ad" or "Made-up app" if it is one, off the bubbles.

## What went wrong, so it doesn't again

| What happened                                                 | Do this                                                                                                                                                                   |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Pictures showed blank white backs as they flew into the ring  | Turn them no more than 1.1 on the way                                                                                                                                     |
| A picture of the app's page changed while it hung in the ring | `photo(still(sheet), ...)`: without `still` it is the live page                                                                                                           |
| Dark smudges on the wall, far from anything                   | `airy()` on everything that floats, and `visible = false` once a thing has left the picture: it still casts a shadow. Things that stand on a shelf or a table keep theirs |
| Print vanished inside a bubble                                | Glass only shows solid things. `actor` sees to it, so put things in bubbles with `actor`                                                                                  |
| After the press the phone was an empty red screen             | Say what happened on it: "Sold", "$210"                                                                                                                                   |
| The pointer covered the number it was pressing                | Press the end of the button, not the middle                                                                                                                               |
| Things in the ring bunched up at its two ends                 | `loop` spaces them by distance, not by angle                                                                                                                              |
| The camera went so close that the labels were cut off         | Not under `dist` 32 while anything floats beside the phone                                                                                                                |
| A sticker in the ring said "Sold" and gave away the ending    | Read every small word in the film for what it tells too early                                                                                                             |

## What it can't do yet

The objects are clean models made of code, so close up they look like good toys, not photographs. Keep them under a third of the picture, or use a real scan. It has only been made wide: for a tall film, stack the words over the phone, make the ring taller than it is wide, and expect to place everything again.
