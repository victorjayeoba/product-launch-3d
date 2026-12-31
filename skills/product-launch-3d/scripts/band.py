"""The band: one drum kit, one bass, one chord sound and one echo, so everything belongs together.
A film's sound.py places sounds with these, then calls mix()."""
import json
import os
import subprocess
from functools import cache

import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, fftconvolve, sosfilt

HERE = os.path.dirname(os.path.abspath(__file__))
FILM = os.environ["FILM"]
with open(f"{FILM}/film.json", encoding="utf-8") as f:
    film = json.load(f)
SECONDS, MARKS = film["seconds"], film["marks"]
SR = 48000
KEY = 43.654  # low F. Every pitch below is counted in semitones from here
rng = np.random.default_rng(5)
track = np.zeros((0, 2))


def load(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).astype(float)


recorded = cache(lambda name: load(f"{HERE}/sounds/{name}.flac"))
seconds = lambda s: np.arange(int(s * SR)) / SR
hz = lambda n: KEY * 2 ** (n / 12)
at = lambda beat: beat * 60 / film["bpm"]  # the second a beat falls on
beat_of = lambda second: second * film["bpm"] / 60


def band(x, low=None, high=None):
    """Keep only what is between two pitches in Hz."""
    if low:
        x = sosfilt(butter(4, low, "highpass", fs=SR, output="sos"), x, axis=0)
    if high:
        x = sosfilt(butter(4, high, "lowpass", fs=SR, output="sos"), x, axis=0)
    return x


def noise(long):
    return rng.normal(0, 1, (int(long * SR), 2))


def put(x, when, level, pan=0.0, on="start", fade=0.03):
    """Place a sound at a second in the film. on="peak" lands its loudest moment there instead of its start."""
    x = x if x.ndim == 2 else np.repeat(x[:, None], 2, 1)
    x = x / np.abs(x).max() * 10 ** (level / 20) * np.array([min(1, 1 - pan), min(1, 1 + pan)])
    n = min(int(fade * SR), len(x))
    x[-n:] *= np.linspace(1, 0, n)[:, None]
    loud = np.convolve(np.abs(x).max(1), np.ones(240) / 240, "same")
    i = int(when * SR) - (int(loud.argmax()) if on == "peak" else 0)
    a, b = max(i, 0), min(i + len(x), len(track))
    if a < b:
        track[a:b] += x[a - i : b - i]


def tone(n, long, bend=0.0):
    return np.sin(2 * np.pi * np.cumsum(hz(n) * (1 + bend * np.exp(-seconds(long) * 30))) / SR)


def saws(notes, long, bright, spread=0.011):
    """The chord sound: a wide stack of saw waves that starts bright and closes quickly."""
    t = seconds(long)
    side = lambda s: sum(((hz(n) * (1 + d * spread) * t + (n * 0.37 + i * 0.21 + s * 0.13) % 1) % 1) * 2 - 1 for n in notes for i, d in enumerate((-1, -0.45, 0, 0.5, 1)))
    x = np.stack([side(0), side(1)], 1)
    fade = lambda k: np.exp(-t * k)[:, None]
    return band(x, 160, 700) * fade(4 / long) + band(x, 160, bright) * fade(9.6 / long)


# The kit. Every one takes the beat it lands on

def kick(beat, level=-8):
    put(tone(1, 0.3, 2.6) * np.exp(-seconds(0.3) * 9), at(beat), level)
    put(band(recorded("bd_haus"), 60), at(beat), level - 2)
    put(band(recorded("bd_tek"), 1500), at(beat), level - 9, fade=0.01)


def snap(beat, level=-12):
    put(band(recorded("sn_dolf"), 180), at(beat), level)
    put(recorded("perc_snap"), at(beat), level - 3)


def hat(beat, level=-20, pan=0.0):
    put(band(recorded("hat_zild"), 6000), at(beat), level, pan, fade=0.01)


def roll(beats, level=-22):
    """A snare roll that gets louder, into a stop or a big hit."""
    for k, beat in enumerate(beats):
        put(band(recorded("elec_hi_snare"), 250), at(beat), level + k * 0.75, 0.25 * (-1) ** k, fade=0.01)


def bass(beat, n, beats, level=-12):
    long = (at(beats) - at(0)) * 0.92
    t = seconds(long)
    phase = 2 * np.pi * hz(n) * t
    growl = np.sin(phase + (0.5 + 2.6 * np.exp(-t * 11)) * np.sin(phase))
    put((0.8 * np.sin(phase) + 0.9 * band(growl, 90, 2600)) * np.minimum(1, t / 0.004), at(beat), level, fade=0.02)


def boom(beat, level=-4):
    """The big hit. Use it when the picture changes size, not on every cut."""
    deep = recorded("misc_cineboom")
    deep = deep[np.abs(deep).max(1).argmax() - 240 :]
    put(band(deep, 28), at(beat), level - 3, fade=0.5)
    put(tone(0, 1.0, 1.8) * np.exp(-seconds(1.0) * 4), at(beat), level - 2, fade=0.2)
    put(band(recorded("perc_impact1"), 200), at(beat), level - 5, on="peak")
    put(band(recorded("drum_splash_hard"), 3000), at(beat), level - 14)


