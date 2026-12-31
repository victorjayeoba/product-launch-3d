#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.10"
# dependencies = ["numpy", "scipy"]
# ///
"""Makes the film, one step at a time.

  launch.py check                              what is installed and what is missing
  launch.py new <film> [app | world]           a new film folder with a small one that works: a product, an app close up, or an app in a world of things
  launch.py brand <film>                       what is in the film's brand folder, and how each file can be used
  launch.py board <film>                       the storyboard: every shot as a pencil drawing, on one sheet
  launch.py views <film> [photo]               the product alone from six sides, next to its real photo
  launch.py still <film> <second> [second...]  full quality pictures of those moments, words included
  launch.py voice <film> <recording>           where each spoken line starts and ends
  launch.py sound <film>                       makes sound.wav
  launch.py rough <film> [shot...]             the whole film at half size, quick
  launch.py final <film> [shot...]             the whole film at full quality

Naming shots makes only those again and keeps the rest. A stopped render carries on where it was."""
import http.server
import json
import mimetypes
import os
import re
import runpy
import shutil
import subprocess
import sys
import tempfile
import threading
import time
from glob import escape, glob
from urllib.parse import unquote, urlparse

HERE = os.path.dirname(os.path.abspath(__file__))
KINDS = {  # share of full size, photos added up for each frame, frames a second (None: the film's own)
    "still": (1, 160, None),
    "rough": (0.5, 24, 30),
    "final": (1, 96, None),
}


def chrome():
    known = [
        os.environ.get("CHROME"),
        "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
        "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
        *(shutil.which(n) for n in ("google-chrome", "google-chrome-stable", "chromium", "chromium-browser", "microsoft-edge")),
        *(f"{os.environ[p]}/{app}" for p in ("PROGRAMFILES", "PROGRAMFILES(X86)", "LOCALAPPDATA") if p in os.environ for app in ("Google/Chrome/Application/chrome.exe", "Microsoft/Edge/Application/msedge.exe")),
    ]
    return next((p for p in known if p and os.path.exists(p)), None)


def check():
    encoder = shutil.which("ffmpeg") and "libx264" in subprocess.run(["ffmpeg", "-hide_banner", "-encoders"], capture_output=True, text=True).stdout
    rows = [
        ("Chrome", chrome(), "draws every frame. Free, from google.com/chrome"),
        ("ffmpeg", "found" if encoder else None, "joins pictures and sound. Mac: brew install ffmpeg. Windows: winget install ffmpeg"),
        ("uv", "found", "runs these scripts"),
    ]
    for name, found, why in rows:
        print(f"{'ok     ' if found else 'MISSING'} {name:8} {found or why}")
    print(f"{shutil.disk_usage(os.path.expanduser('~')).free / 1e9:.0f} GB free. A 30 second film needs about 3")
    return all(found for _, found, _ in rows)


def open_film(folder):
    folder = os.path.abspath(folder)
    if not os.path.exists(f"{folder}/film.json"):
        raise SystemExit(f"No film.json in {folder}. Start one with: launch.py new {folder}")
    with open(f"{folder}/film.json", encoding="utf-8") as f:
        film = json.load(f)
    reached = 0
    for name, a, b, *_ in film["shots"]:
        if abs(a - reached) > 1e-6 or b <= a:
            raise SystemExit(f'Shot "{name}" runs from {a} to {b}, but the one before it ends at {reached}. Shots must follow each other without gaps')
        reached = b
    if abs(reached - film["seconds"]) > 1e-6:
        raise SystemExit(f"The shots end at {reached} s but the film is {film['seconds']} s")
    for a, b, text, *_ in film.get("words", []):
        need = 0.4 + 0.27 * len(text.split())
        if b - a < need - 0.05:
            print(f'LOOK: "{text}" is up for {b - a:.1f} s. People need about {need:.1f}')
    return folder, film


