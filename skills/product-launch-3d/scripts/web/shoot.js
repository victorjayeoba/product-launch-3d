// Runs inside the hidden browser: asks for a frame, makes it, sends it back, until there are none left.
import { orbit, studio } from "studio";
import { FONT, paper } from "parts";

const say = (text) => fetch("/said", { method: "POST", body: text });
addEventListener("error", (e) =>
  say(`ERROR ${e.message} (${(e.filename ?? "").split("/").pop()}:${e.lineno})`),
);
addEventListener("unhandledrejection", (e) => say(`ERROR ${e.reason?.stack ?? e.reason}`));

const smooth = (u) => 1 - (1 - Math.min(1, Math.max(0, u))) ** 4;

const film = await (await fetch("/film/film.json")).json();
const job = await (await fetch("/job")).json();
const [FW, FH] = film.size;
const small = Math.min(FW, FH) / 1080;
if (film.font)
  document.fonts.add(await new FontFace("Film", `url(/film/${film.font})`, { weight: "100 900" }).load());
const logo = film.end?.logo && Object.assign(new Image(), { src: `/film/${film.end.logo}` });
await logo?.decode();

const [W, H] = job.size;
const gl = paper(W, H);
const set = studio(gl, [W, H], job.samples);
const page = paper(W, H);
const g = page.getContext("2d");

const { default: build } = await import("/film/film.js");
const shots = await build(set, film);
set.remember();
for (const [name] of film.shots)
  if (!shots[name]) throw new Error(`film.json has a shot called "${name}" but film.js doesn't`);

const shotAt = (t) => film.shots.find(([, a, b]) => t >= a && t < b) ?? film.shots.at(-1);

let pencil; // the storyboard writes everything in one dark colour

// One line of type sliding up from behind an edge, and leaving the same way
function type(text, x, y, size, t, a, b, { align = "left", color = film.ink ?? "#fff", weight = 600 } = {}) {
  const [come, go] = [smooth((t - a) / 0.45), smooth((t - b + 0.18) / 0.18)];
  if (t < a || t >= b) return;
  g.font = `${weight} ${size}px ${FONT}`;
  g.textAlign = align;
  g.textBaseline = "alphabetic";
  g.fillStyle = pencil ?? color;
  const wide = g.measureText(text).width;
  if (wide > FW * 0.92) say(`LOOK: "${text}" is wider than the picture`);
  g.save();
  g.beginPath();
  g.rect(0, y - size * 0.98, FW, size * 1.28);
  g.clip();
  g.globalAlpha = Math.min(1, (t - a) / 0.12) * (1 - go);
  g.fillText(text, x, y + size * 1.1 * (1 - come));
  g.restore();
}

// On tall films the apps cover the bottom quarter, the right edge and the very top
const tall = FH > FW * 1.5;
const PLACES = {
  low: () => [FW * (tall ? 0.07 : 0.05), FH * (tall ? 0.72 : 0.915), "left"],
  left: () => [FW * (tall ? 0.07 : 0.05), FH * 0.5, "left"],
  right: () => [FW * (tall ? 0.86 : 0.95), FH * 0.5, "right"],
  top: () => [FW * 0.5, FH * 0.16, "center"],
  middle: () => [FW * 0.5, FH * 0.52, "center"],
};

function words(t) {
  for (const [a, b, text, place = "low", size = 84, color] of film.words ?? []) {
    const lines = text.split("\n");
    const [x, y, align] = PLACES[place]();
    const step = size * small * 1.08;
    const top = place === "low" ? y - step * (lines.length - 1) : y - (step * (lines.length - 1)) / 2;
    lines.forEach((line, i) =>
      type(line, x, top + step * i, size * small, t, a + i * 0.07, b, { align, color }),
    );
  }
  const end = film.end;
  if (!end || t < end.at) return;
  const [x, y] = [FW * (end.x ?? 0.5), FH * (end.y ?? 0.2)];
  const last = film.seconds + 1;
  const align = end.align ?? "center";
  let next = y;
  if (logo) {
    const h = 110 * small;
    const w = (logo.width * h) / logo.height;
    g.globalAlpha = smooth((t - end.at) / 0.4);
    g.drawImage(logo, align === "center" ? x - w / 2 : x, y - h, w, h);
    g.globalAlpha = 1;
  } else type(end.name, x, y, (end.size ?? 150) * small, t, end.at, last, { align, color: end.color });
  if (end.line)
    type(end.line, x, (next += 104 * small), 54 * small, t, end.at + 0.35, last, {
      align,
      color: end.color,
      weight: 500,
    });
  if (end.small)
    type(end.small, x, next + 66 * small, 40 * small, t, end.at + 0.7, last, {
      align,
      color: end.color,
      weight: 400,
    });
}