def rise(beat, beats, level=-11):
    """Climbs for some beats and ends exactly on this one."""
    long = at(beats) - at(0)
    t = seconds(long)
    air = band(noise(long), 900) * (t / long)[:, None] ** 2.6
    whistle = np.sin(2 * np.pi * np.cumsum(220 * 8 ** (t / long)) / SR) * (t / long) ** 3 * 0.35
    put(air / np.abs(air).max() + whistle[:, None], at(beat - beats), level, fade=0.012)
    put(band(recorded("drum_cymbal_open"), 2500)[::-1], at(beat) - 0.012, level - 3, on="peak", fade=0.01)


def typed(line):
    """The second each letter lands. The same sum as typed() in screens.js, so the clicks fall on the letters."""
    text = line["text"]
    gaps = [0, *(1 + 0.45 * np.sin(i * 1.7) + 0.9 * (text[i - 1] == " ") for i in range(1, len(text)))]
    return line["from"] + (line["to"] - line["from"]) * np.cumsum(gaps) / sum(gaps)


def typing(line, level=-15):
    """A heavy key for every letter: a tap on top, a small thump under it."""
    for i, (second, letter) in enumerate(zip(typed(line), line["text"])):
        soft, pan = 4 * (letter == " "), 0.25 * np.sin(i * 2.4)
        put(band(recorded("tbd_perc_tap_1"), 300), second, level - soft + 1.5 * np.sin(i * 1.7), pan, on="peak")
        put(tone(5 + i % 3, 0.09, 1.2) * np.exp(-seconds(0.09) * 40), second, level - 2 - soft, pan)


def press(beat, level=-7):
    """A button going down: deep, short, final."""
    put(tone(1, 0.35, 2.2) * np.exp(-seconds(0.35) * 11), at(beat), level)
    put(recorded("perc_snap"), at(beat), level - 5)
    put(recorded("elec_soft_kick"), at(beat), level - 2)


def heartbeat(beat, level=-12):
    put(tone(0, 0.25, 0.8) * np.exp(-seconds(0.25) * 12), at(beat), level)


def pad(notes, a, b, level=-16):
    """A soft held chord from beat a to beat b, for the quiet places."""
    long = at(b) - at(a)
    held = np.exp(4 * seconds(long) / long)[:, None]  # saws() dies away on its own, and a held chord must not
    swell = np.sin(np.linspace(0, np.pi, int(long * SR)))[:, None] ** 0.5
    put(band(saws(notes, long, 900, 0.006), 90, 1100) * held * swell, at(a), level, fade=0.4)


def groove(a, b, root, chord, busy=False, deep=0):
    """Drums, bass and chords from beat a up to beat b. root(beat) and chord(beat) give the notes. deep: turns kick and bass up or down, in dB."""
    for q in range(round(a * 4), round(b * 4)):
        beat, n = q / 4, root(q / 4)
        high = chord(beat)
        if q % 4 == 0 or q % 16 in ((7, 14) if busy else (10,)):
            drums.append((kick, beat, -8 + deep))
        if q % 8 == 4:
            drums.append((snap, beat))
        drums.append((hat, beat, (-17, -26, -20, -25)[q % 4] + busy * 2, 0.3 if q % 2 else -0.2))
        if q % 16 in (0, 3, 6, 10, 12):
            bass(beat, n, 0.7 if q % 16 != 12 else 0.9, -12 + deep)
        put(saws([high[(q * 3) % 4] + 12 * (q % 8 > 5)], 0.2, 5200), at(beat), -18 + 3 * busy, 0.35 * np.sin(q), fade=0.02)
        if q % 16 in (2, 8, 11):
            put(saws(high, 0.42, 7000), at(beat), -11 + busy, fade=0.04)


drums = []  # groove() fills this, and mix() plays it on its own track so the music can duck under it


def room(x, long, decay, wet):
    tail = band(noise(long) * np.exp(-seconds(long) / decay)[:, None], 200, 6000)
    tail /= np.sqrt((tail**2).sum(0))
    return x + wet * np.stack([fftconvolve(x[:, c], tail[:, c])[: len(x)] for c in (0, 1)], 1)


def balance(x, curve):
    """Turn parts of the sound up or down: {pitch in Hz: dB}."""
    f = np.fft.rfftfreq(len(x), 1 / SR)
    gain = 10 ** (np.interp(np.log(np.maximum(f, 20)), np.log(list(curve)), list(curve.values())) / 20)
    return np.fft.irfft(np.fft.rfft(x, axis=0) * gain[:, None], len(x), axis=0)


