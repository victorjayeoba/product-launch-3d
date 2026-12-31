---
name: product-launch-3d
description: Make a grown-up 3D launch video or ad in code with Three.js, start to finish and free - one idea, a drawn storyboard, the product built in 3D, studio lighting, real focus and motion blur, music and sound that land on the picture, and an MP4 ready to post. Works for physical products (cameras, cans, bottles, headphones, watches, gadgets, packaging) and for apps and websites (screens that type, buttons that press, messages that leave the phone, crowds of cards, bright rooms full of objects in glass bubbles). Use this whenever someone wants a product video, a launch video, an app promo, a SaaS or website ad, a product ad, a 3D ad, a teaser, an exploded view, a hero shot, a "video like Apple's" or a smooth, colourful app video like the ones motion designers post, or says their AI product video looks cheap, flat or cartoonish, even if they never say 3D or Three.js.
---

# Product launch films in 3D

One product, one idea, 10 to 30 seconds. Everything is drawn by code in a hidden Chrome window, so there is no 3D program to learn, nothing to pay for and no AI video.

**What you bring:** the idea, the product's shape and the shots. **What is already here:** the studio, softboxes, metal, glass, focus blur, motion blur, reflections, type, a drum kit and the export. If you are rewriting those, stop and use `scripts/`.

## First, is this the right tool?

| They want                                                 | Do this                                                                   |
| --------------------------------------------------------- | ------------------------------------------------------------------------- |
| A hard product: metal, plastic, glass, printed packaging  | This skill, at its best                                                   |
| An app or website                                         | This skill, with real screenshots. Read `references/app.md` first         |
| An app about many things: a shop, travel, food, a library | The same, then `references/world.md`: bright, fast and full of objects    |
| Their own flat art: a mascot, stickers, icons, drawings   | This skill. `cutout()` makes them real things that stand in the light     |
| Soft or messy things: cloth, pouring liquid, fur, animals | Say it will look fake. Offer the package, the bottle or the box instead   |
| Food                                                      | Whole and glossy works: fruit, eggs, cheese, a pan. Crumbs and meat don't |
| Real people, faces or their own footage                   | Not this. Say so                                                          |
| Whole cities, weather, long journeys                      | Not this. A real 3D program does it better                                |

## The steps

| #   | Step                                                                            | Read                  | Ends with                                           |
| --- | ------------------------------------------------------------------------------- | --------------------- | --------------------------------------------------- |
| 1   | Look in the brand folder, then ask for what is missing, at most three questions | below                 | A full `brand/` folder, and where it will be posted |
| 2   | One idea and the shots, on a rough stand-in of the product                      | `references/idea.md`  | `docs/plan.md` and `out/board.png`                  |
|     | **Stop. Show the idea and the storyboard. Wait for a yes.**                     |                       |                                                     |
| 3   | Build the product properly, then light the hardest shots                        | `references/look.md`  | `out/views.png` (not for apps) and `out/stills.png` |
|     | **Stop. Show them. Wait for a yes.**                                            |                       |                                                     |
| 4   | The sound, and the voice if there is one                                        | `references/sound.md` | `sound.wav`, its numbers checked                    |
| 5   | The moving rough, looked at by you and by a fresh pair of eyes                  | below                 | `out/rough.mp4`                                     |
|     | **Stop. Show it, name its weakest seconds yourself, take notes.**               |                       |                                                     |
| 6   | Fix what the notes say, and nothing else                                        |                       | A new rough of the shots that changed               |
| 7   | The final, and a short caption for the post                                     | "The post", below     | `out/final.mp4`                                     |

**Why the stops are there.** A wrong idea costs seconds to fix on the storyboard, and hours once the product, the light and the sound are built on top of it.

If the person says "just make it", show the storyboard and the stills as you go and carry on without waiting, up to the rough. The final is long, so it always gets its own yes.

**Ask only what changes the film:** what the product is and the one thing people should remember, whether there are photos, screenshots, a logo or a 3D file (`.glb`), and where it will be posted (that decides wide or tall). Decide everything else and say what you decided.

Read `references/tools.md` before writing any code, and `references/lessons.md` before step 3.

## The brand folder

`new` makes a `brand` folder inside the film's folder. Everything the brand already has goes in it: the logo, the font, screenshots, product photos, mascots and drawings, a `.glb`, a note with the colours. Ask the person to drop their files in, or copy them in from wherever they say they are.

Then run `LAUNCH brand my-film` and open every picture. It says what each file is good for and which colours are in it. **Use what is there before you make anything up:**