// A thin line from a point on the product to a word. Lives only while that part is the subject.
function callout(text, point, [x, y], strength, { color = film.ink ?? "#fff", size = 40, under } = {}) {
  const p = set.spot(point);
  if (!p || strength <= 0) return;
  const [px, py] = [p[0] * FW, p[1] * FH];
  const [tx, ty] = [x * FW, y * FH];
  const align = tx < px ? "right" : "left";
  g.save();
  g.globalAlpha = Math.min(1, strength * 1.5);
  g.strokeStyle = g.fillStyle = pencil ?? color;
  g.lineWidth = 2 * small;
  g.beginPath();
  g.arc(px, py, 5 * small, 0, 7);
  g.fill();
  g.beginPath();
  g.moveTo(px, py);
  g.lineTo(px + (tx - px) * strength, py + (ty - py) * strength);
  g.stroke();
  g.globalAlpha = Math.max(0, strength * 2 - 1);
  g.textAlign = align;
  g.textBaseline = "middle";
  g.font = `600 ${size * small}px ${FONT}`;
  const gap = (align === "left" ? 16 : -16) * small;
  g.fillText(text, tx + gap, ty);
  if (under) {
    g.font = `400 ${size * 0.78 * small}px ${FONT}`;
    g.fillText(under, tx + gap, ty + size * 1.1 * small);
  }
  g.restore();
}

const inside = (name, a, b, t, u = 0.5) => shots[name](Math.min(t, b - 1e-4) - a, b - a, u);

function frame(t, seed) {
  const [name, a, b] = shotAt(t);
  const last = set.expose((u) => inside(name, a, b, t + u * job.shutter, u), seed);
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.drawImage(gl, 0, 0);
  g.scale(W / FW, H / FH);
  last.over?.({ g, callout, spot: set.spot, w: FW, h: FH, small });
  words(t);
  return page;
}

// When to draw a shot. Its words must have arrived, unless film.json asks for another moment
function pose(name, a, b) {
  const asked = film.board?.[name];
  const t = a + (b - a) * (asked ?? 0.55);
  const mine = (film.words ?? []).filter(([p, q]) => p < b && q > a);
  const up = mine.find(([p, q]) => t >= p && t < q) ?? (asked === undefined ? mine[0] : undefined);
  const arrived = up ? Math.min(Math.max(t, up[0] + 0.6), up[1] - 0.2, b - 0.01) : t;
  const last = film.end && b === film.seconds;
  return [asked === undefined ? arrived : t, last ? film.seconds : arrived];
}

function wrap(g, text, x, y, wide, step) {
  let line = "";
  for (const word of String(text ?? "").split(" ")) {
    if (g.measureText(line + word).width > wide) {
      g.fillText(line, x, y);
      y += step;
      line = "";
    }
    line += word + " ";
  }
  g.fillText(line, x, y);
  return y + step;
}

