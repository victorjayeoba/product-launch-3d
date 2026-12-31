# The tools

Everything is in centimetres and seconds. x goes right, y goes up, z comes towards you. The floor is at y = 0. Build the product standing on it, its front facing z.

## How a frame is made

Each frame is many quick photos added together. Every one moves the time, the lens, the lamps and the picture grid a tiny bit. That one trick gives real motion blur, focus blur, soft shadows and smooth edges, and it is why this doesn't look like a website.

A softbox does two jobs at once: it lights the product, and it is seen in the product's reflections. Move it and both change together.

## film.json

| Key             | What it holds                                                                                                                                                                                                              |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `title`, `size` | The name, and `[1920, 1080]` for wide, `[1080, 1920]` for tall, `[1080, 1350]` for feeds                                                                                                                                   |
| `fps`           | 30 or 60. 60 is smoother and takes twice as long                                                                                                                                                                           |
| `bpm`           | Speed of the music. 100 to 128 suits most products                                                                                                                                                                         |
| `seconds`       | The whole length. The last shot must end here                                                                                                                                                                              |
| `marks`         | Named seconds that the sound uses: `{ "snap": 3.5 }`                                                                                                                                                                       |
| `shots`         | `[name, from, to, "what we see", "what we hear"]`, one after another without gaps                                                                                                                                          |
| `words`         | `[from, to, text, place, size, color]`. Place is `low`, `left`, `right`, `top` or `middle`, and on tall films these already keep clear of the app's own buttons. Size is in pixels, 84 if left out. `\n` starts a new line |
| `end`           | `at`, `name`, `line`, `small`, `x`, `y` (0 to 1, where the name sits), `size` of the name (150), `align`, `color`. `logo: "logo.png"` shows the brand's file in place of `name`                                            |
| `ink`           | Colour of all words, white if left out                                                                                                                                                                                     |
| `typing`        | A line that types itself: `{ "text": "Hello.", "from": 0.4, "to": 2 }`. The picture and the key clicks both read it                                                                                                        |
| `font`          | A font file in the film folder. Check its licence allows video                                                                                                                                                             |
| `board`         | Which moment of a shot to draw: `{ "hero": 0.9 }`                                                                                                                                                                          |

## A shot

`film.js` exports one function that gets `set` and `film`, which is everything in `film.json`. Build the product, add it with `set.props.add(product)`, and return an object with one function per shot. It may be `async`, for loading pictures or a `.glb`.

Each shot gets `t`, `long` and `u`, moves the parts it wants, and returns the table below. `u`, from 0 to 1, is which of the frame's many photos this one is: only `fade()` needs it.

| Key                                       | What it does                                                                                                                                                                                       |
| ----------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `camera`                                  | `orbit({ at, dist, yaw, pitch, mm, f, focus, roll })` or `{ from, at, mm, f, focus, roll }`. `yaw`, `pitch` and `roll` are in degrees. `roll` tips the picture: 5 to 12 for a tilted hero shot     |
| `lights`                                  | Softboxes: `{ at, size: [wide, tall], power, color, to }`. They face `middle` unless `to` says otherwise. `seen: false` makes a sun: it lights and casts shadows but is never seen in a reflection |
| `dome`                                    | Light from everywhere: a number, or `{ power, color }`                                                                                                                                             |
| `middle`, `reach`                         | What the lights aim at, and how far around it shadows are drawn (16 if left out). Raise `reach` when parts fly apart or shadows are cut off                                                        |
| `ground`                                  | `{ color, rough, shine, near, far }`, or `null` for none. `shine` is how much of a mirror it is. The floor fades into `sky` between `near` and `far`                                               |
| `sky`                                     | Background colour. The same as the ground if left out, which gives a clean endless studio                                                                                                          |
| `exposure`, `corners`                     | Brightness of the whole picture (1), and how dark its corners go (0.25)                                                                                                                            |
| `over({ callout, g, spot, w, h, small })` | Draw on top. `callout(text, { on: part, at: [x, y, z] }, [x, y], strength, { under, size, color })` ties a word to a part with a thin line                                                         |

Only lights can be added, moved and removed freely. Parts must all be in `set.props` before the first frame. To hide one, set `visible = false` in the shot.

**Don't change a material inside a shot** unless every shot sets it, because only positions, turns, sizes and `visible` are put back. `phone.show()` has the same rule: call it in every shot where the screen is seen, and once where you build the product, or `views` shows a black screen.

## Movement, from `"studio"`

