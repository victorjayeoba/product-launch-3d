// What happens in each shot. t is seconds since the shot began, long is how long it lasts.
import { ease, land, mix, orbit, path } from "studio";
import { AXIS, camera } from "./product.js";

const LENS = [...AXIS, 3];

export default function (set) {
  const cam = camera();
  set.props.add(cam);

  return {
    edge(t, long) {
      const p = t / long;
      return {
        camera: orbit({
          at: [mix(3.4, 2.2, p), 6.2, 0.4],
          dist: 34,
          yaw: mix(38, 26, p),
          pitch: 24,
          mm: 135,
          f: 16,
          focus: [3, 6.9, 0],
        }),
        lights: [
          { at: [mix(-34, 6, ease(t, -0.6, long + 0.6)), 26, -10], size: [5, 60], power: 9, to: [2, 6, 0] },
        ],
        dome: 0.012,
        ground: { color: "#0b0b0d", rough: 0.35, shine: 0.6 },
      };
    },
    eye(t, long) {
      const p = t / long;
      cam.iris(mix(mix(1.55, 0.28, ease(t, 0.5, 1.35)), 1.55, land(t, 1.5, 1.62)));
      return {
        camera: orbit({
          at: [...AXIS, 4],
          dist: mix(30, 17, p),
          yaw: mix(-20, -5, p),
          pitch: mix(9, 3, p),
          mm: 85,
          f: 13,
          focus: [...AXIS, 4.2],
        }),
        lights: [
          { at: [mix(-20, -9, p), 26, 34], size: [16, 10], power: 11 },
          { at: [30, 6, 22], size: [6, 34], power: 9 },
          { at: [-34, 8, 6], size: [6, 34], power: 6 },
          { at: [10, -6, 44], size: [40, 16], power: 0.8 },
        ],
        dome: 0.1,
        middle: LENS,
        ground: { color: "#0b0b0d", rough: 0.35, shine: 0.6 },
      };
    },
    apart(t, long) {
      // The front leaves first and comes home last
      const far = {
        front: 12.4,
        glass1: 10.4,
        grip: 8,
        glass2: 6.4,
        blades: 5,
        stops: 3.2,
        glass3: 1.6,
        mount: 0.4,
      };
      const open = (i) => ease(t, i * 0.05, 1.3 + i * 0.05) * (1 - ease(t, 3.05 - i * 0.04, 3.9 - i * 0.04));
      Object.entries(far).forEach(([name, z], i) => (cam.parts[name].position.z = z * open(i)));
      cam.iris(0.55);
      const say = (a, b) => land(t, a, a + 0.4) * (1 - ease(t, b, b + 0.25));
      return {
        camera: orbit({
          ...path(t, [
            [0, { yaw: 40, pitch: 10, dist: 54 }],
            [2, { yaw: 58, pitch: 12, dist: 66 }],
            [long, { yaw: 72, pitch: 10, dist: 56 }],
          ]),
          at: [0.4, 4, mix(1.5, 7, open(0))],
          mm: 85,
          f: 18,
        }),
        lights: [
          { at: [-30, 44, 26], size: [34, 34], power: 6.5 },
          { at: [46, 16, 14], size: [10, 40], power: 6 },
          { at: [20, 30, -40], size: [40, 12], power: 5 },
        ],
        dome: 0.32,
        exposure: 1.12,
        middle: [0.7, 4, 7],
        reach: 24,
        ground: { color: "#c9c5bd", rough: 0.7, near: 90, far: 330 },
        over({ callout }) {
          callout("Nine blades", { on: cam.parts.blades, at: [0, 1.75, 2.9] }, [0.5, 0.2], say(1.2, 2.7), {
            color: "#1b1b1d",
          });
        },
      };
    },
    whole(t, long) {
      const p = t / long;
      return {
        camera: orbit({
          at: [mix(-2.4, -3.6, p), 3.9, 0],
          dist: mix(60, 54, p),
          yaw: mix(-44, -22, ease(t, -1.2, 3.4)),
          pitch: mix(13, 9, p),
          mm: 85,
          f: 16,
          focus: [1, 4, 4],
        }),
        lights: [
          { at: [-14, 40, 24], size: [44, 20], power: 7 },
          { at: [40, 16, 14], size: [12, 44], power: 8 },
          { at: [-42, 14, 6], size: [12, 40], power: 6 },
          { at: [22, -4, 44], size: [44, 34], power: 1.5 },
        ],
        dome: 0.12,
        ground: { color: "#141416", rough: 0.22, shine: 0.75 },
      };
    },
  };
}
