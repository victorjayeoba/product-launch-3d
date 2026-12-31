// Apps and websites: pages that change, cards you could hold, and crowds of them. Sizes are in cm.
import { FONT, THREE, display, group, mesh, metal, paper, plastic, slab } from "parts";

/** Words on a page. Gives back how wide they are. */
export function write(g, text, x, y, size, { weight = 400, color = "#14161a", align = "left" } = {}) {
  g.font = `${weight} ${size}px ${FONT}`;
  g.fillStyle = color;
  g.textAlign = align;
  g.fillText(text, x, y);
  return g.measureText(text).width;
}

/** A filled shape with round corners. */
export function box(g, x, y, w, h, corner, color) {
  g.fillStyle = color;
  g.beginPath();
  g.roundRect(x, y, w, h, corner);
  g.fill();
}

/** A page that can change. draw(g, w, h, state) paints it, and paint(state) does it again only when the state is new. */
export function sheet(w, h, draw, sharp = 300) {
  const k = Math.min(sharp, 8192 / Math.max(w, h));
  const c = paper(Math.round(w * k), Math.round(h * k));
  const g = c.getContext("2d");
  const page = new THREE.CanvasTexture(c);
  page.colorSpace = THREE.SRGBColorSpace;
  page.anisotropy = 16;
  let drawn = null;
  page.paint = (state) => {
    const now = JSON.stringify(state);
    if (now === drawn) return page;
    drawn = now;
    g.reset();
    g.scale(k, k);
    draw(g, w, h, state);
    page.needsUpdate = true;
    return page;
  };
  return page.paint();
}

const SILVER = metal("#c4c7cc", 0.22);
const front = (w, h, corner) => display(w - 0.16, h - 0.16, corner - 0.08);

/** One page as a thick piece of glass: a message, a photo, a whole website. paint(state, brightness) changes it. */
export function card(w, h, draw, { d = 0.34, corner = 0.42, edge = SILVER, sharp = 500 } = {}) {
  const page = sheet(w, h, draw, sharp);
  const face = front(w, h, corner);
  face.position.z = d / 2 + 0.01;
  const all = group(mesh(slab(w, h, d, corner, 0.07), edge), face);
  all.paint = (state, brightness = 1) => face.show(page.paint(state), brightness);
  all.paint();
  return all;
}

/** Real paper: a receipt, a ticket, a letter. It is lit by the lamps and bends a little. Leave parts of the page unpainted for torn edges. */
export function leaf(w, h, draw, { bend = 0.3, sharp = 300 } = {}) {
  const page = sheet(w, h, draw, sharp);
  const shape = new THREE.PlaneGeometry(w, h, 48, 1);
  const p = shape.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, bend * ((2 * p.getX(i)) / w) ** 2);
  shape.computeVertexNormals();
  const all = mesh(shape, plastic("#fff", 0.75, { map: page, side: THREE.DoubleSide, alphaTest: 0.5 }));
  all.userData.page = true;
  all.paint = page.paint;
  return all;
}

/**
 * Hundreds of cards at once. pages: a few draw functions, shared out in turn.
 * places: [{ at: [x, y, z], turn: [x, y, z], size, page }], turn in radians, page to choose which one.
 * badge: { shape, at: [x, y], color }, something small on every card that can grow: a heart, a tick, a lamp.
 */
export function crowd(
  w,
  h,
  pages,
  places,
  { d = 0.34, corner = 0.42, edge = SILVER, sharp = 160, badge } = {},
) {
  const spot = ([x, y, z], [a, b, c] = [0, 0, 0], size = 1) =>
    new THREE.Matrix4().compose(
      new THREE.Vector3(x, y, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(a, b, c, "YXZ")),
      new THREE.Vector3(size, size, size),
    );
  const many = (shape, material, spots) => {
    const m = new THREE.InstancedMesh(shape, material, spots.length);
    m.frustumCulled = false;
    spots.forEach((s, i) => m.setMatrixAt(i, s));
    return m;
  };
  const spots = places.map(({ at, turn, size }) => spot(at, turn, size));
  const shape = front(w, h, corner).geometry;
  const faces = pages.flatMap((draw, k) => {
    const mine = places.flatMap(({ page }, i) => ((page ?? i) % pages.length === k ? [i] : []));
    if (!mine.length) return [];
    const map = sheet(w, h, draw, sharp);
    const m = many(
      shape,
      new THREE.MeshBasicMaterial({ map }),
      mine.map((i) => spots[i].clone().multiply(spot([0, 0, d / 2 + 0.01]))),
    );
    Object.assign(m.userData, { shadow: false, page: true, mine });
    return m;
  });
  const badges = badge && many(badge.shape, new THREE.MeshBasicMaterial({ color: badge.color }), spots);
  if (badges) badges.userData.shadow = false;
  const all = group(many(slab(w, h, d, corner, 0.07), edge, spots), ...faces, ...(badges ? [badges] : []));
  const shade = new THREE.Color();
  /** bright(i): how lit card i is, 0 to 1. grown(i): how big its badge is, 0 to 1. */
  all.glow = (bright = () => 1, grown = () => 0) => {
    for (const m of faces) {
      m.userData.mine.forEach((i, k) => m.setColorAt(k, shade.setScalar(bright(i))));
      m.instanceColor.needsUpdate = true;
    }
    if (!badges) return;
    spots.forEach((s, i) =>
      badges.setMatrixAt(
        i,
        s.clone().multiply(spot([...badge.at, d / 2], undefined, Math.max(1e-4, grown(i)))),
      ),
    );
    badges.instanceMatrix.needsUpdate = true;
  };
  all.glow();
  return all;
}

/** The second each letter lands, with a person's rhythm. line: { text, from, to }. band.py does the same sum for the sound */
export function typed({ text, from, to }) {
  let sum = 0;
  const landed = [...text].map(
    (_, i) => (sum += i && 1 + 0.45 * Math.sin(i * 1.7) + (text[i - 1] === " " ? 0.9 : 0)),
  );
  return landed.map((v) => from + ((to - from) * v) / sum);
}

/** A number that starts slowly and runs away: "1", "67", "18.0K", "1.2M". u from 0 to 1. */
export function climb(u, total) {
  const n = Math.round(total ** Math.min(1, Math.max(0, u)));
  if (n >= 999950) return `${(n / 1e6).toFixed(1)}M`;
  return n >= 1e4 ? `${(n / 1e3).toFixed(1)}K` : n.toLocaleString("en");
}
