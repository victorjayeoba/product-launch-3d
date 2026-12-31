# The look

## What makes it look cheap, and what to do

| Cheap                                      | Grown-up                                                                  |
| ------------------------------------------ | ------------------------------------------------------------------------- |
| Light from everywhere, no dark side        | One big light, one thin one behind, and real darkness between them        |
| Flat grey metal                            | Metal is a mirror: give it something bright and something dark to reflect |
| Razor sharp edges                          | Every edge slightly round, so it catches a thin line of light             |
| Everything in focus                        | One thing in focus                                                        |
| A product that spins and spins             | A quarter turn at most, and the light does the rest                       |
| Bouncing, popping, wobbling                | Heavy things: slow start, slow stop                                       |
| Glow, sparks, floating dots, colour washes | One plain background and one colour that means something                  |
| Five fonts and tiny labels                 | One typeface, big, and very few words                                     |

## Build the product

1. **Find real sizes first.** Search for the measurements, or measure from the photo against something known. Work in centimetres.
2. **Big shapes, then edges, then materials, then print, then tiny things.** Run `views` after each.
3. **Tiny things sell it:** screws, seams, a gap between two parts, numbers on a dial, a different finish on the button. Add at least five.
4. **Name the parts that will move** and put each in its own `group`.
5. **Put the photo beside it:** `LAUNCH views my-film photo.jpg`. Compare the outline first, then where parts sit, then colour. Fix until a stranger would say it is the same thing.

If they have a `.glb` file, use `model()` and spend the time on materials and light.

## Light it

Think of a dark room with softboxes in it. Each one lights the product and is also seen in its reflections. **On shiny things, you are not lighting the product, you are choosing what it reflects.**

- **Start with one.** Large, high, to one side. Get it right, then add.
- **A strip behind or beside** draws a bright line down the edge. This is the look people call premium.
- **Front of a metal thing is black?** It is reflecting the empty dark in front of it. Put a wide, weak box low in front (`at: [22, -4, 44], size: [44, 34], power: 1.5`). It may sit below the table: only reflections see it.
- **Glass and lenses** need one crisp box to reflect, up and to the side. That window shape is what says "glass".
- **`dome`** is the light from everywhere. 0.01 to 0.15 for dark shots, 0.3 to 0.5 for bright ones. Too much and all the shape goes.
- **Moving a light is a shot.** A strip sliding along a dark product is the best first two seconds there is.

Brightness that works, for a product about 12 cm wide with lights 40 to 60 cm away:

| Shot                     | Lights                                                               | dome | ground                              |
| ------------------------ | -------------------------------------------------------------------- | ---- | ----------------------------------- |
| Black, one strip sliding | `[5, 60]` behind and above, power 9                                  | 0.01 | `#0b0b0d`, shine 0.6                |
| Dark, whole product      | top `[44, 20]` 7, sides `[12, 44]` 8 and 6, low front `[44, 34]` 1.5 | 0.12 | `#141416`, rough 0.22, shine 0.75   |
| Bright studio            | key `[34, 34]` 6.5, side `[10, 40]` 6, behind `[40, 12]` 5           | 0.32 | `#c9c5bd`, rough 0.7, exposure 1.12 |

Lights twice as far away need four times the size or power. A product five times bigger needs everything five times bigger and further, with the same power.

## The camera

- Long lenses for products: `mm` 85 to 135. Short ones (35 and under) bend straight edges.
- **What fits in the picture:** its height is 24 × `dist` / `mm` in cm, and its width follows from the shape of the film. At `dist` 60 and `mm` 85 that is 17 cm high, 30 wide on a wide film and only 9.5 on a tall one. So a tall film needs almost twice the distance for the same thing.
- `f` is how much is in focus. Whole product: 14 to 22. A detail: 4 to 8. Set `focus` on the thing that matters.
- Always moving, never much. 5 to 15 degrees in a shot is plenty.
- Leave room for the words. The product goes on one side, the words on the other.

## Colour

Pick the background from the product, not from taste: its own colour, darker or lighter. Keep one strong colour for one thing, the button or the logo, and nothing else gets it.

Logos go on top through `end.logo`, where their colours stay exact, or on the product with `print()`.

## The stills

Make four to six: the first second, the moment, the hardest shot, the end. Put them on one sheet and ask what is weakest. Look for something black that should have shape, something floating, metal that looks like grey plastic, words over a busy part, and anything a stranger couldn't name.