def brand(folder):
    """So that nothing gets made up that the brand already has."""
    import numpy as np

    files = sorted(p for p in glob(f"{escape(folder)}/brand/**/*", recursive=True) if os.path.isfile(p))
    if not files:
        raise SystemExit(f"{folder}/brand is empty. It is for the logo, the font, the colours, screenshots, photos and drawings")
    for path in files:
        name, end = os.path.relpath(path, folder).replace(os.sep, "/"), os.path.splitext(path)[1].lower()
        use = "read it"
        if end in (".woff2", ".woff", ".ttf", ".otf"):
            use = f'font. In film.json: "font": "{name}"'
        elif end in (".glb", ".gltf"):
            use = f'3D file: model("/film/{name}", size)'
        elif end == ".svg":
            with open(path, encoding="utf-8", errors="replace") as f:
                found = re.findall(r"#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b", f.read())
            colours = sorted(set(found), key=lambda c: -found.count(c))[:6]
            use = f"sharp at any size. Colours in it: {' '.join(colours) or 'none written as #hex'}"
        elif end in (".png", ".jpg", ".jpeg", ".webp"):
            size = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v", "-show_entries", "stream=width,height", "-of", "csv=p=0:s=x", path], capture_output=True, text=True).stdout.strip()
            raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-vf", "scale=256:256:flags=neighbor", "-frames:v", "1", "-pix_fmt", "rgba", "-f", "rawvideo", "-"], capture_output=True).stdout
            if not size or not raw:
                print(f"{name}: can't be opened. Ask for it again as a PNG")
                continue
            dots = np.frombuffer(raw, np.uint8).reshape(-1, 4)
            solid = dots[dots[:, 3] > 200][:, :3]
            colours, counts = np.unique(solid, axis=0, return_counts=True)
            main = [f"#{r:02x}{g:02x}{b:02x}" for n, (r, g, b) in sorted(zip(-counts, colours.tolist())) if -n > 0.03 * len(solid)][:5]
            use = f"{size}, {'clear background: cutout()' if (dots[:, 3] < 10).any() else 'no clear background: photo() or a screen'}{'. Main colours: ' + ' '.join(main) if main else ''}"
            if min(map(int, size.split("x"))) < 600:
                use += ". SMALL: ask for a bigger one if it will be seen close"
        elif end in (".pdf", ".ai", ".eps", ".psd", ".fig", ".sketch", ".heic", ".avif", ".tif", ".tiff"):
            use = "can't be used as it is. Ask for an SVG or PNG"
        print(f"{name}: {use}")


