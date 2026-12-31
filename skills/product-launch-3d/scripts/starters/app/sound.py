"""The sound, in beats. Run: launch.py sound <film>"""
from band import *

PRESS, STREET, YES, PHONE = (beat_of(MARKS[m]) for m in ("press", "street", "yes", "phone"))
CHORDS = {0: (24, 31, 34, 36), -4: (20, 24, 31, 36), 3: (27, 31, 34, 39)}
ROOTS = [(0, 0), (STREET + 4, -4), (YES, 3), (PHONE, 0)]  # from this beat, this bass note
root = lambda beat: [n for b, n in ROOTS if b <= beat][-1]
chord = lambda beat: CHORDS[root(beat)]


def music():
    groove(STREET, YES, root, chord, deep=-6)
    groove(YES, PHONE, root, chord, busy=True, deep=-6)


def quiet():
    put(band(recorded("ambi_glass_hum"), 120, 3000), 0, -26, fade=1)
    pad((12, 19, 24, 31), 0, PRESS, -15)
    put(saws((0, 12, 19, 24, 27, 31), 2.4, 3800), at(PHONE), -11, fade=1.2)


def seen():
    """Everything you see makes one sound."""
    typing(film["typing"])
    press(PRESS)
    rise(STREET, 1, -16)
    boom(STREET, -6)
    for k in range(3):  # houses going past, left and right
        put(band(recorded("perc_swoosh"), 200), at(STREET) + 0.5 + 0.9 * k, -14, 0.6 * (-1) ** k, on="peak")
    for i in range(40):  # the lamps coming on, closer and closer together
        u = (i / 40) ** 0.6
        put(recorded("elec_tick"), at(YES) + 0.1 + 2 * u, -36 + 6 * u, 0.8 * np.sin(i * 2.3))
    boom(YES, -8)
    boom(PHONE, -5)


def hits():
    roll([PHONE - 1 + k / 4 for k in range(4)])


mix(music, quiet, seen, hits)
# With a voice: mix(music, quiet, seen, hits, voice=("voice.wav", [(0.0, 1.3, 0.3), ...]))
