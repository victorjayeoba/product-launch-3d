// Twelve things people own and never use, all in the film's own colours: red, white, navy and chrome.
import {
  THREE,
  gloss,
  group,
  knurled,
  mesh,
  metal,
  paper,
  plastic,
  print,
  rod,
  rough,
  slab,
  turned as lathe,
} from "parts";
import { camera } from "./camera.js";

// A profile must run from back to front, or the inside faces out
const turned = (line, edge) => lathe(line[0][1] > line.at(-1)[1] ? [...line].reverse() : line, edge);
const steel = metal("#c9ccd1", 0.25);
const black = plastic("#17181a", 0.5);
const rubber = rough(plastic("#1c1d1f", 0.8), 0.08, 0.3);
const lay = (o) => ((o.rotation.x = -Math.PI / 2), group(o)); // flat on its back
// A closed smooth shape from its right half, bottom to top
const both = (half) => {
  const left = half.filter(([x]) => x > 0).reverse();
  const line = [...half, ...left.map(([x, y]) => [-x, y])].map(([x, y]) => new THREE.Vector2(x, y));
  return new THREE.Shape(new THREE.SplineCurve([...line, line[0]]).getPoints(220).slice(0, -1));
};
const cut = (shape, depth, edge, materials) =>
  mesh(
    new THREE.ExtrudeGeometry(shape, { depth, bevelThickness: edge, bevelSize: edge, bevelSegments: 6 }),
    materials,
  );

function guitar() {
  const body = both([
    [0, 0],
    [2.4, 0.3],
    [4.2, 1.6],
    [4.8, 3.6],
    [4.2, 5.5],
    [3.2, 6.9],
    [3.3, 8.2],
    [3.6, 9.6],
    [2.8, 11.2],
    [1.3, 11.8],
    [0, 12],
  ]);
  const wood = gloss("#d8963f");
  const dark = gloss("#4a2412");
  const all = group(
    cut(body, 2, 0.14, [wood, dark]),
    mesh(
      turned([
        [1.55, 0],
        [1.55, 0.03],
        [1.3, 0.03],
      ]),
      plastic("#f3e6cf", 0.5),
      [0, 7.9, 2.14],
    ),
    mesh(new THREE.CircleGeometry(1.32, 64), plastic("#120a06", 0.9), [0, 7.9, 2.17]),
    mesh(slab(3.1, 0.62, 0.36, 0.2), dark, [0, 3.6, 2.3]),
    mesh(slab(1.15, 13.4, 0.4, 0.05), plastic("#2a1710", 0.5), [0, 15.6, 2.3]),
    mesh(slab(1.9, 3.3, 0.5, 0.35), dark, [0, 23.6, 2.2]),
  );
  for (let i = 0; i < 13; i++)
    all.add(rod([-0.55, 21.7 - i * 0.92, 2.52], [0.55, 21.7 - i * 0.92, 2.52], 0.035, steel));
  for (let i = 0; i < 6; i++) {
    const x = (i - 2.5) * 0.17;
    all.add(rod([x * 1.5, 3.6, 2.62], [x, 22.2, 2.62], 0.02, steel));
    const [side, y] = [i < 3 ? -1 : 1, 22.7 + (i % 3) * 0.85];
    all.add(rod([side * 0.8, y, 2.2], [side * 1.35, y, 2.2], 0.16, metal("#e6e2d8", 0.3)));
  }
  all.position.y = -12;
  return lay(group(all));
}