| Name                                            | What it does                                                         |
| ----------------------------------------------- | -------------------------------------------------------------------- |
| `ease(t, a, b)`                                 | 0 to 1 between those seconds, slow at both ends. Use this most       |
| `land(t, a, b)`                                 | Arrives fast and settles. For snaps and things that click            |
| `ramp(p, hang)`                                 | Tears in, hangs, tears away. For one move with a held middle         |
| `mix(a, b, u)`                                  | Between two numbers or two points                                    |
| `path(t, [[0, { yaw: 40 }], [2, { yaw: 58 }]])` | A smooth way through many stops that never pauses                    |
| `orbit({ at, dist, yaw, pitch, ... })`          | A camera on a circle. yaw 0 is in front, 90 the product's right side |

Two more from `"studio"`: `seenIn(yaw, side, height, far)` gives the place for a lamp so that a camera at this `yaw` sees it in the front (`side` 0), the right edge (90) or the left edge (-90) of a shiny thing that stands upright. `chance(i)` is a number from 0 to 1 that looks random and never changes, for scattering things.

## Parts, from `"parts"`

| Name                                             | What it makes                                                                                                                                                                                                                                                     |
| ------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `slab(w, h, d, corner, edge)`                    | A block with round corners seen from the front. Phones, boxes, bodies, buttons                                                                                                                                                                                    |
| `turned([[radius, z], ...], edge)`               | Anything round, from its outline: out at the back, forward along the outside, in at the front. The other way round comes out inside out. Knobs, rings, caps                                                                                                       |
| `wrapped([[radius, height], ...], draw, look)`   | A standing can, bottle or jar with a label all the way round, from the foot up                                                                                                                                                                                    |
| `drops(wrapped, from, to, count)`                | Cold water drops on it, between two heights. Made for printed cans and bottles, on bare fruit they look like spots                                                                                                                                                |
| `can({ radius, tall, draw, wet })`, from `"can"` | A whole drink can with a lid, a tab and a mouth that opens                                                                                                                                                                                                        |
| `knurled(radius, long, teeth, deep, hole)`       | A grip ring or dial with teeth                                                                                                                                                                                                                                    |
| `lens(radius, thick, front, back)`               | A curved piece of glass                                                                                                                                                                                                                                           |
| `mesh(shape, material, [x, y, z])`, `group(...)` | Put a shape somewhere, and join parts so they move together                                                                                                                                                                                                       |
| `metal(color, rough)`                            | 0.15 polished, 0.3 satin, 0.45 blasted                                                                                                                                                                                                                            |
| `plastic(color, rough)`, `gloss(color)`          | Plain plastic, and paint under a clear coat                                                                                                                                                                                                                       |
| `glass(color, thick)`, `coated()`                | Clear glass, and glass with the faint coloured shine of a lens                                                                                                                                                                                                    |
| `rough(material, size, height)`                  | Adds bumps: leather, rubber, cast metal. `size` is one bump in cm                                                                                                                                                                                                 |
| `print(w, h, draw)`, `ring(g, text, ...)`        | Printing on a flat surface, and words round a circle                                                                                                                                                                                                              |
| `picture("/film/brand/shot.png")`                | Loads a picture from the film folder: PNG, JPG, WebP or SVG. Use `await`                                                                                                                                                                                          |
| `cutout(picture, tall, { thick, border, edge })` | Flat art with a clear background as a real thing, cut along its own outline. `tall` is the art in cm without its empty margins, `border` a rim like a sticker's, `edge` the colour of the side and the rim. Its middle is at 0. In a bubble: `actor(cutout(...))` |
| `rod([x, y, z], [x, y, z], radius, material)`    | A round bar between two points: legs, strings, handles                                                                                                                                                                                                            |
| `phone({ w, h, d, color })`                      | A phone standing up, its middle at 0. `.show(picture, brightness)` lights the screen, `.screen` is its size in cm, and `.at(x, y, up)` is where a spot on the page is on the phone                                                                                |
| `model("/film/product.glb", long)`               | A 3D file they already have, standing on the floor, `long` cm at its longest                                                                                                                                                                                      |

### Screens, from `"screens"`

How to use these well is in `app.md`.

| Name                                                            | What it does                                                                                                                                                                                                                                     |
| --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `sheet(w, h, draw, sharp)`                                      | A page that can change. `draw(g, w, h, state)` paints it, `.paint(state)` paints it again and gives it back, ready for `phone.show()`. It is painted once at the start with no state, so give `state` a default. `sharp` is pixels in a cm (300) |
| `write(g, text, x, y, size, { weight, color, align })`          | Words on a page. `y` is the line they stand on. Gives back their width                                                                                                                                                                           |
| `box(g, x, y, w, h, corner, color)`                             | A filled shape with round corners                                                                                                                                                                                                                |
| `card(w, h, draw, { d, corner, edge, sharp })`                  | One page as a thick piece of glass. `.paint(state, brightness)`                                                                                                                                                                                  |
| `leaf(w, h, draw, { bend, sharp })`                             | Real paper, lit by the lamps. `.paint(state)`. Unpainted parts are cut away                                                                                                                                                                      |
| `crowd(w, h, pages, places, { d, corner, edge, sharp, badge })` | Hundreds of cards. `pages` is a few draw functions, `places` a list of `{ at, turn, size, page }`. `.glow(bright, grown)` takes two functions of the card's number, 0 to 1                                                                       |
| `typed({ text, from, to })`                                     | The second each letter lands                                                                                                                                                                                                                     |
| `climb(u, total)`                                               | A number that starts slowly and runs away, as text: 1, 67, 18.0K, 1.2M                                                                                                                                                                           |

