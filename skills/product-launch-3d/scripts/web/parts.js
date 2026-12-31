// Materials and shapes a product is built from. Units are centimetres.
import * as THREE from "three";
import { mergeVertices, toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

// Materials

const material = (color, more) => new THREE.MeshPhysicalMaterial({ color, ...more });
export const metal = (color = "#c9cbce", rough = 0.28, more) =>
  material(color, { metalness: 1, roughness: rough, ...more });
export const plastic = (color = "#1b1c1e", rough = 0.45, more) =>
  material(color, { roughness: rough, ...more });
/** Paint or lacquer: colour under a clear glossy coat. */
export const gloss = (color = "#c22", more) =>
  material(color, { roughness: 0.5, clearcoat: 1, clearcoatRoughness: 0.04, ...more });
/** Clear glass you can see through. thick is how much it bends what is behind it. */
export const glass = (color = "#ffffff", thick = 0.4, more) =>
  material(color, { transmission: 1, roughness: 0, ior: 1.5, thickness: thick, ...more });
/** The coloured shine on a camera lens. */
export const coated = (more) =>
  glass("#ffffff", 0.3, {
    iridescence: 0.7,
    iridescenceIOR: 1.45,
    iridescenceThicknessRange: [420, 420],
    ...more,
  });

/** Bumps for leather, rubber or cast metal. size is one bump in cm. */
export function rough(material, size = 0.06, height = 0.5) {
  const n = 256;
  const c = paper(n, n);
  const g = c.getContext("2d");
  const image = g.createImageData(n, n);
  const cells = 24;
  const seed = (i, k) => {
    const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
    return v - Math.floor(v);
  };
  for (let i = 0; i < n * n; i++) {
    const [x, y] = [((i % n) / n) * cells, (Math.floor(i / n) / n) * cells];
    let near = 9;
    for (let a = -1; a < 2; a++)
      for (let b = -1; b < 2; b++) {
        const [cx, cy] = [Math.floor(x) + a, Math.floor(y) + b];
        const id = ((cx + cells) % cells) + ((cy + cells) % cells) * cells;
        near = Math.min(near, Math.hypot(cx + seed(id, 1) - x, cy + seed(id, 2) - y));
      }
    const v = 255 * (1 - Math.min(1, near) ** 2);
    image.data.set([v, v, v, 255], i * 4);
  }
  g.putImageData(image, 0, 0);
  const map = new THREE.CanvasTexture(c);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.setScalar(1 / (size * cells));
  map.anisotropy = 8;
  return Object.assign(material, { bumpMap: map, bumpScale: height });
}

// Shapes. Every edge gets a small round, because real edges catch light.

const smooth = (geometry, degrees = 32) =>
  toCreasedNormals(mergeVertices(geometry), (degrees * Math.PI) / 180);
export const mesh = (geometry, material, at = [0, 0, 0]) => {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(...at);
  return m;
};
export const group = (...parts) => new THREE.Group().add(...parts);

/** A round bar between two points. */
export const rod = (a, b, r, material) => {
  const [p, q] = [new THREE.Vector3(...a), new THREE.Vector3(...b)];
  const m = mesh(new THREE.CapsuleGeometry(r, p.distanceTo(q), 8, 24), material);
  m.position.copy(p).lerp(q, 0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), q.sub(p).normalize());
  return m;
};

// Two points in the same place leave a nick in the edge, so they are dropped
const outline = (w, h, r) => {
  const [x, y] = [w / 2, h / 2];
  r = Math.min(r, x, y);
  const line = [
    [x - r, r - y],
    [x - r, y - r],
    [r - x, y - r],
    [r - x, r - y],
  ].flatMap(([cx, cy], corner) =>
    Array.from({ length: 25 }, (_, i) => {
      const a = ((corner - 1 + i / 24) * Math.PI) / 2;
      return new THREE.Vector2(cx + r * Math.cos(a), cy + r * Math.sin(a));
    }),
  );
  return new THREE.Shape(line.filter((p, i) => p.distanceTo(line.at(i - 1)) > 1e-4));
};

/** A block with round corners seen from the front, and soft edges. Centred, d runs along z. */
export function slab(w, h, d, corner = 0.8, edge = 0.08) {
  return smooth(
    new THREE.ExtrudeGeometry(outline(w - 2 * edge, h - 2 * edge, Math.max(0.001, corner - edge)), {
      depth: d - 2 * edge,
      bevelThickness: edge,
      bevelSize: edge,
      bevelSegments: 5,
      curveSegments: 24,
    }).translate(0, 0, edge - d / 2),
  );
}