| They gave                                             | It becomes                                                                                |
| ----------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| The logo                                              | `"end": { "logo": "brand/logo.svg" }`, flat on top, where its colours stay exact          |
| The font                                              | `"font": "brand/font.woff2"`, and every word in the film uses it                          |
| Colours                                               | The room, the words, the light's tint. From their note or the files, never guessed by eye |
| Screenshots                                           | The phone's screen, or `photo()`                                                          |
| Art with a clear background: mascots, stickers, icons | `cutout()`: its own outline, a thick edge, light and shadow                               |
| Photos                                                | `photo()`: a thick print. A product photo is also what you build the product from         |
| A `.glb`                                              | `model()`                                                                                 |

What isn't there, you design, and `docs/plan.md` lists it under "made up". If the logo is missing, ask for it once and leave its place empty: don't draw one. Leave files as they are: no new colours, no redrawing, no cutting a logo into pieces.

## The commands

`LAUNCH` below is `uv run <this skill's folder>/scripts/launch.py`.

```bash
LAUNCH check                      # what is installed, what is missing
LAUNCH new my-film                # a film folder with a small working film in it: a camera
LAUNCH new my-film app            # the same for one moment in an app
LAUNCH new my-film world          # the same for an app about many things, in one bright room
LAUNCH brand my-film              # what is in the brand folder, and how to use each file
LAUNCH board my-film              # the storyboard, drawn in pencil from the real camera angles
LAUNCH views my-film photo.jpg    # the product from six sides, under its real photo
LAUNCH still my-film 0.8 2.3 10   # full quality pictures of those seconds, words included
LAUNCH sound my-film              # sound.wav, and its numbers
LAUNCH voice my-film take.m4a     # where each spoken line starts and ends
LAUNCH rough my-film              # the whole film, half size
LAUNCH rough my-film hero         # make one shot again, after changing it
LAUNCH final my-film              # full size
```

Run `check` first. If something is missing, say what it is for, where it comes from and how big it is, and let the person decide before installing. The first run also fetches two small Python packages.

Run `rough` and `final` in the background. They print how long is left after a few frames: tell the person that number, not a guess. One at a time.

## A film folder

```
my-film/
  brand/        the brand's own files: logo, font, screenshots, art
  film.json     every time and every word. Picture, words and sound all read it
  product.js    the product, built once
  film.js       one function for each shot
  sound.py      what plays on which beat
  docs/plan.md
  out/          storyboard, stills, frames, rough.mp4, final.mp4, sheet.png
```

`film.json` is the one ruler. Move a time there and the cut, the word and the hit move together. `new` fills the folder with a small film that works: a made-up camera, a made-up app with `app`, or a room full of things with `world`. Read its four files before writing your own: they show how a product, the shots and the sound are written. It is meant to be replaced, not reskinned: a stranger who has seen the starter shouldn't recognise it in your film.

### A shot

```js
hero(t, long) {                       // seconds since the shot began, and how long it lasts
  cap.position.y = 4 * ease(t, 0, 1); // move parts. They go back to where they were built before every frame
  return {
    camera: orbit({ at: [0, 6, 0], dist: 60, yaw: 30 - 4 * t, pitch: 10, mm: 85, f: 14 }),
    lights: [{ at: [-20, 40, 25], size: [30, 20], power: 6 }],
    dome: 0.1,
    ground: { color: "#141416", rough: 0.2, shine: 0.7 },
  };
}
```

A shot must depend on `t` and nothing else: no counters, no `Math.random()`, nothing kept from the last frame. Frames are made in any order and some are made again later.

## Look at it

The checks find black parts, frozen parts, words that are up too briefly and words that don't fit. They only know the words in `film.json`, not words that stand in the scene, and they cannot see ugly. Open `out/sheet.png` after every rough, and at least six full size frames: each side of every cut, the busiest moment and the end.

Then get fresh eyes. If you can start a helper that hasn't seen the conversation, give it only the sheet, six frames, the list of words with their times, and who the film is for. Ask it to retell the film in a sentence, give a score out of 10 and name the three worst moments. Whoever made a film always scores it too high. Fix those three once, then show the person. Don't go round again: their notes are worth more.

You can't hear. Say so, give the sound's numbers, and ask the person to listen.

## The post

Write the caption with the final, in the person's own way of talking:

- The first line is the moment or the promise, not "Excited to share".
- Say plainly how it was made: 3D in code, with which AI. No claim of "one prompt" unless it was.
- One link or one question at the end, never both.

Give them the text. Posting it is theirs to do, or needs their clear yes.

## Rules for every film

- **Never pretend to be the brand.** If it isn't their official ad, the last shot and the post both say "Concept ad, not made by <brand>".
- **Logos:** only the brand's own file, resized and nothing else. Never drawn from memory, never recoloured.
- **The product must be the product.** Build from photos and real measurements. If a detail is a guess, say which one. Never show a feature it doesn't have.
- **True claims only.** Every number on screen needs a source, kept in the plan.
- **No real people** without their yes: not their face, voice or name.
- **Ask before anything is downloaded, paid for or posted**, each time, with the name, source and size or price.