function skateboard() {
  const shape = slab(5.4, 21, 0.42, 2.7, 0.12);
  const p = shape.attributes.position;
  for (let i = 0; i < p.count; i++)
    p.setZ(i, p.getZ(i) + 0.16 * Math.max(0, Math.abs(p.getY(i)) - 7.2) ** 1.7);
  shape.computeVertexNormals();
  const all = group(mesh(shape, rough(plastic("#232427", 0.9), 0.05, 0.4), [0, 0, 2.6]));
  const under = shape.clone().scale(1.001, 1.001, 0.6);
  all.add(mesh(under, gloss("#1f8a83"), [0, 0, 2.36]));
  for (const y of [-6, 6]) {
    all.add(
      mesh(slab(1.6, 2, 0.5, 0.2), steel, [0, y, 2.1]),
      rod([-2.3, y, 1.05], [2.3, y, 1.05], 0.28, steel),
    );
    all.add(rod([0, y, 2.1], [0, y, 1.05], 0.5, steel));
    for (const x of [-2.25, 2.25]) {
      const wheel = mesh(
        turned(
          [
            [0.4, -0.6],
            [0.9, -0.6],
            [1.05, -0.4],
            [1.05, 0.4],
            [0.9, 0.6],
            [0.4, 0.6],
          ],
          0.12,
        ),
        gloss("#f2e7c9"),
        [x, y, 1.05],
      );
      wheel.rotation.y = Math.PI / 2;
      all.add(wheel);
    }
  }
  // Upside down, so the painted side and the wheels show
  all.rotation.x = Math.PI / 2;
  all.position.y = 4;
  return group(all);
}

function dumbbell() {
  const hex = new THREE.Shape(
    Array.from(
      { length: 6 },
      (_, i) => new THREE.Vector2(3.1 * Math.cos((i * Math.PI) / 3), 3.1 * Math.sin((i * Math.PI) / 3)),
    ),
  );
  const all = group(mesh(knurled(0.75, 6.4, 40, 0.05), steel));
  for (const s of [-1, 1]) {
    const end = cut(hex, 3, 0.35, rubber);
    end.position.z = s * 4.6 - 1.5;
    const plate = print(3, 3, (g) => {
      g.font = '800 1.5px "Helvetica Neue", Arial';
      g.textAlign = "center";
      g.fillStyle = "#e9e7e1";
      g.fillText("10", 1.5, 2.03);
    });
    plate.position.z = s * 6.47;
    if (s < 0) plate.rotation.y = Math.PI;
    all.add(end, plate);
  }
  all.position.y = 3.03;
  return group(all);
}

function lamp() {
  const paint = gloss("#e9e4d6");
  const base = mesh(
    turned(
      [
        [0.01, -0.5],
        [3.2, -0.5],
        [3.2, 0.1],
        [2.8, 0.35],
        [0.01, 0.45],
      ],
      0.16,
    ),
    paint,
    [0, 0.5, 0],
  );
  base.rotation.x = -Math.PI / 2;
  const shade = group(
    mesh(
      turned(
        [
          [3.1, 3.4],
          [2.95, 2.4],
          [1.5, 0.35],
          [1.1, 0],
          [0.01, 0],
        ],
        0.2,
      ),
      Object.assign(paint.clone(), { side: THREE.DoubleSide }),
    ),
    mesh(
      new THREE.SphereGeometry(1.15, 48, 32),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 4.3, 3) }),
      [0, 0, 2.1],
    ),
    mesh(
      turned(
        [
          [0.01, -1.1],
          [0.75, -1.1],
          [0.85, 0],
          [0.85, 0.3],
        ],
        0.1,
      ),
      steel,
    ),
  );
  shade.position.set(4.2, 14.1, 0);
  shade.rotation.set(0, 0, 0);
  shade.lookAt(9.2, 3, 2.5);
  return group(
    base,
    rod([0, 0.8, 0], [-3.6, 8.6, 0], 0.26, steel),
    rod([-3.6, 8.6, 0], [3.8, 14.6, 0], 0.26, steel),
    mesh(new THREE.SphereGeometry(0.6, 32, 24), black, [-3.6, 8.6, 0]),
    shade,
  );
}

