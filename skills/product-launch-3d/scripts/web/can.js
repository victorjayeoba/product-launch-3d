// A drink can with a lid that opens. Units are centimetres, standing on the floor.
import { THREE, drops, gloss, group, mesh, metal, plastic, turned, wrapped } from "parts";

const up = (geometry) => geometry.rotateX(-Math.PI / 2);
const oval = (y, w, h) => new THREE.Shape().absellipse(0, y, w, h, 0, Math.PI * 2);
const block = (w, from, to, r) =>
  new THREE.Shape()
    .moveTo(-w + r, from)
    .lineTo(w - r, from)
    .quadraticCurveTo(w, from, w, from + r)
    .lineTo(w, to - r)
    .quadraticCurveTo(w, to, w - r, to)
    .lineTo(-w + r, to)
    .quadraticCurveTo(-w, to, -w, to - r)
    .lineTo(-w, from + r)
    .quadraticCurveTo(-w, from, -w + r, from);
const cut = (shape, hole) => (shape.holes.push(hole), shape);
const plate = (shape, thick, edge) =>
  up(
    new THREE.ExtrudeGeometry(shape, {
      depth: thick - edge * 2,
      bevelThickness: edge,
      bevelSize: edge,
      bevelOffset: -edge,
      bevelSegments: 4,
      curveSegments: 48,
    }).translate(0, 0, edge),
  );

/** radius and tall: 2.65 and 13.4 is a slim 250 ml, 2.9 and 14.5 a sleek 330 ml, 3.3 and 11.5 a classic 330 ml.
 * draw paints the label, see wrapped(). wet is how many water drops. inside is the colour of the drink.
 * open(pull, push) lifts the tab and pushes the mouth in, in degrees. Around open(50, 75) and back to open(4, 75). */
export function can({ radius = 2.65, tall = 13.4, draw, look, wet = 0, inside = "#241006" }) {
  const flat = tall - 0.45; // height of the lid's panel
  const silver = metal("#c9cbcd", 0.24);
  const brushed = metal("#b9bcbf", 0.34);
  const skin = wrapped(
    [
      [2.06, 0.06],
      [2.15, 0],
      [2.24, 0.06],
      [radius - 0.12, 0.7],
      [radius, 1.25],
      [radius, tall - 1.9],
      [2.52, tall - 0.8],
      [2.47, tall - 0.35],
    ],
    draw,
    look,
    0.4,
  );
  const seam = turned(
    [
      [2.44, tall - 0.36],
      [2.55, tall - 0.36],
      [2.62, tall - 0.28],
      [2.62, tall - 0.06],
      [2.58, tall],
      [2.47, tall],
      [2.42, tall - 0.06],
      [2.2, flat - 0.24],
      [2.1, flat - 0.24],
      [2.02, flat - 0.02],
      [1.93, flat - 0.02],
    ],
    0.035,
  );
  // Seen from above, a shape's y runs away from us, so the mouth is at minus y
  const panel = plate(cut(oval(0, 1.97, 1.97), oval(-1.08, 0.98, 0.7)), 0.06, 0.012);
  const bead = up(new THREE.TorusGeometry(1.8, 0.035, 12, 160).scale(1, 1, 0.7));
  // The same piece twice: bright while it is part of the lid, dark once it hangs inside, where no light reaches
  const piece = plate(oval(-0.7, 0.955, 0.675), 0.05, 0.012);
  const shut = mesh(piece, brushed, [0, -0.05, 0]);
  const hanging = mesh(piece, metal("#2c2b2b", 0.45), [0, -0.05, 0]);
  const flap = group(shut, hanging);
  flap.position.set(0, flat, 0.38);
  const tab = group(
    mesh(
      plate(cut(block(0.78, -0.5, 1.72, 0.5), block(0.6, -0.3, 1.54, 0.38)), 0.13, 0.05),
      silver,
      [0, 0.03, 0],
    ),
    mesh(plate(cut(block(0.64, -0.36, 1.58, 0.4), oval(1, 0.42, 0.36)), 0.05, 0.015), silver, [0, 0.05, 0]),
  );
  tab.position.set(0, flat + 0.02, 0);
  const rivet = turned(
    [
      [0.001, 0],
      [0.25, 0],
      [0.25, 0.14],
      [0.001, 0.16],
    ],
    0.05,
  );
  const dark = plastic("#050404", 0.7, { side: THREE.DoubleSide });
  const wall = new THREE.CylinderGeometry(2.3, 2.3, 1.9, 90, 1, true);
  const all = group(
    skin,
    mesh(up(seam), silver),
    mesh(panel, brushed, [0, flat - 0.06, 0]),
    mesh(bead, brushed, [0, flat, 0]),
    flap,
    tab,
    mesh(up(rivet), silver, [0, flat, 0]),
    mesh(wall, dark, [0, flat - 1.05, 0]),
    mesh(new THREE.CircleGeometry(2.3, 90).rotateX(-Math.PI / 2), gloss(inside), [0, flat - 1.2, 0]),
  );
  if (wet) all.add(drops(skin, 1.3, tall - 2, wet));
  const open = (pull, push) => {
    tab.rotation.x = (pull * Math.PI) / 180;
    flap.rotation.x = (push * Math.PI) / 180;
    shut.visible = push < 12;
    hanging.visible = !shut.visible;
  };
  open(0, 0);
  return Object.assign(all, { open, skin });
}
