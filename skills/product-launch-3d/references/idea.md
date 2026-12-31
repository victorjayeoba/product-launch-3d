# The idea and the storyboard

## One idea

Say the film in one sentence, with the product doing the work. If the sentence needs an "and", there are two ideas: pick one.

Good places to look:

- **The moment.** The one thing the product does that people want to see again: a shutter closing, a lid clicking, a message landing. Build the whole film towards it.
- **The inside.** What people never get to see. Take it apart, then put it back.
- **The edge.** Start so close that nobody knows what it is. Let them find out.
- **The promise, taken literally.** "Lasts all day": one light goes round it from morning to night.
- **The size.** Make something small feel like a building, or something heavy float.

For an app or a website, `app.md` has its own way of finding the idea.

Offer one idea you believe in and say why. If it is middling, say so before building it.

## The shape that works

| Part               | How long      | What it does                                               |
| ------------------ | ------------- | ---------------------------------------------------------- |
| Hook               | 2 to 3 s      | A strange, beautiful close-up. Already moving on frame one |
| What it is         | 2 to 4 s      | The product, clearly                                       |
| The moment         | 4 to 8 s      | The one thing, shown properly. The drums land here         |
| One or two reasons | 2 to 4 s each | A detail each. Never a list                                |
| The end            | 3 to 5 s      | The whole product, its name, one line, where to get it     |

Leave rows out before you rush them. 12 seconds of three good shots beats 30 seconds of ten.

## Every shot needs a reason and a difference

Give each shot one job. Then check each one against the shot before it: at least two of these must change, or it feels like a slideshow.

- How close it is: detail, part, whole
- Dark or bright
- Which side we see
- What moves: the camera, the light, or the product
- Fast or slow

Cut on the beat. At 120 beats a minute a beat is half a second, so cuts on whole and half seconds land by themselves. Put the biggest moments on whole bars, every 2 seconds at that speed, because the drum pattern starts there.

## Words

- Two to five at a time, and few of them. The film should make sense with none.
- Say what the picture can't. Never "metal body" over a metal body.
- About a third of a second for each word, plus a little.
- The last line is short enough for a T-shirt.
- **Tall films:** the apps put their own buttons and text over the bottom quarter, the right edge and the very top. The built-in places avoid them. Keep the product's name out of there too, and check on a real phone before posting.

## The storyboard

1. Write `film.json`: the shots, what happens in each, the words and the sound. Every shot row is `[name, from, to, "what we see", "what we hear"]`.
2. Build a stand-in of the product in `product.js`: right size and proportions, a few plain blocks and tubes. Ten minutes, not an hour.
3. Write the cameras in `film.js`. No lights yet.
4. `LAUNCH board my-film` draws every shot in pencil, from those cameras. Each drawing is from the middle of the shot. For another moment add `"board": { "hero": 0.9 }` to `film.json`, from 0 (start) to 1 (end).

Nothing here is thrown away: the drawings use the film's real cameras, so a yes on the storyboard is a yes on the framing.

The pencil shows shapes, labels, screens and the words where they will sit, not colour or light. If a shot is about a lamp, say so in "what we see". Look for words lying over the product: move one of them now.

Look at the sheet as a stranger. Can they say what the product is, and which moment is the big one?

## docs/plan.md

One page: the idea in a sentence, the moment people will remember, what is real and where it was checked, what is still needed, and what you guessed. The shot table is already in `film.json`, so don't write it twice.