function headphones() {
  const all = group();
  const band = mesh(new THREE.TorusGeometry(6, 0.55, 32, 120, Math.PI), plastic("#efece4", 0.4));
  band.scale.z = 1.9;
  const pad = mesh(new THREE.TorusGeometry(5.35, 0.42, 32, 100, Math.PI), rubber);
  pad.scale.z = 2;
  all.add(band, pad);
  for (const s of [-1, 1]) {
    const cup = group(
      mesh(
        turned(
          [
            [0.01, 0.9],
            [2.1, 0.9],
            [2.75, 0.4],
            [2.85, -0.2],
            [2.6, -0.7],
          ],
          0.3,
        ),
        plastic("#efece4", 0.4),
      ),
      mesh(new THREE.TorusGeometry(1.95, 0.82, 32, 80), rubber, [0, 0, -1]),
      mesh(
        turned(
          [
            [0.01, 0.98],
            [1.5, 0.98],
            [1.5, 0.8],
          ],
          0.06,
        ),
        metal("#d38a5f", 0.3),
      ),
    );
    cup.scale.y = 1.18;
    cup.position.set(s * 6.2, -1.9, 0);
    cup.rotation.y = (s * Math.PI) / 2;
    all.add(cup, rod([s * 6, 0.4, 0], [s * 6, -1.4, 0], 0.3, steel));
  }
  return lay(all);
}

function radio() {
  const all = group(
    mesh(slab(15, 8.6, 4.4, 1, 0.2), gloss("#2f6f62"), [0, 4.5, 0]),
    mesh(slab(13.6, 7.2, 0.2, 0.6, 0.06), plastic("#efe6d2", 0.5), [0, 4.5, 2.24]),
    rod([-5.5, 8.7, -0.6], [-5.5, 10.6, -0.6], 0.22, steel),
    rod([5.5, 8.7, -0.6], [5.5, 10.6, -0.6], 0.22, steel),
    rod([-5.5, 10.6, -0.6], [5.5, 10.6, -0.6], 0.4, plastic("#8a5a34", 0.6)),
    rod([6.6, 8.6, -1.4], [9.6, 17, -1.4], 0.1, steel),
    mesh(knurled(1.25, 0.9, 40), steel, [4.7, 3.1, 2.8]),
    mesh(knurled(0.6, 0.7, 30), steel, [2.6, 2.3, 2.7]),
  );
  const face = print(13.6, 7.2, (g) => {
    g.fillStyle = "#2b2a28";
    for (let r = 0; r < 13; r++)
      for (let c = 0; c < 13; c++)
        if (Math.hypot(r - 6, c - 6) < 6.6)
          (g.beginPath(), g.arc(0.85 + c * 0.45, 0.9 + r * 0.45, 0.15, 0, 7), g.fill());
    g.fillStyle = "#23211f";
    g.beginPath();
    g.roundRect(7.2, 0.9, 5.6, 1.9, 0.2);
    g.fill();
    g.fillStyle = "#ffffff";
    g.font = '600 0.5px "Helvetica Neue", Arial';
    ["88", "92", "98", "104", "108"].forEach((s, i) => g.fillText(s, 7.5 + i * 1.03, 1.6));
    for (let i = 0; i < 24; i++) g.fillRect(7.6 + i * 0.2, 1.95, 0.04, i % 4 ? 0.25 : 0.5);
    g.fillStyle = "#ee2f1b";
    g.fillRect(10.1, 1.05, 0.08, 1.6);
  });
  face.position.set(0, 4.5, 2.36);
  all.add(face);
  return all;
}