def shoot(folder, film, kind, wanted=(), size=None, samples=24, shutter=0.0, photo=None):
    """Opens a hidden browser that asks for frames until they are all made. wanted: (file name, second, frame number)"""
    out = f"{folder}/out" if kind in ("board", "views") else f"{folder}/out/frames/{kind}"
    os.makedirs(out, exist_ok=True)
    names = [n for n, *_ in wanted] or [f"{kind}.png"]
    left, said, state = list(wanted), [], {"last": time.time(), "made": 0, "done": False}
    roots = {"web": f"{HERE}/web", "film": folder}
    job = {"kind": kind, "size": size or film["size"], "samples": samples, "shutter": shutter, "photo": photo}

    class Desk(http.server.BaseHTTPRequestHandler):
        def log_message(self, *_):
            pass

        def answer(self, data=b"", kind="application/json", code=200):
            self.send_response(code)
            self.send_header("Content-Type", kind)
            self.send_header("Content-Length", str(len(data)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(data)

        def do_GET(self):
            path = unquote(urlparse(self.path).path).strip("/")
            if path == "job":
                return self.answer(json.dumps(job).encode())
            if path == "next":
                name, t, n = left.pop(0) if left else (None, 0, 0)
                return self.answer(json.dumps(name and {"name": name, "t": t, "seed": n}).encode())
            top, _, rest = (path or "web/page.html").partition("/")
            root = os.path.realpath(roots.get(top, HERE + "/web"))
            file = os.path.realpath(os.path.join(root, rest))
            if not file.startswith(root + os.sep) or not os.path.isfile(file):
                return self.answer(code=404)
            with open(file, "rb") as f:
                self.answer(f.read(), "text/javascript" if file.endswith(".js") else mimetypes.guess_type(file)[0] or "application/octet-stream")

        def do_POST(self):
            body = self.rfile.read(int(self.headers["Content-Length"] or 0))
            path = unquote(self.path).strip("/")
            state["last"] = time.time()
            if path == "said" and (text := body.decode(errors="replace")) not in said:
                said.append(text)
                if text.startswith("LOOK"):
                    print(text, flush=True)
            elif path.startswith("made/") and (name := path[5:]) in names:
                with open(f"{out}/{name}.part", "wb") as f:
                    f.write(body)
                os.replace(f"{out}/{name}.part", f"{out}/{name}")
                state["made"] += 1
            elif path == "done":
                state["done"] = True
            self.answer()

    class Hall(http.server.ThreadingHTTPServer):
        request_queue_size = 128  # a film may ask for many pictures at once, and only 5 may wait by default

    desk = Hall(("127.0.0.1", 0), Desk)
    threading.Thread(target=desk.serve_forever, daemon=True).start()
    began, told = time.time(), False
    first = began
    try:
        for _ in range(3):
            state.update(last=time.time(), done=False)
            with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as profile:
                graphics = ["--use-angle=metal"] if sys.platform == "darwin" else []
                browser = subprocess.Popen([chrome(), "--headless=new", "--remote-debugging-port=0", f"--user-data-dir={profile}", "--no-first-run", "--no-default-browser-check", "--ignore-gpu-blocklist", "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--disable-extensions", *graphics, f"http://127.0.0.1:{desk.server_port}/"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
                try:
                    while not state["done"] and browser.poll() is None and not any(s.startswith("ERROR") for s in said):
                        time.sleep(0.1)
                        if state["made"] == 1:
                            first = time.time()
                        if state["made"] >= 12 and not told:
                            pace = (time.time() - first) / (state["made"] - 1)
                            if (rest := pace * (len(names) - state["made"])) > 40:
                                print(f"{len(names)} frames, about {rest / 60:.0f} more minutes" if rest > 90 else f"{len(names)} frames, about {rest:.0f} more seconds", flush=True)
                            told = True
                        if time.time() - state["last"] > 120:
                            print("The browser stopped answering, starting it again", flush=True)
                            break
                finally:
                    browser.terminate()
                    try:
                        browser.wait(10)
                    except subprocess.TimeoutExpired:
                        browser.kill()
                        browser.wait()
            if wrong := [s for s in said if s.startswith("ERROR")]:
                raise SystemExit("\n".join(wrong))
            missing = [n for n in names if not os.path.exists(f"{out}/{n}")]
            if not missing:
                return said, time.time() - began
            left[:] = [w for w in wanted if w[0] in missing]
    finally:
        desk.shutdown()
    raise SystemExit(f"{len(missing)} of {len(names)} frames are missing. The browser said: {said or 'nothing'}")


def even(size, share):
    return [round(v * share / 2) * 2 for v in size]


def still(folder, film, *moments):
    share, samples, _ = KINDS["still"]
    wanted = [(f"{float(m):05.2f}s.png", float(m), i) for i, m in enumerate(moments)]
    for name, *_ in wanted:
        if os.path.exists(old := f"{folder}/out/frames/still/{name}"):
            os.remove(old)
    _, took = shoot(folder, film, "still", wanted, even(film["size"], share), samples, 0.6 / film["fps"])
    paths = [f"{folder}/out/frames/still/{n}" for n, *_ in wanted]
    print("\n".join(paths))
    if len(paths) > 1:
        across = 2 if film["size"][0] > film["size"][1] else 4
        wide = 960 if across == 2 else 480
        inputs = [x for p in paths for x in ("-i", p)]
        parts = "".join(f"[{i}]scale={wide}:-2[a{i}];" for i in range(len(paths)))
        tall = round(wide * film["size"][1] / film["size"][0] / 2) * 2
        places = "|".join(f"{i % across * wide}_{i // across * tall}" for i in range(len(paths)))
        subprocess.run(["ffmpeg", "-v", "error", "-y", *inputs, "-filter_complex", parts + "".join(f"[a{i}]" for i in range(len(paths))) + f"xstack=inputs={len(paths)}:layout={places}:fill=black", "-frames:v", "1", f"{folder}/out/stills.png"], check=True)
        print(f"{folder}/out/stills.png  all of them together")
    print(f"{took / len(paths):.0f} s each")


def make(folder, film, kind, *again):
    share, samples, fps = KINDS[kind]
    fps = fps or film["fps"]
    known = {name: (a, b) for name, a, b, *_ in film["shots"]}
    if unknown := set(again) - set(known):
        raise SystemExit(f"No shot called {', '.join(unknown)}. There is: {', '.join(known)}")
    frames = f"{folder}/out/frames/{kind}"
    total = round(film["seconds"] * fps)
    old = glob(f"{escape(frames)}/*.jpg")
    mine = [p for p in glob(f"{escape(folder)}/**/*.*", recursive=True) if p.endswith((".js", ".json", ".png", ".jpg", ".jpeg", ".webp", ".svg", ".glb", ".woff2", ".woff", ".ttf", ".otf")) and not re.search("/(out|docs)/", p[len(folder) :])]
    sources = mine + glob(f"{escape(HERE)}/web/*.js")
    changed = old and max(map(os.path.getmtime, sources)) > min(map(os.path.getmtime, old))
    if changed and not again:
        print("The film changed, so every frame is made again. To remake only some shots, name them")
    for path in old:
        n = int(os.path.basename(path)[:5])
        if n >= total or (changed and not again) or any(known[s][0] <= n / fps + 1e-6 < known[s][1] for s in again):
            os.remove(path)
    wanted = [(f"{n:05d}.jpg", n / fps, n) for n in range(total) if not os.path.exists(f"{frames}/{n:05d}.jpg")]
    if wanted:
        _, took = shoot(folder, film, kind, wanted, even(film["size"], share), samples, 0.6 / fps)
        print(f"{len(wanted)} frames in {took / 60:.1f} minutes")
    sound, path = f"{folder}/sound.wav", f"{folder}/out/{kind}.mp4"
    heard = ["-i", sound, "-c:a", "aac", "-b:a", "256k"] if os.path.exists(sound) else []
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-framerate", str(fps), "-i", f"{frames}/%05d.jpg", *heard, "-vf", "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p", "-c:v", "libx264", "-crf", "16", "-preset", "medium", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-movflags", "+faststart", "-t", str(film["seconds"]), path], check=True)
    look(folder, film, path, bool(heard))


def look(folder, film, path, heard):
    seen = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", path, "-vf", "blackdetect=d=0.2:pix_th=0.05,freezedetect=n=0.0005:d=0.7", "-an", "-f", "null", "-"], capture_output=True, text=True).stderr
    frames = int(re.findall(r"frame=\s*(\d+)", seen)[-1])
    print(f"{path}\n{frames} frames, {os.path.getsize(path) / 1e6:.0f} MB" + ("" if heard else ", NO SOUND: run launch.py sound first"))
    for what, find in (("black", r"black_start:([\d.]+) black_end:([\d.]+)"), ("standing still", r"freeze_start: ([\d.]+)[\s\S]*?freeze_end: ([\d.]+)")):
        for a, b in re.findall(find, seen):
            print(f"LOOK: {what} from {float(a):.1f} to {float(b):.1f} s")
    sheet = f"{folder}/out/sheet.png"
    across = 5 if film["size"][0] > film["size"][1] else 10
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", path, "-vf", f"fps=2,scale={2400 // across}:-2,tile={across}x{-(-round(film['seconds'] * 2) // across)}", "-frames:v", "1", sheet], check=True)
    print(f"{sheet}  two pictures a second, so each row is {across / 2:g} seconds. Open it and look")


def voice(recording):
    """Lines are split where the voice rests for a third of a second."""
    log = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", recording, "-af", "highpass=f=85,silencedetect=n=-38dB:d=0.32", "-f", "null", "-"], capture_output=True, text=True).stderr
    long = sum(float(n) * k for n, k in zip(re.search(r"Duration: (\d+):(\d+):([\d.]+)", log).groups(), (3600, 60, 1)))
    quiet = [(float(a), float(b)) for a, b in re.findall(r"silence_start: (-?[\d.]+)[\s\S]*?silence_end: ([\d.]+)", log)]
    edges = [0.0, *[x for pair in quiet for x in pair], long]
    print("Lines in the recording: starts, ends. Put these in sound.py with the second each is said")
    for a, b in zip(edges[::2], edges[1::2]):
        if b - a > 0.15:
            print(f"  ({max(0, a - 0.05):.2f}, {min(long, b + 0.08):.2f}, ),")


def main(what=None, *rest):
    if what == "check":
        raise SystemExit(not check())
    if what == "new" and rest:
        if os.path.exists(rest[0]) and os.listdir(rest[0]):
            raise SystemExit(f"{rest[0]} already has files in it")
        kind = rest[1] if len(rest) > 1 else "product"
        if not os.path.isdir(f"{HERE}/starters/{kind}"):
            raise SystemExit(f"There is no {kind} starter. There is: product, app, world")
        shutil.copytree(f"{HERE}/starters/{kind}", rest[0], dirs_exist_ok=True, ignore=shutil.ignore_patterns("__pycache__", "out", "sound.wav"))
        for more in ("docs", "brand"):
            os.makedirs(f"{rest[0]}/{more}", exist_ok=True)
        print(f"{rest[0]} is ready. It holds a small working film: change film.json, product.js, film.js and sound.py")
        return
    if what not in ("brand", "board", "views", "still", "voice", "sound", "rough", "final") or not rest or (what in ("voice", "still") and len(rest) < 2):
        raise SystemExit(__doc__)
    if what == "voice":
        return voice(rest[1])
    folder, film = open_film(rest[0])
    if what == "brand":
        return brand(folder)
    if what == "sound":
        os.environ["FILM"] = folder
        sys.path[:0] = [folder, HERE]
        runpy.run_path(f"{folder}/sound.py")
        return
    if not chrome():
        raise SystemExit("Chrome is missing. Get it free from google.com/chrome, or set CHROME to where it is")
    if what == "still":
        still(folder, film, *rest[1:])
    elif what in ("rough", "final"):
        make(folder, film, what, *rest[1:])
    else:
        photo = rest[1] if len(rest) > 1 else None
        if photo and not os.path.exists(f"{folder}/{photo}"):
            raise SystemExit(f"Put the photo in the film folder first: {folder}/{photo}")
        size = even(film["size"], 0.65) if what == "board" else [1600, 900]
        said, took = shoot(folder, film, what, size=size, samples=1 if what == "board" else 64, photo=photo)
        print(f"{folder}/out/{what}.png  ({took:.0f} s). Open it and look\n{said[0] if said else ''}")


if __name__ == "__main__":
    main(*sys.argv[1:])