// Rounds the corners of an outline
const softened = (p, edge) => {
  const line = [p[0]];
  for (let i = 1; i < p.length - 1; i++) {
    const [a, b, c] = [p[i - 1], p[i], p[i + 1]];
    const e = Math.min(edge, a.distanceTo(b) / 2.1, b.distanceTo(c) / 2.1);
    const from = b.clone().add(a.clone().sub(b).setLength(e));
    const to = b.clone().add(c.clone().sub(b).setLength(e));
    for (let k = 0; k <= 5; k++) {
      const u = k / 5;
      line.push(
        from
          .clone()
          .multiplyScalar((1 - u) ** 2)
          .addScaledVector(b, 2 * u * (1 - u))
          .addScaledVector(to, u * u),
      );
    }
  }
  return [...line, p.at(-1)];
};
const points = (list) => list.map(([a, b]) => new THREE.Vector2(a, b));

/** Anything round: a lens, a knob, a cap, a ring. profile is [radius, z] points: out at the back, forward, in at the front. The axis runs along z. */
export function turned(profile, edge = 0.04, around = 160) {
  return smooth(new THREE.LatheGeometry(softened(points(profile), edge), around).rotateX(Math.PI / 2), 24);
}

/** A standing can, bottle or jar with a label printed all the way round. outline is [radius, height] points from the foot up.
 * draw(g, around, tall, at) paints the flat label. Its middle is the front, and at(height) is where that height falls on it. */
export function wrapped(outline, draw, look = {}, edge = 0.3) {
  const n = 260;
  const line = new THREE.Path().setFromPoints(softened(points(outline), edge)).getSpacedPoints(n);
  const tall = line.slice(1).reduce((sum, p, i) => sum + p.distanceTo(line[i]), 0);
  const around = 2 * Math.PI * Math.max(...line.map((p) => p.x));
  const step = (height) => {
    const i = Math.max(
      1,
      line.findIndex((p, k) => k && p.y >= height),
    );
    return i - 1 + (height - line[i - 1].y) / (line[i].y - line[i - 1].y || 1);
  };
  const at = (height) => (1 - step(height) / n) * tall;
  const k = Math.min(300, 8192 / Math.max(around, tall));
  const c = paper(Math.round(around * k), Math.round(tall * k));
  const g = c.getContext("2d");
  g.scale(k, k);
  draw(g, around, tall, at);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 16;
  const skin = mesh(
    new THREE.LatheGeometry(line, 220, -Math.PI, Math.PI * 2),
    plastic("#ffffff", 0.5, { map, ...look }),
  );
  const radius = (height) => line[Math.round(Math.max(0, Math.min(n, step(height))))].x;
  skin.userData.page = true;
  return Object.assign(skin, { label: { map, tall, at, radius } });
}

/** Cold water drops on something made with wrapped(), between two heights. Each one shows the print under it, a little bigger. */
export function drops({ label }, from, to, count = 1500) {
  let seed = 7;
  const chance = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const dome = new THREE.SphereGeometry(1, 16, 6, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2);
  const p = dome.attributes.position;
  const [spots, uvs, faces] = [[], [], []];
  for (let i = 0; i < count; i++) {
    const [turn, height] = [(chance() * 2 - 1) * Math.PI, from + chance() * (to - from)];
    const size = 0.014 + 0.08 * chance() ** 5;
    const [wide, high] = [size * (0.85 + 0.3 * chance()), size * (0.95 + 0.5 * chance())];
    const r = label.radius(height);
    for (const f of dome.index.array) faces.push(f + i * p.count);
    for (let k = 0; k < p.count; k++) {
      const [x, y, z] = [p.getX(k) * wide, p.getY(k) * high, p.getZ(k) * size * 0.45];
      spots.push(Math.sin(turn + x / r) * (r + z), height + y, Math.cos(turn + x / r) * (r + z));
      uvs.push(
        (turn + (1.25 * x) / r + Math.PI) / (2 * Math.PI),
        1 - label.at(height + 1.25 * y) / label.tall,
      );
    }
  }
  const shape = new THREE.BufferGeometry();
  shape.setAttribute("position", new THREE.Float32BufferAttribute(spots, 3));
  shape.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  shape.setIndex(faces);
  shape.computeVertexNormals();
  const water = mesh(
    shape,
    plastic("#ffffff", 0.06, { map: label.map, clearcoat: 1, clearcoatRoughness: 0.02 }),
  );
  Object.assign(water.userData, { shadow: false, sketch: false });
  return water;
}

