// Words that stand in the scene, a pointer, and timing for things that leave or get hit.
import { FONT, THREE, paper } from "parts";

/** One word that moves on its own. wide is how much room it takes, and y 0 is the middle of its capitals. */
export function word(text, size, { weight = 700, color = "#15171a", sharp = 120, tight = -0.035 } = {}) {
  const c = paper(8, 8);
  const g = c.getContext("2d");
  const px = size * sharp;
  const dress = () => {
    g.font = `${weight} ${px}px ${FONT}`;
    g.letterSpacing = `${tight * px}px`;
  };
  dress();
  const wide = g.measureText(text).width / sharp;
  const [w, h] = [wide + size * 0.5, size * 1.5];
  Object.assign(c, { width: Math.ceil(w * sharp), height: Math.ceil(h * sharp) });
  g.fillRect(0, 0, c.width, c.height);
  dress();
  g.fillStyle = "#fff";
  g.fillText(text, size * 0.25 * sharp, (h / 2 + size * 0.36) * sharp);
  const map = new THREE.CanvasTexture(c);
  map.anisotropy = 16;
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ alphaMap: map, color, transparent: true, depthWrite: false }),
  );
  m.renderOrder = 2;
  m.userData.page = true;
  return Object.assign(m, { wide });
}

/** Words in a row with room for other things. parts: words, or numbers for a gap that wide. Gives back each word and the middle of each part. */
export function sentence(parts, size, look = {}) {
  const space = size * (look.space ?? 0.27);
  const made = parts.map((p) => (typeof p === "number" ? p : word(p, size, look)));
  const wides = made.map((m) => m.wide ?? m);
  let x = -(wides.reduce((a, b) => a + b, 0) + space * (parts.length - 1)) / 2;
  const at = wides.map((w) => ((x += w + space), x - space - w / 2));
  return { words: made.filter((m) => m.wide), at, home: at.filter((_, i) => made[i].wide) };
}

// Something painted on clear film, that can change
function film(w, h, draw, sharp = 120) {
  const c = paper(Math.round(w * sharp), Math.round(h * sharp));
  const g = c.getContext("2d");
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 16;
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
  );
  m.renderOrder = 2;
  m.userData.page = true;
  let drawn;
  m.paint = (state) => {
    if (drawn === (drawn = JSON.stringify(state)) && drawn !== undefined) return m;
    g.reset();
    g.scale(sharp, sharp);
    draw(g, w, h, state);
    map.needsUpdate = true;
    return m;
  };
  return m.paint();
}

/** A mouse pointer with a name on it. Its tip is at 0, 0. paint(words) changes the tag. */
export function pointer(name, { tag = "#15171a", ink = "#ffffff" } = {}) {
  const m = film(
    9,
    3.4,
    (g, w, h, text = name) => {
      const p = new Path2D("M0 0 L0 1.5 L.4 1.13 L.68 1.78 L1 1.64 L.72 1.02 L1.26 1.02 Z");
      g.translate(0.2, 0.2);
      g.lineJoin = "round";
      g.shadowColor = "rgba(0,0,0,.3)";
      g.shadowBlur = 24;
      g.shadowOffsetY = 8;
      g.lineWidth = 0.22;
      g.strokeStyle = "#fff";
      g.stroke(p);
      g.font = `650 0.66px ${FONT}`;
      const wide = g.measureText(text).width;
      g.fillStyle = tag;
      g.beginPath();
      g.roundRect(1.05, 1.7, wide + 0.7, 1.12, 0.2);
      g.fill();
      g.shadowColor = "transparent";
      g.fillStyle = ink;
      g.fillText(text, 1.4, 2.5);
      g.fillStyle = "#15171a";
      g.fill(p);
    },
    110,
  );
  m.geometry.translate(4.3, -1.5, 0);
  m.renderOrder = 5;
  return m;
}

/** Fades a thing in or out by leaving it out of some of the photos a frame is made of. a from 0 to 1, u is the shot's third number. */
export const fade = (thing, a, u) => (thing.visible = (u * 7) % 1 < a);

const part = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));
/** 0 to 1, starting slowly and tearing away. For things that leave. */
export const leave = (t, a, b) => part(t, a, b) ** 3;
/** 0, up to 1 and back to 0. For a push, a tug or a squash. */
export const bump = (t, a, b) => Math.sin(Math.PI * Math.sqrt(part(t, a, b)));