function turntable() {
  const wood = gloss("#7a4a2a", { clearcoat: 0.4 });
  const record = print(
    10.4,
    10.4,
    (g) => {
      g.fillStyle = "#111214";
      g.beginPath();
      g.arc(5.2, 5.2, 5.1, 0, 7);
      g.fill();
      for (let r = 2; r < 5; r += 0.09) {
        g.strokeStyle = Math.round(r * 11) % 7 ? "#1b1c1f" : "#2c2e33";
        g.lineWidth = 0.035;
        g.beginPath();
        g.arc(5.2, 5.2, r, 0, 7);
        g.stroke();
      }
      g.fillStyle = "#ee2f1b";
      g.beginPath();
      g.arc(5.2, 5.2, 1.65, 0, 7);
      g.fill();
      g.fillStyle = "#1a1a1a";
      g.font = '700 0.42px "Helvetica Neue", Arial';
      g.textAlign = "center";
      g.fillText("SIDE A", 5.2, 4.7);
      g.beginPath();
      g.arc(5.2, 5.2, 0.14, 0, 7);
      g.fill();
    },
    { roughness: 0.25 },
  );
  record.position.set(-1.5, 0, 1.63);
  const all = group(
    mesh(slab(16, 12.4, 2.4, 0.5, 0.12), wood),
    mesh(slab(15.4, 11.8, 0.2, 0.4, 0.05), plastic("#ece8de", 0.4), [0, 0, 1.22]),
    mesh(
      turned(
        [
          [0.01, 0.3],
          [5.3, 0.3],
          [5.4, 0.1],
          [5.4, -0.2],
        ],
        0.06,
      ),
      black,
      [-1.5, 0, 1.3],
    ),
    record,
    mesh(
      turned(
        [
          [0.01, 0.6],
          [1.1, 0.6],
          [1.2, 0],
          [1.2, -0.4],
        ],
        0.1,
      ),
      steel,
      [5.9, 3.6, 1.7],
    ),
    rod([5.9, 4.6, 2.4], [5.9, 0, 2.4], 0.16, steel),
    rod([5.9, 0, 2.4], [2.6, -2.6, 2.1], 0.16, steel),
    mesh(slab(0.7, 1.3, 0.35, 0.1, 0.05), black, [2.4, -2.75, 2.05]),
    mesh(knurled(0.7, 0.5, 30), steel, [6.2, -4.4, 1.55]),
  );
  all.children.at(-2).rotation.z = -0.9;
  all.position.z = 1.2;
  return lay(all);
}

function clock() {
  const brass = metal("#d9a24c", 0.24);
  const face = print(8, 8, (g) => {
    g.fillStyle = "#f8fafc";
    g.beginPath();
    g.arc(4, 4, 3.9, 0, 7);
    g.fill();
    g.fillStyle = "#0b1a33";
    g.font = '700 1.05px "Helvetica Neue", Arial';
    g.textAlign = "center";
    g.textBaseline = "middle";
    for (let i = 1; i < 13; i++)
      g.fillText(i, 4 + 2.95 * Math.sin((i * Math.PI) / 6), 4.06 - 2.95 * Math.cos((i * Math.PI) / 6));
    g.lineCap = "round";
    for (const [turn, long, wide] of [
      [-1.05, 1.9, 0.3],
      [1.05, 2.7, 0.2],
    ]) {
      g.lineWidth = wide;
      g.beginPath();
      g.moveTo(4, 4);
      g.lineTo(4 + long * Math.sin(turn), 4 - long * Math.cos(turn));
      g.stroke();
    }
    g.beginPath();
    g.arc(4, 4, 0.3, 0, 7);
    g.fill();
  });
  face.position.z = 1.5;
  const all = group(
    mesh(
      turned(
        [
          [0.01, -1.6],
          [4.3, -1.6],
          [4.6, -1],
          [4.6, 1.5],
          [4.3, 1.75],
          [3.95, 1.5],
          [3.9, 1.3],
          [0.01, 1.3],
        ],
        0.14,
      ),
      gloss("#27506b"),
    ),
    face,
  );
  for (const s of [-1, 1]) {
    const bell = mesh(
      turned(
        [
          [1.9, 0],
          [1.75, 0.8],
          [1.1, 1.4],
          [0.01, 1.6],
        ],
        0.3,
      ),
      Object.assign(brass.clone(), { side: THREE.DoubleSide }),
      [s * 2.6, 4.9, 0],
    );
    bell.rotation.set(-Math.PI / 2, 0, 0);
    bell.rotation.order = "ZXY";
    bell.rotation.z = -s * 0.5;
    all.add(
      bell,
      rod([s * 2.2, 4, 0], [s * 2.7, 5.2, 0], 0.18, brass),
      rod([s * 2.4, -3.8, 0], [s * 3.3, -5.4, 0], 0.3, brass),
    );
  }
  all.add(rod([0, 4.4, 0], [0, 6.3, 0], 0.14, brass), rod([-0.5, 6.4, 0], [0.5, 6.4, 0], 0.3, brass));
  all.position.y = 5.7;
  return group(all);
}