Every page is repainted from its state, so a card or a phone page must be painted in each shot that shows it.

Things made with `turned` and `knurled` run along z, so they face you. To stand one up, turn it: `geometry.rotateX(-Math.PI / 2)`. The start of the outline is then at the bottom.

For the inside of a bowl or a pan, list the outline from the rim down to the middle: `turned([[8, 3], [7, 0.4], [0.01, 0]])`. Outside and inside are two pieces.

Glass and anything else you can see through takes no shadows, so nothing seems to stand on a glass shelf.

### Flat art and thick words

`cutout` takes anything with a picture in it, so a word painted on a canvas becomes solid letters:

```js
const c = paper(1600, 500);
const g = c.getContext("2d");
g.font = `800 360px ${FONT}`;
g.fillStyle = "#1b2a4a";
g.fillText("Name", 40, 380);
const name = cutout({ image: c }, 5, { thick: 1.2, edge: "#1b2a4a" });
```

Soft shadows and glows drawn into the art are cut off at half strength: ask for the art without them, the light here makes real ones. A picture with no clear background stops the film with its name.

### Cans, bottles and jars

`draw` paints the label as one flat sheet, in cm. The middle of the sheet is the front, and `at(height)` is where that height from the floor falls on it:

```js
import { can } from "can";

const drink = can({
  radius: 3.3, // 2.65 and 13.4 is a slim 250 ml, 3.3 and 11.5 a classic 330 ml
  tall: 11.5,
  wet: 1800, // water drops, 0 for dry
  draw(g, around, tall, at) {
    g.fillStyle = "#d9361f";
    g.fillRect(0, 0, around, tall);
    g.fillStyle = "#f6ecd9";
    g.font = '800 2.6px "Helvetica Neue", Arial, sans-serif';
    g.textAlign = "center";
    g.fillText("Name", around / 2, at(5.6));
  },
});
```

In the shot that opens it, pull the tab and push the mouth in on the same beat: `drink.open(55 * land(t, 1, 1.15) - 50 * ease(t, 1.5, 2.2), 75 * land(t, 1, 1.1))`. In every shot after that, `drink.open(4, 75)`.

About a third of the way round is seen at once, so keep a name narrower than `around / 3.3`, or run it up the side.

### Words in the scene and a world of things, from `"moves"` and `"world"`

Words that stand among the objects, a pointer, bubbles, frosted labels, rings of things, app pages with icons, and colour that floods a room. The tables are in `world.md`, and all of it works in any film.

## How long it takes

Measured on a laptop from 2023 (Apple M3 Pro), 1920 by 1080:

| What                          | Time                                             |
| ----------------------------- | ------------------------------------------------ |
| Storyboard, six sides         | 2 to 6 seconds                                   |
| One full quality still        | 1 to 3 seconds                                   |
| Rough, for 12 seconds of film | under a minute                                   |
| Final, for 10 seconds of film | 8 minutes at 60 frames a second, half that at 30 |

An older computer without a graphics card can take ten times longer or more. `rough` prints the real number for this one after a few frames.

## When something goes wrong

| What you see                                     | What it is                                                                  |
| ------------------------------------------------ | --------------------------------------------------------------------------- |
| `ERROR ... (product.js:41)`                      | A mistake in the film's code, with the line                                 |
| A part is missing                                | It was never put in the group that was added, or it is inside another part  |
| Two surfaces flicker                             | They are at exactly the same depth. Move one by 0.01                        |
| Metal is black                                   | It has nothing to reflect. See the light page                               |
| Shadows stop in a straight line                  | Raise `reach`                                                               |
| Shadows look blocky or detached                  | `reach` is too big for the product. Lower it                                |
| A white patch beside a phone on a dark floor     | The floor reflects a lamp. Move the lamp, or `ground: null` in that shot    |
| The far floor shows an edge                      | Bring `far` closer                                                          |
| Fast movement shows separate ghosts in the rough | Normal: the rough adds fewer photos. Check with `still` at that second      |
| Old frames are left after a change               | Run without a shot name once                                                |
| The brightness flickers from frame to frame      | Something in the film isn't made from `t` alone. The light itself is steady |