function board() {
  const across = FW > FH ? 3 : 4;
  const [tw, gap] = [620, 34];
  const th = (tw * FH) / FW;
  const [cell, rows] = [th + 176, Math.ceil(film.shots.length / across)];
  const sheet = paper(across * (tw + gap) + gap, rows * (cell + gap) + gap + 96);
  const s = sheet.getContext("2d");
  s.fillStyle = "#f4f1ea";
  s.fillRect(0, 0, sheet.width, sheet.height);
  s.fillStyle = "#1d1d20";
  s.font = `700 40px ${FONT}`;
  s.fillText(film.title ?? "Storyboard", gap, 72);
  film.shots.forEach(([name, a, b, what, heard], i) => {
    const [x, y] = [gap + (i % across) * (tw + gap), 96 + gap + Math.floor(i / across) * (cell + gap)];
    const [t, worded] = pose(name, a, b);
    const drawn = set.sketch(() => inside(name, a, b, t));
    s.drawImage(gl, x, y, tw, th);
    pencil = "#1d1d20";
    g.reset();
    g.scale(W / FW, H / FH);
    drawn.over?.({ g, callout, spot: set.spot, w: FW, h: FH, small });
    words(worded);
    s.drawImage(page, x, y, tw, th);
    s.strokeStyle = "#1d1d20";
    s.lineWidth = 2;
    s.strokeRect(x, y, tw, th);
    s.font = `700 24px ${FONT}`;
    s.fillText(`${i + 1}. ${name}`, x, y + th + 34);
    s.textAlign = "right";
    s.fillText(`${a} to ${b} s`, x + tw, y + th + 34);
    s.textAlign = "left";
    s.font = `400 22px ${FONT}`;
    let next = wrap(s, what, x, y + th + 66, tw, 27);
    const said = (film.words ?? [])
      .filter(([p]) => p >= a - 0.01 && p < b)
      .map(([, , w]) => w.replaceAll("\n", " "));
    if (film.end?.at >= a && film.end.at < b) said.push(film.end.name);
    s.font = `600 22px ${FONT}`;
    if (said.length) next = wrap(s, `Words: ${said.join(" / ")}`, x, next, tw, 27);
    s.fillStyle = "#6a6760";
    s.font = `400 22px ${FONT}`;
    if (heard) wrap(s, `Sound: ${heard}`, x, next, tw, 27);
    s.fillStyle = "#1d1d20";
  });
  return sheet;
}

// The product alone in plain studio light, from every side
function view(yaw, pitch, close = 1) {
  const { box, middle, long } = set.size();
  const at = middle.toArray();
  const far = long * 5;
  const light = (x, y, z, size, power) => ({
    at: [at[0] + x * long, at[1] + y * long, at[2] + z * long],
    size: [size * long, size * long],
    power,
  });
  return set.expose(() => ({
    camera: orbit({ at, dist: far / close, yaw, pitch, mm: 100, f: 22 }),
    lights: [
      light(-1.6, 2.2, 1.6, 1.8, 5),
      light(2.4, 0.9, 1, 1, 5),
      light(-2.4, 0.6, -0.4, 0.9, 5),
      light(0.3, 1.6, -2.4, 1.6, 4),
    ],
    dome: 0.2,
    middle: at,
    reach: long,
    ground: box.min.y > -0.5 ? { color: "#b9b7b2", near: far * 1.3, far: far * 5 } : null,
    sky: "#b9b7b2",
  }));
}
async function views() {
  const photo = job.photo && Object.assign(new Image(), { src: `/film/${job.photo}` });
  await photo?.decode();
  const angles = [
    ["front", 0, 6],
    ["three quarter", 32, 16],
    ["side", 90, 6],
    ["back", 180, 6],
    ["above", 12, 72],
    ["close", 24, 10, 2.4],
  ];
  const sheet = paper(3 * 800, (photo ? 3 : 2) * 450);
  const s = sheet.getContext("2d");
  s.fillStyle = "#b9b7b2";
  s.fillRect(0, 0, sheet.width, sheet.height);
  const cover = (image, w, h, x, y, bw, bh) => {
    const k = Math.min(bw / w, bh / h);
    s.drawImage(image, x + (bw - w * k) / 2, y + (bh - h * k) / 2, w * k, h * k);
  };
  if (photo) cover(photo, photo.width, photo.height, 0, 0, 2400, 450);
  angles.forEach(([name, ...rest], i) => {
    view(...rest);
    const [x, y] = [(i % 3) * 800, Math.floor(i / 3) * 450 + (photo ? 450 : 0)];
    cover(gl, W, H, x, y, 800, 450);
    s.fillStyle = "#1d1d20";
    s.font = `600 22px ${FONT}`;
    s.fillText(name, x + 18, y + 36);
  });
  return sheet;
}

const send = async (name, canvas, kind = "image/png") => {
  const blob = await new Promise((done) => canvas.toBlob(done, kind, 0.97));
  await fetch(`/made/${name}`, { method: "POST", body: blob });
};

const info = set.renderer.getContext().getExtension("WEBGL_debug_renderer_info");
await say(
  `graphics: ${info ? set.renderer.getContext().getParameter(info.UNMASKED_RENDERER_WEBGL) : "unknown"}`,
);
if (job.kind === "board") await send("board.png", board());
else if (job.kind === "views") await send("views.png", await views());
else
  for (;;) {
    const next = await (await fetch("/next")).json();
    if (next === null) break;
    await send(next.name, frame(next.t, next.seed), next.name.endsWith("png") ? "image/png" : "image/jpeg");
  }
await fetch("/done", { method: "POST" });