function trophy() {
  const gold = metal("#e0ac45", 0.16);
  const cup = mesh(
    turned(
      [
        [0.01, 0],
        [2.1, 0],
        [2, 0.5],
        [0.6, 1.1],
        [0.55, 2.4],
        [1.2, 3.2],
        [3, 4.8],
        [3.7, 7.4],
        [3.95, 9.4],
        [3.7, 9.4],
        [3.4, 7.4],
        [2.7, 5.2],
        [0.01, 4.4],
      ],
      0.3,
    ),
    Object.assign(gold, { side: THREE.DoubleSide }),
    [0, 3.4, 0],
  );
  cup.rotation.x = -Math.PI / 2;
  const all = group(
    mesh(slab(5.6, 3.2, 5.6, 0.2, 0.12), gloss("#1b1a1c"), [0, 1.6, 0]),
    mesh(slab(3.6, 1.3, 0.1, 0.1, 0.03), gold, [0, 1.6, 2.85]),
    cup,
  );
  for (const s of [-1, 1]) {
    const handle = mesh(new THREE.TorusGeometry(1.9, 0.27, 24, 80, Math.PI * 1.15), gold, [s * 3.9, 9.9, 0]);
    handle.rotation.z = s > 0 ? -Math.PI * 0.62 : Math.PI * 0.47;
    all.add(handle);
  }
  return all;
}

function stool() {
  const seat = mesh(
    turned(
      [
        [0.01, 0.1],
        [3.4, 0.35],
        [4.2, 0.4],
        [4.4, 0],
        [4.1, -0.45],
        [0.01, -0.5],
      ],
      0.25,
    ),
    gloss("#e0672e"),
    [0, 13.2, 0],
  );
  seat.rotation.x = -Math.PI / 2;
  const all = group(seat);
  const wood = plastic("#d9b582", 0.55);
  const foot = (i, y) => {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    const r = 5 - y * 0.17;
    return [r * Math.cos(a), y, r * Math.sin(a)];
  };
  for (let i = 0; i < 4; i++)
    all.add(
      rod(foot(i, 0.4), foot(i, 12.8), 0.42, wood),
      rod(foot(i, i % 2 ? 4.4 : 5.4), foot(i + 1, i % 2 ? 4.4 : 5.4), 0.24, wood),
    );
  return all;
}

