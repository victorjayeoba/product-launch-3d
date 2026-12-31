# The sound

Energy isn't speed. It's contrast: the drums stop, so when they come back they hit.

## One family

One speed, one key, one drum kit, one bass, one chord sound, one echo. That is what `scripts/band.py` is. A folder of tracks and effects by different people always sounds like a folder of tracks by different people.

The drums, hits and whooshes are 25 recordings from [Sonic Pi](https://github.com/sonic-pi-net/sonic-pi/tree/dev/etc/samples), marked CC0: free for anything, paid work included. The bass and chords are made in code, tuned to them.

## Shape it like this

| Part of the film  | Sound                                                                       |
| ----------------- | --------------------------------------------------------------------------- |
| First seconds     | Almost nothing: one low hit, a held chord, one small sound for what happens |
| Before the moment | `rise`, ending exactly on the beat                                          |
| The moment        | `boom` and `groove` on the same frame the picture gets big                  |
| Middle            | Take something away once                                                    |
| The name          | A hit, then a long ring out                                                 |

**Everything seen makes one sound,** and its size matches: a dial is a tick, a lid is a snap, a whole product landing is a boom. The other way round too: a whoosh with nothing on screen makes people look for what they missed.

Three `boom`s in 15 seconds is the most. More, and none of them are big.

## Writing sound.py

`new` puts a working one in the film folder. Four functions place sounds, and `mix` joins them. Notes are counted in half steps up from a low F: 0 is the bass, 12 an octave up, 24 and more for chords. `root(beat)` gives back one note, `chord(beat)` a few, as `(24, 31, 34, 36)`:

- `music()`: `groove(from, to, root, chord)`, in beats
- `quiet()`: `pad(notes, from, to, level)` and anything held
- `seen()`: one sound for each thing on screen. The music makes room for these
- `hits()`: extra drums, such as `roll`

`at(beat)` gives the second, `beat_of(second)` gives the beat, `MARKS["snap"]` gives a time from `film.json`. Use marks and not typed numbers, so a moved shot takes its sound along.

`typing(film["typing"])` puts a key click on every letter that types itself, and `press(beat)` is a button going down. A finger tapping a screen is `put(recorded("tbd_perc_tap_1"), second, -12, on="peak")`. Leave the half second after a press silent: that is what makes it big.

`put(sound, second, level, pan, on="peak")` places anything. `recorded("perc_snap")` is one of the 25 files in `scripts/sounds/`. Levels are in dB: -9 is loud, -20 is behind, -26 is felt more than heard.

## The numbers

`LAUNCH sound` prints them:

|                           | Sounds like a cartoon | Aim for           |
| ------------------------- | --------------------- | ----------------- |
| Deep bass, under 80 Hz    | 11%                   | 35 to 60%         |
| Toy range, 250 to 1000 Hz | 63%                   | Under 30%         |
| Sparkle, above 4000 Hz    | 0.3%                  | 3 to 6%           |
| Loudness                  |                       | -14, done for you |

Too much deep bass: `deep=-3` on `groove`, and quieter booms. Too little: a longer groove.

The line of loudness numbers should have hills. If they are all within 3 of each other, nothing is happening: find somewhere to take the drums out.

Quiet still has to be heard on a phone. Between -28 and -20 is quiet, under -30 is gone: raise the `pad`. The half second after a press may go lower.

Avoid xylophones, bells, ukuleles, claps on every beat and cartoon pops, whatever the numbers say.

## A voice, if there is one

Most product films don't need one. If the idea does:

1. **Best: the person's own**, or someone who agreed, on a phone in a small soft room, a hand away from the mouth. Ask for the whole script twice, slowly, with a rest between lines.
2. A ready-made voice from a service they already use, if its terms allow it. Ask before using anything paid.

Never copy a real person's voice without their yes.

`LAUNCH voice my-film take.m4a` prints where each line starts and ends. Choose the best take of each, add the second it's said, and hand them to `mix`:

```python
mix(music, quiet, seen, hits, voice=("voice.wav", [(0.00, 1.30, 0.3), (1.50, 3.10, 1.72)]))
```

`mix` cleans the voice, evens it out and turns the band down while it speaks.
