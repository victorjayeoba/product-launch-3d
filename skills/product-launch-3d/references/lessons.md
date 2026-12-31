# What goes wrong, and what to do

Each of these happened while making real films this way. The code already handles the ones marked _fixed_.

## The look

| What happened                                                      | Do this                                                                   |
| ------------------------------------------------------------------ | ------------------------------------------------------------------------- |
| A whole film was built before anyone saw it looked like a cartoon  | Stills first. Show them, wait for a yes                                   |
| The front of a silver product came out black                       | It reflected an empty room. A wide, weak box low in front                 |
| Lens glass turned bright teal, like a toy                          | Real coatings are faint. `coated()` as it is, _fixed_                     |
| The inside of a tube looked like a grey lid                        | Give it a real wall and a dark inside                                     |
| Leather looked like flat black paper                               | A light from the side, low, so the bumps catch it                         |
| The moment happened but nobody could see it                        | Light the inside of things too, and make the still of that exact second   |
| The first shot was beautiful for one second and black for the next | Slow the light down so it is still on the product at the cut              |
| A shiny part inside a dark hole shone like a coin                  | Reflections pass through walls. Give inside parts a dark, dull material   |
| The film opened on black, and so did its preview picture           | The first frame is what people see before they press play. Light it       |
| The main thing got lost as the crowd around it grew                | Move it with the camera so it stays big, and keep the rest half as bright |
| Labels in bubbles looked stuck on                                  | Tie words to the part with a thin line, or print them on the product      |
| Cards sliding over a plain page moved well and looked cheap        | Real objects at different depths, a lit wall, one colour. See `world.md`  |
| The brand's colour came out wrong                                  | Put the logo on top with `end.logo`, not in the 3D scene                  |

## The film

| What happened                                                  | Do this                                                                      |
| -------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| All parts flew apart together, like an explosion               | One after another, the front first. It then reads as a machine               |
| The same layout came back three times                          | Change side, distance or brightness at every cut                             |
| A bright hero shot of one slow turn looked like a stock mockup | Give it one event: a light that passes, a part that moves, a word that lands |
| Two seconds went by with nothing new                           | Something new at least every two seconds                                     |
| The first half second barely moved                             | The camera or the light is already moving on frame one                       |
| Three spoken lines played over one moving picture              | Each line gets its own thing on screen, made for that line                   |
| Things appeared out of nowhere halfway through a shot          | They slide in from outside the picture                                       |
| The button press was so small nobody saw it                    | It rises a little first, then goes down hard, and something changes          |
| A climbing number jumped back when a new shot began            | Work it out from the film's time, and test it at the cuts                    |
| Callouts were too small on a phone                             | 40 pixels or more at full size, and one at a time                            |
| A word was up while the picture was too busy                   | Words go on the empty side, in the calm half of the shot                     |

## The making

| What happened                                                                          | Do this                                                                          |
| -------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| Two renders at once were slower than one after the other                               | One at a time                                                                    |
| A bright wall flickered, though nothing on it moved                                    | Every frame is lit by the same set of light samples, _fixed_                     |
| A frame was different when it was made again                                           | A shot depends on `t` and nothing else                                           |
| A final was nearly started before the notes were in                                    | The final needs its own clear yes                                                |
| Everything was made in one very long chat, and most of the usage went on re-reading it | One new chat for each film. The film folder and `docs/plan.md` hold all it needs |