/** A grip ring or dial with teeth cut into it. */
export function knurled(radius, long, teeth = 60, deep = 0.06, hole = 0) {
  const s = new THREE.Shape();
  const n = teeth * 6;
  for (let i = 0; i <= n; i++) {
    const u = (i / 6) % 1;
    const r = radius - deep * (u < 0.55 ? 0 : 1) * Math.min(1, Math.min(u - 0.5, 1.05 - u) * 8);
    const a = (i / n) * Math.PI * 2;
    s[i ? "lineTo" : "moveTo"](r * Math.cos(a), r * Math.sin(a));
  }
  if (hole) s.holes.push(new THREE.Path().absarc(0, 0, hole, 0, Math.PI * 2, true));
  const edge = Math.min(0.05, long / 5);
  return smooth(
    new THREE.ExtrudeGeometry(s, {
      depth: long - 2 * edge,
      bevelThickness: edge,
      bevelSize: edge * 0.6,
      bevelSegments: 2,
      curveSegments: 96,
    }).translate(0, 0, edge - long / 2),
    28,
  );
}

/** A curved piece of glass. bulge is how far each side swells, in cm. Negative goes inwards. */
export function lens(radius, thick, front = 0.3, back = 0.3) {
  const side = (swell, z, way) =>
    Array.from({ length: 25 }, (_, i) => {
      const r = (radius * i) / 24;
      return new THREE.Vector2(r, z + way * swell * (1 - (r / radius) ** 2));
    });
  const points = [...side(back, -thick / 2, -1), ...side(front, thick / 2, 1).reverse()];
  points[0].x = points.at(-1).x = 0.0001;
  return smooth(new THREE.LatheGeometry(points, 128).rotateX(Math.PI / 2), 40);
}

// Pictures and words on the product

export const FONT = '"Film", "Helvetica Neue", "Segoe UI", Arial, sans-serif';

export const paper = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h });

/** Something printed on a surface: draw(g, w, h) paints it on a clear sheet of w by h cm. */
export function print(w, h, draw, more = {}) {
  const k = Math.min(400, 4096 / Math.max(w, h));
  const c = paper(Math.round(w * k), Math.round(h * k));
  const g = c.getContext("2d");
  g.scale(k, k);
  draw(g, w, h);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 16;
  const m = mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshPhysicalMaterial({
      map,
      transparent: true,
      roughness: 0.5,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      ...more,
    }),
  );
  Object.assign(m.userData, { shadow: false, page: true });
  return m;
}

/** Words round a circle, for lens rings and dials. Degrees, 0 at the top, clockwise. */
export function ring(g, text, x, y, radius, from, size, color = "#fff", gap = 0) {
  g.save();
  g.font = `600 ${size}px "Helvetica Neue", "Segoe UI", Arial, sans-serif`;
  g.fillStyle = color;
  g.textAlign = "center";
  g.textBaseline = "middle";
  let a = (from * Math.PI) / 180;
  for (const letter of text) {
    const wide = (g.measureText(letter).width + gap) / radius;
    a += wide / 2;
    g.save();
    g.translate(x + radius * Math.sin(a), y - radius * Math.cos(a));
    g.rotate(a);
    g.fillText(letter, 0, 0);
    g.restore();
    a += wide / 2;
  }
  g.restore();
}

export async function picture(src) {
  const map = await new THREE.TextureLoader().loadAsync(src);
  map.name = src.split("/").pop();
  if (/\.svg$/i.test(src)) {
    const { width: w, height: h } = map.image;
    const big = 2048 / Math.max(w, h); // an SVG has no size of its own, so draw it large enough for close-ups
    const c = paper(Math.round(w * big), Math.round(h * big));
    c.getContext("2d").drawImage(map.image, 0, 0, c.width, c.height);
    map.image = c;
  }
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 16;
  return map;
}

// Where a picture's art is, without the clear margins round it, in the picture's own pixels
function trimmed({ image, name }) {
  const k = Math.min(1, 1024 / Math.max(image.width, image.height));
  const c = paper(Math.ceil(image.width * k), Math.ceil(image.height * k));
  const g = c.getContext("2d");
  g.drawImage(image, 0, 0, c.width, c.height);
  const { data } = g.getImageData(0, 0, c.width, c.height);
  let [left, top, right, bottom] = [c.width, c.height, -1, -1];
  for (let i = 3; i < data.length; i += 4) {
    if (data[i] < 128) continue;
    const [x, y] = [((i - 3) / 4) % c.width, Math.floor((i - 3) / 4 / c.width)];
    [left, top] = [Math.min(left, x), Math.min(top, y)];
    [right, bottom] = [Math.max(right, x), Math.max(bottom, y)];
  }
  if (right < 0) throw new Error(`${name} is empty`);
  if (!data.some((v, i) => i % 4 === 3 && v < 128))
    throw new Error(`${name} has no clear background. Use photo(), or ask for a PNG or SVG with one`);
  return [left / k, top / k, (right + 1 - left) / k, (bottom + 1 - top) / k];
}

