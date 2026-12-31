// A made-up camera, in centimetres. It stands on the floor and looks towards you.
import {
  THREE,
  coated,
  glass,
  group,
  knurled,
  lens,
  mesh,
  metal,
  plastic,
  print,
  ring,
  rough,
  slab,
  turned,
} from "parts";

export const AXIS = [0.7, 3.55]; // the middle of the lens: x, y

const flat = (geometry) => geometry.rotateX(-Math.PI / 2);
const tube = (outer, inner, a, b, edge) =>
  turned(
    [
      [inner, a],
      [outer, a],
      [outer, b],
      [inner, b],
      [inner, a],
    ],
    edge,
  );

export function camera() {
  const silver = metal("#b9bbbd", 0.34);
  const dark = metal("#26272a", 0.38);
  const black = plastic("#0b0b0c", 0.6);
  const skin = rough(plastic("#141415", 0.62, { name: "main" }), 0.085, 1.6);
  const orange = plastic("#e8501c", 0.35, { clearcoat: 0.6 });

  const body = group(
    mesh(flat(slab(13, 3, 0.75, 1.48, 0.07)), silver, [0, 0.375, 0]),
    mesh(flat(slab(12.92, 2.92, 4.35, 1.44, 0.02)), skin, [0, 2.92, 0]),
    mesh(flat(slab(13, 3, 1.75, 1.48, 0.09)), silver, [0, 5.97, 0]),
    // Shoe for a flash
    mesh(slab(1.9, 0.09, 1.7, 0.03, 0.02), dark, [AXIS[0], 6.89, -0.1]),
    mesh(slab(0.24, 0.2, 1.7, 0.03, 0.02), dark, [AXIS[0] - 0.92, 6.98, -0.1]),
    mesh(slab(0.24, 0.2, 1.7, 0.03, 0.02), dark, [AXIS[0] + 0.92, 6.98, -0.1]),
  );
  const window = (x, w, h) =>
    group(
      mesh(slab(w + 0.26, h + 0.26, 0.1, 0.16, 0.03), dark, [x, 6.02, 1.5]),
      mesh(slab(w, h, 0.06, 0.08, 0.01), black, [x, 6.02, 1.54]),
      mesh(slab(w, h, 0.05, 0.08, 0.02), coated(), [x, 6.02, 1.58]),
    );
  body.add(window(-4.6, 1.5, 0.92), window(-1.9, 0.6, 0.42));

  const upright = (geometry, material, x, y, z) => mesh(flat(geometry), material, [x, y, z]);
  const dial = group(
    upright(knurled(0.92, 0.52, 54, 0.05), silver, 0, 0.26, 0),
    upright(
      turned(
        [
          [0.001, 0],
          [0.84, 0],
          [0.84, 0.06],
          [0.001, 0.06],
        ],
        0.02,
      ),
      dark,
      0,
      0.5,
      0,
    ),
  );
  const marks = print(1.7, 1.7, (g) =>
    ["1000", "500", "250", "125", "60", "30", "8", "B"].forEach((s, i) =>
      ring(g, s, 0.85, 0.85, 0.62, i * 45 - 6, 0.17, "#e9e6df"),
    ),
  );
  marks.rotation.x = -Math.PI / 2;
  marks.position.y = 0.565;
  dial.add(marks);
  dial.position.set(3.55, 6.85, -0.1);
  const button = group(
    upright(
      turned(
        [
          [0.001, 0],
          [0.5, 0],
          [0.5, 0.2],
          [0.001, 0.2],
        ],
        0.05,
      ),
      silver,
      0,
      0,
      0,
    ),
    upright(
      turned(
        [
          [0.001, 0],
          [0.33, 0],
          [0.33, 0.36],
          [0.001, 0.4],
        ],
        0.07,
      ),
      orange,
      0,
      0,
      0,
    ),
  );
  button.position.set(5.25, 6.85, 0.25);
  body.add(dial, button);

  // The lens, back to front. Each part is its own group, so a shot can pull them apart
  const part = (name, ...parts) => Object.assign(group(...parts), { name });
  const steel = metal("#c6c8ca", 0.22);
  const inside = plastic("#08080a", 0.75);

  const mount = part(
    "mount",
    mesh(tube(3.18, 2.1, 1.44, 1.78, 0.05), silver),
    mesh(tube(2.12, 0.001, 1.3, 1.46, 0.02), inside),
  );
  const stops = part(
    "stops",
    mesh(tube(2.86, 1.95, 1.78, 2.45, 0.05), dark),
    mesh(knurled(2.96, 0.3, 90, 0.07, 1.96), dark, [0, 0, 2.62]),
  );
  const blades = part("blades", mesh(tube(1.94, 1.62, 2.7, 3.0, 0.03), steel));
  const away = { value: 0 };
  const steelBlade = metal("#8d9095", 0.5, { metalness: 0.55 });
  const leaves = Array.from({ length: 9 }, (_, i) => {
    const leaf = mesh(slab(3.2, 1.5, 0.012, 0.02, 0.003), steelBlade);
    const arm = group(leaf);
    arm.rotation.z = (i / 9) * Math.PI * 2;
    arm.position.z = 2.84;
    leaf.rotation.y = 0.02;
    leaf.onBeforeRender = () => (away.value = leaf.position.y);
    Object.assign(leaf.userData, { shadow: false, sketch: false });
    blades.add(arm);
    return leaf;
  });
  // The blades stick out behind the barrel when open, so they are cut to the size of their ring
  steelBlade.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec2 vCut;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvCut = position.xy;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec2 vCut; uniform float away;")
      .replace("#include <clipping_planes_fragment>", "if (length(vCut + vec2(0., away)) > 1.7) discard;");
    s.uniforms.away = away;
  };
  /** How wide the hole is, in cm from its middle. 1.55 is fully open. */
  const iris = (open) => {
    for (const leaf of leaves) leaf.position.y = 0.75 + open;
  };
  iris(1.55);

  const grip = part(
    "grip",
    mesh(tube(2.78, 1.95, 2.8, 3.05, 0.04), silver),
    mesh(knurled(2.98, 1.15, 72, 0.1, 1.96), dark, [0, 0, 3.64]),
  );
  const front = part(
    "front",
    mesh(tube(2.72, 2.46, 4.24, 5.3, 0.06), dark),
    mesh(tube(2.5, 1.96, 4.24, 4.3, 0.02), dark),
    mesh(tube(2.74, 2.5, 5.3, 5.5, 0.04), silver),
  );
  // The slope with the writing on it
  front.add(
    mesh(
      turned(
        [
          [2.5, 5.34],
          [2.46, 5.3],
          [1.92, 5.02],
          [1.92, 4.3],
        ],
        0.03,
      ),
      Object.assign(inside.clone(), { side: THREE.DoubleSide }),
    ),
  );
  const writing = print(5, 5, (g) => {
    ring(g, "35 mm   1:1.8", 2.5, 2.5, 2.2, -38, 0.23, "#eceae4", 0.035);
    ring(g, "MADE-UP LENS", 2.5, 2.5, 2.2, 142, 0.23, "#eceae4", 0.035);
  });
  writing.position.z = 5.24;
  front.add(writing);

  const scale = print(8, 0.5, (g) => {
    g.font = '600 0.34px "Helvetica Neue", Arial, sans-serif';
    g.textAlign = "center";
    g.fillStyle = "#eceae4";
    ["16", "11", "8", "5.6", "4", "2.8", "1.8"].forEach((s, i) => g.fillText(s, 0.7 + i * 1.1, 0.37));
  });
  scale.geometry = new THREE.PlaneGeometry(8, 0.5, 60, 1);
  const p = scale.geometry.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const a = p.getX(i) / 2.87;
    p.setXYZ(i, 2.872 * Math.sin(a), 2.872 * Math.cos(a), 2.12 - p.getY(i));
  }
  scale.geometry.computeVertexNormals();
  scale.material.side = THREE.DoubleSide;
  stops.add(scale);

  const rim = (r, z) => mesh(tube(r + 0.12, r, z - 0.16, z + 0.16, 0.03), inside);
  const glass1 = part("glass1", mesh(lens(1.84, 0.34, 0.5, -0.14), coated(), [0, 0, 4.55]), rim(1.8, 4.5));
  const glass2 = part(
    "glass2",
    mesh(lens(1.62, 0.26, 0.26, 0.3), coated({ iridescenceThicknessRange: [520, 520] }), [0, 0, 3.7]),
    rim(1.6, 3.7),
  );
  const glass3 = part(
    "glass3",
    mesh(lens(1.5, 0.3, -0.12, 0.34), glass("#eef6ff", 0.3), [0, 0, 2.3]),
    rim(1.5, 2.3),
  );

  const barrel = group(mount, glass3, stops, blades, glass2, grip, glass1, front);
  barrel.position.set(...AXIS, 0);

  const all = group(body, barrel);
  return Object.assign(all, {
    body,
    barrel,
    dial,
    button,
    iris,
    parts: { mount, glass3, stops, blades, glass2, grip, glass1, front },
  });
}