def follow(x, fall):
    """How loud a sound is over time: jumps up at once, falls away in `fall` seconds."""
    step = 240
    e = np.abs(x).max(1)[: len(x) // step * step].reshape(-1, step).max(1)
    keep = np.exp(-step / SR / fall)
    for i in range(1, len(e)):
        e[i] = max(e[i], e[i - 1] * keep)
    return np.interp(np.arange(len(x)), np.arange(len(e)) * step, e)[:, None]


def played(play):
    global track
    track = np.zeros((int(SR * SECONDS), 2))
    play()
    return track


def spoken(path, lines):
    """The voice, cut into lines. lines: (starts, ends in the recording, said at this second of the film)"""
    take = band(load(os.path.join(FILM, path)), 85)
    out = np.zeros((int(SR * SECONDS), 2))
    for a, b, when in lines:
        line = take[int(a * SR) : int(b * SR)].copy()
        line[:480] *= np.linspace(0, 1, 480)[:, None]
        line[-960:] *= np.linspace(1, 0, 960)[:, None]
        i = int(when * SR)
        n = min(len(line), len(out) - i)
        out[i : i + n] += line[:n]
    out = band(out, None, 12000) + 0.35 * band(out, 3000, 9000)
    out = out / np.maximum(follow(out, 0.12), 0.12) ** 0.45
    return out * 0.7 / np.abs(out).max()


def mix(music, quiet, seen, hits=None, voice=None, under=None):
    """music, quiet, seen and hits are functions that place sounds. voice: (file, lines). Writes sound.wav.
    under: (from, to) in beats where the whole band sounds like it is under water."""
    drums.clear()
    tune = played(music)
    beat = played(lambda: ([play(*rest) for play, *rest in drums], hits and hits()))
    calm, events = played(quiet), played(seen)
    tune = tune * (1 - 0.75 * np.clip(follow(beat, 0.09) / 0.5, 0, 1))  # the music steps back on every drum
    bed = np.tanh(1.1 * beat) + 2.1 * tune + 0.9 * calm
    if under:
        a, b = map(at, under)
        wet = np.interp(seconds(SECONDS), [a - 0.02, a + 0.05, b - 1.0, b - 0.02, b], [0, 1, 1, 0.75, 0])[:, None]
        bed = bed * (1 - wet) + 1.35 * band(bed, None, 420) * wet
    out = room(bed, 1.2, 0.18, 0.1) + room(events, 2.6, 0.55, 0.3)
    if voice:
        words = spoken(*voice)
        out *= 1 - 0.52 * np.clip(follow(words, 0.18) / 0.35, 0, 1)
        out += room(words, 1.0, 0.14, 0.06)
    low = band(out, None, 140)
    out += low.mean(1, keepdims=True) - low  # deep bass stays in the middle, so it hits hard on every speaker
    out = balance(out, {25: -6, 45: -1, 70: -1.5, 150: -5, 300: 0, 600: 3, 2500: 3.5, 9000: 3})
    end = int(0.5 * SR)
    out[-end:] *= np.linspace(1, 0, end)[:, None]
    master(out)


def loudness(path):
    log = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", path, "-af", "ebur128=peak=true:framelog=quiet", "-f", "null", "-"], capture_output=True, text=True).stderr
    return [float(log.split(key)[-1].split()[0]) for key in ("I:", "Peak:")]


def master(out):
    """For upload: -14 LUFS, peaks under -1 dB."""
    raw, done = f"{FILM}/out/sound-raw.wav", f"{FILM}/sound.wav"
    os.makedirs(f"{FILM}/out", exist_ok=True)
    wavfile.write(raw, SR, out.astype(np.float32))
    gain = -14 - loudness(raw)[0]
    for _ in range(4):
        chain = f"volume={gain}dB,aresample=192000,alimiter=limit=0.82:attack=3:release=60:level=false,aresample={SR}"
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", raw, "-af", chain, "-c:a", "pcm_s24le", done], check=True)
        level, peak = loudness(done)
        if abs(level + 14) <= 0.1:
            break
        gain += -14 - level
    os.remove(raw)
    print(f"sound.wav: {level} LUFS, peak {peak} dB")
    fingerprint(load(done))


def fingerprint(x):
    """What makes it sound grown-up or like a toy, in numbers."""
    power = np.abs(np.fft.rfft(x.mean(1))) ** 2
    f = np.fft.rfftfreq(len(x), 1 / SR)
    share = lambda a, b: 100 * power[(f >= a) & (f < b)].sum() / power[(f >= 25) & (f < 16000)].sum()
    print(f"deep bass (under 80 Hz) {share(25, 80):.0f}%   toy range (250 to 1000 Hz) {share(250, 1000):.0f}%   sparkle (above 4000 Hz) {share(4000, 16000):.1f}%")
    loud = [20 * np.log10(np.sqrt((x[int(s * SR) : int((s + 0.5) * SR)] ** 2).mean()) + 1e-6) for s in np.arange(0, len(x) / SR - 0.4, 0.5)]
    print("loudness every half second: " + " ".join(f"{v:.0f}" for v in loud))