// The edge of everything solid in a mask, as closed loops: [[x, y], ...]. Holes run the other way round
function traced(mask) {
  const [w, h] = [mask.width, mask.height];
  const { data } = mask.getContext("2d").getImageData(0, 0, w, h);
  const f = (x, y) => data[(y * w + x) * 4 + 3] / 255;
  // For each mix of solid corners, the lines through that square of four pixels, always with the solid on their left
  const LINES = [
    "",
    "LT",
    "TR",
    "LR",
    "RB",
    "LTRB",
    "TB",
    "LB",
    "BL",
    "BT",
    "TRBL",
    "BR",
    "RL",
    "RT",
    "TL",
    "",
  ];
  const next = new Map();
  const spot = new Map();
  const side = (x, y, s) => {
    const [px, py, down] = [s === "R" ? x + 1 : x, s === "B" ? y + 1 : y, s === "L" || s === "R"];
    const key = 2 * (py * w + px) + down;
    if (!spot.has(key)) {
      const a = f(px, py);
      const u = (0.5 - a) / (f(px + !down, py + down) - a);
      spot.set(key, down ? [px, py + u] : [px + u, py]);
    }
    return key;
  };
  for (let y = 0; y < h - 1; y++)
    for (let x = 0; x < w - 1; x++) {
      const solid = [f(x, y), f(x + 1, y), f(x + 1, y + 1), f(x, y + 1)];
      const lines = LINES[solid.reduce((n, v, i) => n + (v >= 0.5) * 2 ** i, 0)];
      for (let i = 0; i < lines.length; i += 2) next.set(side(x, y, lines[i]), side(x, y, lines[i + 1]));
    }
  const loops = [];
  while (next.size) {
    const loop = [];
    for (let [key] = next.keys(); next.has(key);) {
      const p = spot.get(key);
      if (!loop.length || Math.hypot(p[0] - loop.at(-1)[0], p[1] - loop.at(-1)[1]) > 0.6) loop.push(p);
      const to = next.get(key);
      next.delete(key);
      key = to;
    }
    loops.push(loop);
  }
  const area = (l) => l.reduce((sum, [x, y], i) => sum + (l.at(i - 1)[0] * y - x * l.at(i - 1)[1]) / 2, 0);
  return loops.filter((l) => Math.abs(area(l)) > 30); // smaller ones are dust
}

/**
 * Flat art with a clear background (PNG, SVG, WebP) as a real thing: cut along its own outline, with a thick edge that
 * catches light. Its middle is at 0 and the art itself is tall cm high. border leaves a rim in the edge's colour, like a sticker.
 */
export function cutout(map, tall, { thick = 0.3, border = 0, edge = "#ffffff" } = {}) {
  const [x, y, aw, ah] = trimmed(map);
  const wide = (tall * aw) / ah;
  const draw = (g, k, [ox, oy] = [0, 0]) =>
    g.drawImage(map.image, x, y, aw, ah, (-wide / 2 + ox) * k, (-tall / 2 + oy) * k, wide * k, tall * k);
  const around = (g, k, r, steps) => {
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * 2 * Math.PI;
      draw(g, k, [r * Math.cos(a), r * Math.sin(a)]);
    }
  };

  // The outline, from a small soft mask, so stair steps in the picture don't end up in the edge
  const k = 640 / Math.max(wide, tall);
  const mask = paper(Math.ceil((wide + 2 * border) * k) + 16, Math.ceil((tall + 2 * border) * k) + 16);
  const m = mask.getContext("2d");
  m.translate(mask.width / 2, mask.height / 2);
  m.filter = "blur(1.2px)";
  if (border) for (const r of [border, border / 2]) around(m, k, r, 72);
  draw(m, k);
  const outlines = new THREE.ShapePath();
  outlines.subPaths = traced(mask).map(
    (loop) =>
      new THREE.Path(
        loop.map(
          ([px, py]) => new THREE.Vector2((px + 0.5 - mask.width / 2) / k, (mask.height / 2 - py - 0.5) / k),
        ),
      ),
  );

  // The front. Its colours run on past the outline, or the clear pixels there would show as a dark line
  const [fw, fh] = [wide + 2 * border + 0.2, tall + 2 * border + 0.2];
  const sharp = Math.min(400, 4096 / Math.max(fw, fh));
  const front = paper(Math.round(fw * sharp), Math.round(fh * sharp));
  const g = front.getContext("2d");
  g.fillStyle = edge;
  g.fillRect(0, 0, front.width, front.height);
  g.translate(front.width / 2, front.height / 2);
  if (!border) for (const r of [0.06, 0.03]) around(g, sharp, r, 24);
  draw(g, sharp);
  const face = new THREE.CanvasTexture(front);
  Object.assign(face, { colorSpace: THREE.SRGBColorSpace, anisotropy: 16 });
  face.repeat.set(1 / fw, 1 / fh);
  face.offset.set(0.5, 0.5);

  const round = Math.min(0.05, thick / 4);
  const deep = thick - 2 * round;
  const shape = new THREE.ExtrudeGeometry(outlines.toShapes(true), {
    depth: deep,
    bevelThickness: round,
    bevelSize: round,
    bevelOffset: -round,
    bevelSegments: 4,
  }).translate(0, 0, -deep / 2);
  const cut = smooth(shape);
  // The front and back stay flat. Rounded together with the edge, they would catch the light in patches
  const { normal } = cut.attributes;
  for (const { start, count, materialIndex } of cut.groups)
    if (materialIndex === 0)
      for (let i = start; i < start + count; i++) normal.setXYZ(i, 0, 0, Math.sign(normal.getZ(i)));
  const all = mesh(cut, [
    plastic("#ffffff", 0.45, { map: face, clearcoat: 0.5, clearcoatRoughness: 0.15 }),
    plastic(edge, 0.35),
  ]);
  all.userData.page = true;
  return Object.assign(all, { wide });
}