function controller() {
  const shape = both([
    [0, 2.2],
    [2.2, 2.1],
    [3.4, 0.4],
    [5, -1.3],
    [6.6, -0.4],
    [7, 2.4],
    [6.2, 5.6],
    [4.8, 6.9],
    [2.4, 7],
    [0, 6.9],
  ]);
  const shell = plastic("#e8e6e1", 0.42);
  const all = group(cut(shape, 1.4, 0.7, shell));
  const top = 2.1;
  const stick = (x, y) =>
    all.add(
      mesh(
        turned(
          [
            [1.35, 0],
            [1.35, 0.1],
            [1.15, 0.12],
          ],
          0.03,
        ),
        black,
        [x, y, top],
      ),
      mesh(
        turned(
          [
            [0.01, 1.0],
            [0.8, 1.1],
            [1, 0.95],
            [0.9, 0.7],
            [0.5, 0.5],
            [0.5, 0],
          ],
          0.08,
        ),
        rubber,
        [x, y, top],
      ),
    );
  stick(-2.3, 3.1);
  stick(2.3, 3.1);
  all.add(
    mesh(slab(2, 0.66, 0.4, 0.14, 0.08), black, [-4.6, 4.9, top + 0.1]),
    mesh(slab(0.66, 2, 0.4, 0.14, 0.08), black, [-4.6, 4.9, top + 0.1]),
  );
  [
    ["#d9482f", 0.85, 0],
    ["#e6b13c", 0, 0.85],
    ["#3f74a3", -0.85, 0],
    ["#4f8d5c", 0, -0.85],
  ].forEach(([c, x, y]) =>
    all.add(
      mesh(
        turned(
          [
            [0.01, 0.3],
            [0.36, 0.3],
            [0.42, 0],
          ],
          0.08,
        ),
        gloss(c),
        [4.6 + x, 4.9 + y, top],
      ),
    ),
  );
  all.add(
    mesh(
      turned(
        [
          [0.01, 0.12],
          [0.5, 0.12],
          [0.55, 0],
        ],
        0.04,
      ),
      steel,
      [0, 5.3, top],
    ),
  );
  all.position.y = -3;
  return lay(group(all));
}

/** Repaints a thing in the film's colours. Strong colours become main, pale ones white, dark ones navy, and metal turns to chrome. */
export function dress(thing, main = "#ee2f1b") {
  const done = new Map();
  const paint = (m) => {
    if (done.has(m)) return done.get(m);
    const c = m.clone();
    done.set(m, c);
    if (m.map || !m.color || m.transmission || m.isMeshBasicMaterial) return c;
    const { h, s, l } = m.color.getHSL({}, THREE.SRGBColorSpace);
    if (m.metalness > 0.5) {
      if (s > 0.25) c.color.set("#d5dbe2");
      return c;
    }
    c.color.set(s > 0.28 && l > 0.12 ? main : l > 0.6 ? "#f4f7fa" : m.name === "main" ? main : "#0d1a30");
    return c;
  };
  thing.traverse(
    (o) => o.isMesh && (o.material = Array.isArray(o.material) ? o.material.map(paint) : paint(o.material)),
  );
  return thing;
}

// name: [build, paper, camera, main colour]
const top = { at: [0, 1, 0], pitch: 62 };
export const THINGS = {
  guitar: [guitar, "#a9d4f7", { ...top, at: [0.4, 1, 0.4], dist: 108, yaw: 50, pitch: 76 }],
  skateboard: [skateboard, "#f1f5f9", { at: [0, 2.4, 0], dist: 74, yaw: 58, pitch: 34 }],
  dumbbell: [dumbbell, "#a9d4f7", { at: [0, 2.7, 0], dist: 66, yaw: 50, pitch: 24 }],
  camera: [camera, "#a9d4f7", { at: [0, 4, 0.6], dist: 56, yaw: 24, pitch: 16 }],
  lamp: [lamp, "#12284a", { at: [1.6, 8, 0], dist: 80, yaw: 14, pitch: 9 }],
  headphones: [headphones, "#ee2f1b", { ...top, at: [0, 0, -0.8], dist: 66, yaw: 20 }],
  radio: [radio, "#dcebf8", { at: [0.4, 6.4, 0], dist: 86, yaw: -24, pitch: 12 }],
  turntable: [turntable, "#12284a", { at: [0, 1, 0.4], dist: 82, yaw: 26, pitch: 48 }],
  clock: [clock, "#a9d4f7", { at: [0, 6.2, 0], dist: 66, yaw: -20, pitch: 10 }],
  trophy: [trophy, "#ee2f1b", { at: [0, 6.6, 0], dist: 72, yaw: 24, pitch: 10 }],
  stool: [stool, "#f1f5f9", { at: [0, 6.8, 0], dist: 78, yaw: 30, pitch: 18 }],
  controller: [controller, "#ee2f1b", { ...top, at: [0, 1, -0.2], dist: 66, yaw: -16 }],
};
