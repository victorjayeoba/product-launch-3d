"""The sound, in beats. Run: launch.py sound <film>"""
from band import *

SNAP, APART, HOME, WHOLE, NAME = (beat_of(MARKS[m]) for m in ("snap", "apart", "home", "whole", "name"))
CHORDS = {0: (24, 31, 34, 36), -4: (20, 24, 31, 36), 3: (27, 31, 34, 39)}
ROOTS = [(0, 0), (APART + 4, -4), (WHOLE, 3), (NAME, 0)]  # from this beat, this bass note
root = lambda beat: [n for b, n in ROOTS if b <= beat][-1]
chord = lambda beat: CHORDS[root(beat)]


def music():
    groove(APART, HOME, root, chord, deep=-6)
    groove(WHOLE, NAME, root, chord, busy=True, deep=-6)


def quiet():
    put(band(recorded("ambi_glass_hum"), 120, 3000), 0, -26, fade=1)
    pad((12, 19, 24, 31), 0, APART, -20)
    put(saws((0, 12, 19, 24, 27, 31), 2.4, 3800), at(NAME), -11, fade=1.2)


def seen():
    """Everything you see makes one sound."""
    boom(0, -11)
    for k in range(6):  # the blades closing
        put(recorded("elec_tick"), at(SNAP - 2 + k / 4), -26 + k, 0.2 * (-1) ** k)
    rise(SNAP, 2.5, -15)
    put(recorded("perc_snap"), at(SNAP), -9)
    put(recorded("elec_tick"), at(SNAP), -10)
    boom(APART, -7)
    put(band(recorded("ambi_swoosh"), 150), at(APART + 1.2), -15, -0.3, on="peak")
    put(band(recorded("perc_swoosh"), 200), at(HOME), -14, 0.3, on="peak")
    put(recorded("elec_soft_kick"), at(WHOLE - 0.2), -9)
    boom(WHOLE, -5)
    boom(NAME, -7)


def hits():
    roll([HOME - 1 + k / 4 for k in range(4)])


mix(music, quiet, seen, hits)
# With a voice: mix(music, quiet, seen, hits, voice=("voice.wav", [(0.0, 1.3, 0.3), ...]))
