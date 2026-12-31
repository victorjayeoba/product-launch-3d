// Ten seconds without a cut. Every thing is the same object from start to end: it loses its bubble, joins the ring and gets a new one.
import { THREE, chance, ease, land, mix, orbit, path } from "studio";
import { bump, fade, leave, pointer, word } from "moves";
import { group, phone, picture } from "parts";
import { sheet } from "screens";
import {
  actor,
  airy,
  chip,
  float,
  flood,
  letters,
  line,
  loop,
  onTop,
  onWall,
  photo,
  room,
  seal,
  solid,
  spin,
  still,
} from "world";
import { BUYERS, INK, RED, SKY, WHITE, home, listing } from "./product.js";
import { THINGS, dress } from "./things/product.js";

const TAU = Math.PI * 2;
const SLOTS = 22;
const oval = loop(SLOTS, 15.4, 7.6);
const MIDDLE = [0.2, 0, -1.2];

// at, size, turn, fill: its first bubble. slot: its place in the ring, as itself (ring: size, turn) or as a photo. later: its second bubble
const CAST = {
  camera: {
    at: [15.6, 5.2, -2.4],
    size: 3.1,
    turn: [0.1, -0.5, 0.08],
    fill: 0.76,
    from: [0.3, 0.1, 25],
    slot: 17,
    ring: 3.2,
    ringTurn: [0.05, 0.5, 0],
    later: { at: [10.8, 5.3, -4], size: 3.4, turn: [0.1, -0.5, 0.06] },
  },
  guitar: {
    at: [-5.6, 8.1, -9],
    size: 3.5,
    turn: [1.35, 0.4, -0.7],
    fill: 0.82,
    slot: 4,
    ring: 3.7,
    ringTurn: [1.45, 0.25, -0.6],
  },
  clock: {
    at: [0.6, 6, 1],
    size: 1.9,
    turn: [0.05, 0.35, -0.12],
    fill: 0.72,
    slot: 6,
    ring: 2.8,
    ringTurn: [0, -0.3, 0.1],
    later: { at: [-13.4, 7.2, -6], size: 1.6, turn: [0.1, 0.4, -0.1] },
  },
  headphones: {
    at: [16.3, -4.2, 1.6],
    size: 2.9,
    turn: [1.2, 0, 0.3],
    fill: 0.74,
    slot: 12,
    ring: 2.9,
    ringTurn: [1.2, 0, 0.2],
    later: { at: [13.4, -6.4, 1], size: 1.8, turn: [1.2, 0, 0.4] },
  },
  skateboard: {
    at: [-0.2, -6.9, -1],
    size: 2.7,
    turn: [0.5, 0.7, 0.5],
    fill: 0.84,
    slot: 19,
    ring: 3,
    ringTurn: [0.6, 0.6, 0.4],
  },
  trophy: {
    at: [-17.5, 8.4, -10],
    size: 2.2,
    turn: [0.1, -0.3, 0.15],
    fill: 0.7,
    slot: 3,
    later: { at: [-15.4, -1.4, -9], size: 1.9, turn: [0.1, -0.3, 0.1] },
  },
  controller: { at: [-12.5, -8.6, 9], size: 2.6, turn: [1.1, 0.2, 0.3], fill: 0.72, slot: 14 },
  radio: { at: [20.5, 9.5, -14], size: 2.4, turn: [0.1, 0.5, 0.1], fill: 0.72, slot: 7 },
  dumbbell: { at: [-9.4, -6.4, -3], size: 1.3, turn: [0.3, 0.8, 0.2], fill: 0.7, slot: 13 },
  lamp: { at: [21, -9.5, -8], size: 2.1, turn: [0, 0.1, 0], fill: 0.76, slot: 1 },
};
// White ones that rise when the room is red: name, bubble at, size, turn, fill
const RISING = [
  ["clock", [-10.4, 8.2, -5], 1.3, [0.1, 0.4, -0.1], 0.72],
  ["headphones", [7.6, 8, -9], 1.7, [1.2, 0, 0.4], 0.72],
  ["trophy", [3.6, -9.4, -6], 2.6, [0.1, -0.3, 0.12], 0.74],
  ["guitar", [17.6, 8.6, -8], 3.2, [1.3, 0.3, -0.6], 0.84],
  ["controller", [-17.8, -9, 7], 2.4, [1.1, 0.2, 0.3], 0.74],
  ["skateboard", [-18.8, 2.2, -7], 1.6, [0.5, 0.7, 0.5], 0.82],
];
const PHONE_SLOT = 18;

