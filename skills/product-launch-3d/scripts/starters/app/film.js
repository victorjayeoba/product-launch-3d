// What happens in each shot. t is seconds since the shot began, long is how long it lasts.
import { chance, ease, land, mix, orbit, seenIn } from "studio";
import { slab } from "parts";
import { climb, crowd, typed } from "screens";
import { CARD, YELLOW, answers, app, question } from "./product.js";

const DARK = { color: "#0c0d11", rough: 0.2, shine: 0.7 };

export default function (set, film) {
  const { text } = film.typing;
  const keys = typed(film.typing);
  const phone = app(text, film.total);
  const card = question(text);

  const houses = [];
  for (let row = 0; row < 26; row++)
    for (const side of [-1, 1])
      for (let level = 0; level < 4; level++) {
        const i = houses.length;
        houses.push({
          at: [
            side * (9 + level * 0.7 + chance(i) * 1.6),
            4.6 + level * 3.3,
            14 - row * 7.4 - chance(i + 9) * 3,
          ],
          turn: [level * 0.05, -side * (0.42 + chance(i + 5) * 0.22), 0],
        });
      }
  const street = crowd(...CARD, answers, houses);

  const seats = [];
  for (let ring = 0; ring < 8; ring++) {
    const r = 18 + ring * 6;
    const count = Math.floor((2 * Math.PI * r) / 10);
    for (let k = 0; k < count; k++) {
      const a = ((k + (ring % 2) / 2) / count) * Math.PI * 2;
      // Open at the corner where the words go
      if (r > 20 && Math.cos(a) > 0.5 && Math.sin(a) < 0.6) continue;
      seats.push({
        at: [Math.sin(a) * r, 2 + ring * ring * 0.25 + ring, Math.cos(a) * r],
        turn: [-0.35, a + Math.PI, 0],
        size: 1.35,
        r,
      });
    }
  }
  const square = crowd(...CARD, answers, seats, {
    badge: { shape: slab(1, 1, 0.14, 0.5, 0.05), at: [2.35, 0.6], color: YELLOW },
  });

  for (const thing of [phone, card, street, square]) {
    thing.visible = false; // each shot turns on what it needs
    set.props.add(thing);
  }
  const show = (...things) => things.forEach((thing) => (thing.visible = true));

  return {
    type(t, long) {
      const p = t / long;
      show(phone);
      phone.show(phone.asking.paint({ count: keys.filter((at) => at <= t).length }));
      const x = mix(-0.9, 0.4, ease(t, -0.4, 2.2));
      return {
        camera: orbit({
          at: [x, 11.2, 0.4],
          dist: mix(17, 19, p),
          yaw: mix(-34, -20, p),
          pitch: 12,
          mm: 110,
          f: 18,
          focus: [x, 11.1, 0.4],
          roll: 5,
        }),
        lights: [
          { at: [-30, 50, 24], size: [30, 14], power: 18 },
          { at: [34, 24, 30], size: [16, 40], power: 5 },
          { at: seenIn(mix(-20, -38, p), 0, -4), size: [8, 60], power: 1.2 },
        ],
        dome: 0.05,
        middle: [0, 10, 0],
        ground: DARK,
      };
    },
    press(t, long) {
      const p = t / long;
      show(phone);
      phone.show(
        phone.asking.paint({ count: text.length, cursor: false }),
        mix(1, 0.03, ease(t, 0.76, 1.05)),
      );
      phone.button.position.z += 0.35 * ease(t, 0, 0.62) - 0.52 * land(t, 0.68, 0.79);
      return {
        camera: orbit({
          at: [1.25, 13.1, 0.5],
          dist: mix(16, 12.5, p) - 0.7 * land(t, 0.72, 1),
          yaw: mix(46, 38, p),
          pitch: 20,
          mm: 135,
          f: 28,
          focus: [2.2, 13.2, 0.9],
          roll: -6,
        }),
        lights: [
          { at: [-20, 44, 40], size: [34, 26], power: 17 },
          { at: seenIn(42, 90, 6), size: [14, 60], power: 6 },
        ],
        dome: 0.06,
        middle: [2, 13, 0],
        ground: DARK,
      };
    },
    street(t, long) {
      const z = mix(-140, -6, t / long);
      show(street, card);
      card.paint();
      card.position.set(0.5 * Math.sin(t * 1.7), 6.2 + 0.4 * Math.sin(t * 2.1), z + 3 * ease(t, 0.2, long));
      card.rotation.set(-0.05, 0.14 * Math.sin(t * 1.3), -0.07 * Math.cos(t * 1.7));
      street.glow((i) => mix(0.04, 0.5, ease(z + 7 - houses[i].at[2], 0, 9)));
      return {
        camera: {
          from: [mix(-3.4, 2.8, t / long), 4.6, z + 20],
          at: [0, 7.3, z],
          mm: 32,
          f: 14,
          focus: [0, 6.4, z + 3],
        },
        lights: [
          { at: [0, 60, z + 16], size: [40, 40], power: 6 },
          { at: [-50, 20, z + 10], size: [8, 50], power: 6 },
          { at: [50, 20, z + 10], size: [8, 50], power: 6 },
        ],
        dome: 0.03,
        middle: [0, 6, z],
        reach: 34,
        ground: { ...DARK, near: 40, far: 130 },
        sky: "#0a0c12",
      };
    },
    yes(t, long) {
      const p = ease(t, -1, long + 0.4);
      const front = mix(6, 72, ease(t, 0, 2.1));
      show(square, card);
      const yaw = mix(24, 0, p);
      const pitch = mix(14, 40, p);
      const camera = orbit({ at: [0, 8, 0], dist: mix(46, 96, p), yaw, pitch, mm: 32, f: 40 });
      // The question rises with the camera, so it stays big while the crowd grows
      const away = Math.hypot(...camera.at.map((v, i) => camera.from[i] - v));
      card.position.set(...mix(camera.at, camera.from, 1 - 34 / away));
      card.rotation.order = "YXZ";
      card.rotation.set((-pitch * Math.PI) / 180, (yaw * Math.PI) / 180, 0);
      card.scale.setScalar(2.2);
      card.paint(climb((Math.floor(t * 15) / 15 - 0.1) / 1.9, film.total));
      const on = (i) => ease(front - seats[i].r + chance(i) * 5, 0, 6);
      square.glow((i) => mix(0.04, 0.6, on(i)), on);
      return {
        camera,
        lights: [
          { at: [0, 200, 20], size: [150, 60], power: 5 },
          { at: [0, 90, -190], size: [200, 30], power: 1.2 },
        ],
        dome: 0.05,
        middle: [0, 10, 0],
        reach: 75,
        ground: { ...DARK, near: 110, far: 380 },
        sky: "#0a0c12",
      };
    },
    phone(t, long) {
      const p = t / long;
      show(phone);
      phone.button.visible = false;
      phone.show(phone.home);
      return {
        camera: orbit({
          at: [mix(-6.4, -7, p), 6.7, 0],
          dist: mix(66, 61, p),
          yaw: mix(-32, -20, ease(t, -1.2, 3)),
          pitch: 6,
          mm: 85,
          f: 18,
          focus: [0, 7.6, 0.4],
        }),
        lights: [
          { at: seenIn(-24, 90, 14), size: [16, 70], power: 8 },
          { at: seenIn(-24, -90, 14), size: [16, 70], power: 6 },
          { at: [0, 60, -10], size: [50, 16], power: 7 },
        ],
        dome: 0.05,
        middle: [0, 7, 0],
        ground: DARK,
      };
    },
  };
}
