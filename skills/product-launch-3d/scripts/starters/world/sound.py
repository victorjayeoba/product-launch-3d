"""The sound, in beats. Two beats are one second. Run: launch.py sound <film>"""
from band import *

POP, SHUT, SELL, NAME = (beat_of(MARKS[m]) for m in ("pop", "shut", "sell", "name"))
OFFERS = [beat_of(s) for s in MARKS["offers"]]
CHORDS = {0: (24, 31, 34, 36), -4: (20, 24, 31, 36), 3: (27, 31, 34, 39)}
ROOTS = [(0, 0), (POP + 2, -4), (SHUT, 3), (OFFERS[1], -4), (NAME, 0)]  # from this beat, this bass note
root = lambda beat: [n for b, n in ROOTS if b <= beat][-1]
chord = lambda beat: CHORDS[root(beat)]


def swish(second, level, pan=0.0, low=250):
    put(band(recorded("perc_swoosh"), low), second, level, pan, on="peak")


def tap(second, level, pan=0.0):
    put(band(recorded("tbd_perc_tap_1"), 250), second, level, pan, on="peak")


def music():
    groove(POP, SHUT - 1, root, chord, deep=-3)
    groove(OFFERS[0], SELL - 1, root, chord, busy=True, deep=-3)
    put(saws((0, 12, 19, 24, 27, 31, 36), 1.9, 4600), at(NAME), -9, fade=1.2)


def quiet():
    pad((12, 24, 31, 34), 0, POP, -14)
    pad((15, 22, 27, 34), SHUT - 1, OFFERS[0], -15)
    pad((8, 20, 24, 31), SELL - 1, NAME, -14)


def seen():
    """Everything you see makes one sound."""
    press(0, -12)
    swish(0.62, -10, 0.4)  # the phone swings in
    for i, second in enumerate((0.2, 0.3, 0.4, 0.86, 0.98, 1.1, 1.22)):  # the first words
        tap(second + 0.05, -17 + i % 2, -0.6 + 0.1 * i)
    for i in range(10):  # each bubble bursts
        tap(MARKS["pop"] - 0.12 + 0.03 * (i * 7 % 10), -15 + i % 3, (-0.7, 0.7, -0.2, 0.4)[i % 4])
    boom(POP, -6)
    swish(at(POP) + 0.34, -7, -0.3)
    for i in range(3):
        tap(at(POP) + 0.47 + 0.09 * i, -17, -0.3 + 0.3 * i)
    put(band(recorded("ambi_swoosh"), 180), at(SHUT) - 0.12, -10, 0, on="peak")  # the ring shuts
    press(SHUT, -6)
    swish(at(SHUT) + 0.2, -15, 0.3)
    for i, beat in enumerate(OFFERS):  # each offer lands
        side = (-0.6, 0.6, -0.4)[i]
        swish(at(beat) - 0.12, -12 + i, side, 500)
        put(recorded("perc_snap"), at(beat), -11 + i, side)
        put(tone(7 + 3 * i, 0.16, 1.4) * np.exp(-seconds(0.16) * 18), at(beat), -9)
    swish(at(SELL) - 0.45, -20, 0.5, 600)  # the pointer
    press(SELL, -4)
    put(band(recorded("ambi_swoosh"), 180), at(SELL) + 0.42, -5, 0, on="peak")  # red runs across the wall
    for i in range(2):  # Sold, $210
        tap(at(SELL) + 0.26 + 0.07 * i, -13 + 2 * i)
    swish(at(SELL) + 0.88, -13, -0.3)  # the phone drops
    boom(NAME, -2)
    for i in range(5):  # the last line
        tap(at(NAME) + 0.55 + 0.09 * i, -20, -0.3 + 0.15 * i)


def hits():
    roll([POP - 0.5, POP - 0.25], -20)
    roll([SELL - 1 + k / 4 for k in range(4)], -20)


mix(music, quiet, seen, hits)