/** Glass that gives off its own light and still shows reflections, like a real screen. show(picture, brightness) */
export function display(w, h, corner) {
  const face = new THREE.ShapeGeometry(outline(w, h, corner), 24);
  const [p, uv] = [face.attributes.position, face.attributes.uv];
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5);
  const lit = new THREE.MeshPhysicalMaterial({
    color: "#000",
    roughness: 0.06,
    emissive: "#fff",
    emissiveIntensity: 0,
  });
  const screen = mesh(face, lit);
  screen.show = (map, brightness = 1) => {
    if (lit.emissiveMap !== map) Object.assign(lit, { emissiveMap: map, needsUpdate: true });
    lit.emissiveIntensity = brightness;
  };
  return screen;
}

/** A phone standing up, screen towards you, its middle at 0. show(picture, brightness) changes the screen. */
export function phone({ w = 7.15, h = 14.96, d = 0.8, color = "#3a3c40", bezel = 0.22 } = {}) {
  const frame = mesh(slab(w, h, d, 1.15, 0.16), metal(color, 0.32));
  const front = mesh(slab(w - 0.12, h - 0.12, 0.06, 1.09, 0.02), plastic("#050506", 0.05), [0, 0, d / 2]);
  const back = mesh(slab(w - 0.12, h - 0.12, 0.06, 1.09, 0.02), gloss(color, { roughness: 0.35 }), [
    0,
    0,
    -d / 2,
  ]);
  const [sw, sh] = [w - 2 * bezel, h - 2 * bezel];
  const screen = display(sw, sh, 0.92);
  screen.position.z = d / 2 + 0.035;
  const island = mesh(new THREE.ShapeGeometry(outline(1.9, 0.56, 0.28)), plastic("#000", 0.5), [
    0,
    h / 2 - 0.95,
    d / 2 + 0.04,
  ]);
  const button = (y, long) => mesh(slab(0.1, long, 0.26, 0.05, 0.02), frame.material, [w / 2 + 0.02, y, 0]);
  const phone = group(frame, front, back, screen, island, button(2.4, 1.8));
  phone.show = screen.show;
  phone.screen = { w: sw, h: sh };
  // Where a spot on the page is on the phone, for buttons and things that land on it
  phone.at = (x, y, up = 0) => [x - sw / 2, sh / 2 - y, d / 2 + 0.04 + up];
  return phone;
}

/** A 3D file the client already has (.glb or .gltf), scaled so its longest side is this many cm, standing on the floor. */
export async function model(src, long) {
  const { scene } = await new GLTFLoader().loadAsync(src);
  const box = new THREE.Box3().setFromObject(scene);
  const size = box.getSize(new THREE.Vector3());
  const middle = box.getCenter(new THREE.Vector3());
  scene.position.set(-middle.x, -box.min.y, -middle.z);
  const all = group(scene);
  all.scale.setScalar(long / Math.max(size.x, size.y, size.z));
  return group(all);
}
export { THREE };