const sum = (a, b) => a.map((v, i) => v + b[i]);

// Where a place in the ring is now: it swings in after the pop, drifts, and races as it shuts
const slot = (i, t, M) =>
  oval(
    i,
    0.35 / SLOTS +
      0.13 * (land(t, M.pop, M.pop + 1.2) - 1) +
      0.055 * (t - M.pop) +
      0.5 * leave(t, M.shut - 0.75, M.shut),
  );

export default async function (set, { marks: M, shots }) {
  const photos = Object.fromEntries(
    await Promise.all(Object.keys(THINGS).map(async (n) => [n, await picture(`/film/photos/${n}.jpg`)])),
  );
  const add = (o) => (set.props.add(o), o);
  const thing = (name, main) => add(actor(dress(THINGS[name][0](), main)));

  const wall = add(room(SKY, RED));
  const handset = add(airy(phone({ color: "#c9d2dc" })));
  const { w, h } = handset.screen;
  const pages = { home: sheet(w, h, home(photos)), listing: sheet(w, h, listing(photos)) };
  const spill = flood(handset, RED);
  const sold = [
    ["Sold", 1.25, 0.4],
    ["$210", 2.2, 0.53],
  ].map(([text, size, down]) => {
    const m = solid(word(text, size, { weight: 650, color: "#ffffff" }));
    handset.add(m);
    return Object.assign(m, { home: handset.at(w / 2, h * down, 0.06) });
  });
  const BUTTON = [(338 / 393) * w, h - (44 / 393) * w];

  const cast = Object.entries(CAST).map(([name, how], i) => ({ ...how, name, i, body: thing(name) }));
  const rising = RISING.map(([name, at, size, turn, fill], i) => ({
    at,
    size,
    turn,
    fill,
    i,
    body: thing(name, WHITE),
  }));

  // What fills the rest of the ring. Photos of the things that were in bubbles come out of those bubbles, the others out of the phone
  const cards = [
    [0, photo(photos.camera, 6)],
    [1, photo(photos.lamp, 4.4, 4.4)],
    [2, chip("Guitar", "$220", { symbol: "guitar", color: RED })],
    [3, photo(photos.trophy, 4.2, 5)],
    [5, photo(photos.turntable, 5.4)],
    [7, photo(photos.radio, 5.8)],
    [8, photo(photos.guitar, 4, 4.8)],
    [9, photo(still(pages.listing), 3.1, 6.7, 0.5)],
    [10, seal("Wanted", RED, 1.9)],
    [11, photo(photos.stool, 4.2, 5)],
    [13, photo(photos.dumbbell, 5.2)],
    [14, photo(photos.controller, 4.8, 4.8)],
    [15, chip("Sells in", "2 days", { symbol: "truck", color: RED })],
    [16, photo(photos.skateboard, 5.6)],
    [20, photo(photos.headphones, 5, 4)],
    [21, photo(photos.clock, 4.2, 4.8)],
  ].map(([i, body]) => ({ i, body: add(airy(group(body))), from: cast.find((c) => c.slot === i)?.at }));

  const say = (parts, size, look) => line(parts, size, look).map((w) => (add(w.m), w));
  const dark = { weight: 600, color: INK };
  const own = [...say(["You", "own", "it."], 2.5, dark), ...say(["You", "never", "use", "it."], 2.5, dark)];
  const wants = say(["Somebody", "wants", "it."], 2.5, dark);
  for (const { m } of wants) onTop(m); // the ring forms and shuts right across them
  const gone = letters("Gone.", 8.4, { weight: 650, color: "#ffffff", tight: -0.05 }).map(add);
  const sell = say(["Sell", "what", "you", "never", "use."], 1.45, { weight: 550, color: "#ffffff" });
  const small = add(solid(word("Made-up app", 0.7, { weight: 500, color: "#ffffff" })));
  const offers = BUYERS.map(([name, price, , color]) => add(chip(`${name} offered`, price, { name, color })));
  const you = add(pointer("You"));

  function world(t, u) {
    const red = ease(t, M.sell + 0.05, M.sell + 0.6);

    // The lens: out of focus behind one bubble, back for the ring, in on the button, back for the name
    const lens = path(t, [
      [0, { dist: 45, yaw: 5, pitch: 1, x: 0, y: 0, f: 3.2, sharp: 25 }],
      [0.45, { dist: 45.5, yaw: 1.5, pitch: 0, x: 0, y: 0, f: 3.2, sharp: 0.5 }],
      [M.pop, { dist: 46.5, yaw: -1.5, pitch: 0, x: 0, y: 0, f: 3.5, sharp: 0 }],
      [M.pop + 0.8, { dist: 50, yaw: -3, pitch: 0, x: 0, y: 0, f: 4, sharp: 0 }],
      [M.shut - 0.4, { dist: 49, yaw: 0, pitch: 0, x: 0, y: 0, f: 4, sharp: 0 }],
      [M.shut + 0.4, { dist: 40.5, yaw: 3, pitch: 0, x: 0, y: 0, f: 4, sharp: 1.5 }],
      [6, { dist: 37, yaw: -2, pitch: 1, x: 0.1, y: -0.3, f: 4, sharp: 1.9 }],
      [M.sell, { dist: 32.5, yaw: -7, pitch: 2, x: 0.3, y: -2, f: 4, sharp: 1 }],
      [M.name - 0.1, { dist: 46, yaw: 2, pitch: 0, x: 0, y: 0, f: 4, sharp: 2.5 }],
      [10, { dist: 44, yaw: -1, pitch: 0, x: 0, y: 0, f: 4, sharp: 1 }],
    ]);
    const camera = orbit({
      at: [lens.x, lens.y, 0],
      dist: lens.dist,
      yaw: lens.yaw,
      pitch: lens.pitch,
      mm: 50,
      f: lens.f,
      focus: [0, 0, lens.sharp],
    });

    // The phone swings in, becomes one of the ring, then grows out of it with a full turn
    {
      const come = land(t, 0.3, 1.25);
      const join = ease(t, M.pop - 0.02, M.pop + 0.7);
      const grow = ease(t, M.shut - 0.6, M.shut + 0.32);
      const drop = leave(t, M.sell + 0.62, M.sell + 1.02);
      const place = slot(PHONE_SLOT, t, M);
      const first = {
        at: sum(mix([25, -9, 12], [8.3, -0.3, 0], come), float(3, t, 0.15)),
        turn: sum(mix([0.3, -2.2, -0.5], [-0.03, -0.42, -0.07], come), [0, 0.06 * t, 0]),
      };
      let at = mix(mix(first.at, place.at, join), [0.2, 0, 0], grow);
      let turn = mix(mix(first.turn, place.turn, join), [-0.05, 0.22 + TAU, 0.03], grow);
      at[2] += 7 * Math.sin(Math.PI * join) * (join < 1);
      if (t > M.shut) {
        const calm = ease(t, M.shut + 0.2, M.shut + 0.9);
        turn = sum(turn, [0, (-0.16 * (t - M.shut) + 0.1) * calm, 0]);
        M.offers.forEach((s, i) => {
          const hit = bump(t, s - 0.02, s + 0.4);
          turn = sum(turn, [0, (i === 1 ? -0.09 : 0.09) * hit, (i === 1 ? -0.02 : 0.02) * hit]);
          at[2] -= 0.5 * hit;
        });
        at[2] -= 0.7 * bump(t, M.sell - 0.04, M.sell + 0.24);
      }
      at = sum(at, [2 * drop, -30 * drop, 0]);
      turn = sum(turn, [0.5 * drop, 0.4 * drop, -0.6 * drop]);
      handset.position.set(...at);
      handset.rotation.set(...turn);
      handset.scale.setScalar(mix(mix(1, 0.44, join), 1, grow));
      handset.visible = drop < 1;
      const tick = (v) => Math.round(v * 60) / 60; // a page is repainted at most once a frame
      if (t < M.shut - 0.14) {
        handset.show(pages.home.paint({ worth: Math.round(1284 * land(tick(t), 0.7, 1.5)) }), 0.98);
      } else {
        const n = M.offers.filter((s) => t >= s).length;
        const roll = n ? land(tick(t), M.offers[n - 1], M.offers[n - 1] + 0.36) : 1;
        handset.show(
          pages.listing.paint({ offers: n, roll, pressed: t >= M.sell - 0.03 && t < M.sell + 0.14 ? 1 : 0 }),
          0.98,
        );
      }
      spill(...BUTTON, 17 * ease(t, M.sell + 0.03, M.sell + 0.34));
      sold.forEach((m, i) => {
        const at = M.sell + 0.2 + 0.07 * i;
        const up = land(t, at, at + 0.36);
        m.position.set(m.home[0], m.home[1] - 1.4 * (1 - up), m.home[2]);
        m.scale.setScalar(0.6 + 0.4 * up);
        m.visible = t >= at;
      });
      handset.updateMatrixWorld(true);
    }

    // The red goes on behind the phone, on the wall
    const hit = onWall(camera, handset.localToWorld(new THREE.Vector3(...handset.at(...BUTTON))));
    const far = ease(t, M.sell + 0.1, M.sell + 0.85);
    wall.paint(...(t < M.sell + 0.8 ? [hit.x, hit.y] : [0, 0]), t < M.sell + 0.8 ? 90 * far : 400);
    wall.slide(1.6 * t - 9);

    // The things
    for (const c of cast) {
      const start = c.name === "camera" ? 0.1 : 0.02 * c.i;
      const come = c.name === "camera" ? ease(t, start, 1.05) : land(t, start - 0.35, start + 1.1);
      const from = c.from ?? [c.at[0] * 1.5, c.at[1] - 8, c.at[2] + 5];
      const burst = M.pop + 0.03 * ((c.i * 7) % 10) - 0.12;
      const go = ease(t, burst, burst + 0.68);
      const place = slot(c.slot, t, M);
      let at = mix(sum(mix(from, c.at, come), float(c.i, t)), place.at, go);
      at[2] += 8 * Math.sin(Math.PI * go) * (go < 1);
      let turn = mix(sum(c.turn, spin(c.i, t)), c.ringTurn ?? place.turn, go);
      if (c.ringTurn && go < 1) turn[1] += TAU * go;
      let size = mix(c.size * c.fill, c.ring ?? 0, c.ring ? go : ease(t, burst, burst + 0.3));
      let skin = c.size * (1 + 0.12 * leave(t, burst - 0.12, burst));
      let pop = (t - burst) / 0.42;

      if (t >= M.shut - 0.5 && c.later) {
        const back = ease(t, M.shut - 0.45, M.shut + 0.4);
        const up = leave(t, M.sell + 0.1, M.sell + 0.62);
        at = mix(place.at, sum(c.later.at, float(c.i, t)), back);
        turn = mix(c.ringTurn ?? place.turn, sum(c.later.turn, spin(c.i, t)), back);
        size = mix(c.ring ?? 0, c.later.size * c.fill, back);
        skin = c.later.size * land(t, M.shut + 0.1, M.shut + 0.5);
        pop = 0;
        if (c.name === "camera") {
          const near = ease(t, M.sell + 0.12, M.name + 0.25);
          const away = ease(t, M.name + 0.6, 11.6);
          at = sum(mix(at, [13.6, -3.2, 5], near), [13 * away, 5 * away, 0]);
          turn = sum(mix(turn, [0.12, -0.62, 0.2], near), [0, 0.5 * away, 0.2 * away]);
          size = mix(size, 5.4 * 0.8, near);
          skin = mix(skin, 5.4, near);
        } else at[1] += 26 * up;
        c.body.visible = c.name === "camera" || up < 1;
      } else {
        const shut = leave(t, M.shut - 0.5, M.shut);
        at = mix(at, MIDDLE, shut);
        size *= 1 - 0.85 * shut;
        c.body.visible = t < M.shut;
      }
      c.body.pose({ at, turn, size, skin, pop });
    }

    // The rest of the ring
    cards.forEach(({ i, body, from }, k) => {
      const start = M.pop - 0.04 + 0.008 * k;
      const go = ease(t, start, start + 0.7);
      const shut = leave(t, M.shut - 0.5, M.shut);
      const place = slot(i, t, M);
      const at = mix(mix(from ?? [8.3, -0.3, 0.8], place.at, go), MIDDLE, shut);
      at[2] += (6 + 5 * chance(i)) * Math.sin(Math.PI * go) * (go < 1);
      body.position.set(...at);
      body.rotation.set(...sum(place.turn, [0, (i % 2 ? 1 : -1) * 1.1 * (1 - go), 0]));
      body.scale.setScalar(Math.max(1e-3, land(t, start + 0.04, start + 0.5) * (1 - 0.85 * shut)));
      body.visible = t >= start && t < M.shut;
    });

    // Words
    const rise = (m, x, y, at, z = 0, far = 1.7) => {
      m.position.set(x, y - far * (1 - land(t, at, at + 0.42)), z);
      fade(m, (t - at) / 0.12, u);
    };
    const blown = leave(t, M.pop - 0.12, M.pop + 0.24);
    own.forEach(({ m, left }, i) => {
      rise(m, -16.4 + left - 34 * blown, i < 3 ? 2.1 : -1.3, [0.2, 0.3, 0.4, 0.86, 0.98, 1.1, 1.22][i]);
      if (blown >= 1) m.visible = false;
    });
    const shrink = 1 - leave(t, M.shut - 0.36, M.shut - 0.04);
    wants.forEach(({ m, x }, i) => {
      rise(m, x * shrink, 0, M.pop + 0.42 + 0.09 * i);
      m.scale.setScalar(Math.max(0.01, shrink));
      if (t > M.shut - 0.06) m.visible = false;
    });
    gone.forEach((m, i) => {
      const at = M.name - 0.2 + 0.05 * i;
      const up = land(t, at, at + 0.55);
      m.position.set(-14.6 + m.x, 1.4 - 17 * (1 - up), 0);
      m.rotation.z = -0.25 * (1 - up);
      m.visible = t >= at;
    });
    sell.forEach(({ m, left }, i) => rise(m, -14.2 + left, -5.2, M.name + 0.5 + 0.09 * i));
    rise(small, -14.2 + small.wide / 2, -7.7, M.name + 1.15);

    // The offers, thrown at the phone from beside the lens
    const spots = [
      [-5.9, 2.6, 2.6],
      [6.3, -1.2, 2.8],
      [-6.7, -4.4, 2.8],
    ];
    offers.forEach((o, i) => {
      const s = M.offers[i];
      const side = Math.sign(spots[i][0]);
      const fly = ease(t, s - 0.4, s + 0.03);
      const off = leave(t, M.sell + 0.05, M.sell + 0.5);
      const knock = bump(t, s, s + 0.4);
      const at = sum(mix([side * 17, spots[i][1] * 2.2, 20], spots[i], fly), float(i + 4, t, 0.1 * fly));
      o.position.set(at[0] + side * (24 * off - 0.4 * knock), at[1], at[2] - 0.5 * knock);
      o.rotation.set(0, side * (-0.2 - 0.9 * (1 - fly) - 0.6 * off), 0.02 * side - 0.25 * side * (1 - fly));
      o.visible = t > s - 0.4 && off < 1;
    });

    // You
    {
      const to = ease(t, M.sell - 0.8, M.sell - 0.12);
      const p = handset.localToWorld(new THREE.Vector3(...handset.at(...BUTTON, 0.5)));
      const down = bump(t, M.sell - 0.06, M.sell + 0.16);
      you.position.set(...mix([13, -13, 8], p.toArray(), to));
      you.position.y += 1.4 * Math.sin(Math.PI * to);
      you.scale.setScalar(0.92 * (1 - 0.14 * down));
      fade(you, t < M.sell - 0.8 ? 0 : 1 - (t - M.sell - 0.18) / 0.12, u);
    }

    rising.forEach(({ at, size, turn, fill, i, body }) => {
      const start = M.sell + 0.25 + 0.07 * i;
      const up = land(t, start, start + 1.5);
      body.pose({
        at: sum([at[0], at[1] - 27 * (1 - up) + 0.35 * (t - M.name), at[2]], float(i, t)),
        turn: sum(turn, spin(i, t)),
        size: size * fill,
        skin: size,
      });
      body.visible = t >= start;
    });

    return {
      camera,
      lights: [
        { at: [-74, 80, 93], size: [9, 9], power: mix(900, 620, red), color: "#fff3e2", seen: false },
        { at: [60, 20, 40], size: [26, 70], power: 2.2 },
        { at: [-60, 6, 46], size: [16, 70], power: 2.2 },
        { at: [6, 30, 70], size: [70, 40], power: 1 },
        { at: [0, 70, 10], size: [80, 20], power: 1.4 },
      ],
      dome: {
        power: mix(0.95, 1.05, red),
        color: `#${new THREE.Color("#d6eaff").lerp(new THREE.Color("#ffe3dc"), red).getHexString()}`,
      },
      middle: [0, 0, -4],
      reach: 46,
      ground: null,
      sky: SKY,
      corners: 0.06,
    };
  }

  return Object.fromEntries(shots.map(([name, from]) => [name, (t, _, u) => world(from + t, u)]));
}
