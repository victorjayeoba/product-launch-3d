// One room in one colour, real things floating in it, and a phone among them. Everything here can move and is lit by the room.
import { FONT, THREE, glass, gloss, group, mesh, paper, plastic, print, slab } from "parts";
import { box, write } from "screens";
import { chance, mix } from "studio";
import { sentence, word } from "moves";
import { ICONS } from "./icons.js";

const INK = "#0b1a33";
const SOFT = "#41546f";
const TAU = Math.PI * 2;

/**
 * A bare wall with the shadow of a tall window falling on it. The shadow is painted: a real one is made of random
 * light samples, so its soft edges would flicker.
 * paint(x, y, radius) spreads the second colour in a circle, slide(cm) moves the shadow. shade is the shadow's tint.
 */
export function room(color, second = color, shade = [0.6, 0.68, 0.78]) {
  const wall = mesh(new THREE.PlaneGeometry(420, 260), plastic(color, 0.92), [0, 0, -24]);
  const spot = new THREE.Vector3();
  const drift = { value: 0 };
  wall.material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, {
      spot: { value: spot },
      paint: { value: new THREE.Color(second) },
      drift,
      shade: { value: shade },
    });
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec2 vOn;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvOn = position.xy;");
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        "#include <common>\nvarying vec2 vOn; uniform vec3 spot, paint, shade; uniform float drift;",
      )
      .replace(
        "#include <color_fragment>",
        `if (distance(vOn, spot.xy) < spot.z) diffuseColor.rgb = paint;
        float across = vOn.x * 0.913 + vOn.y * 0.408 - drift;
        float bar = floor(across / 17.0 + 0.5);
        float inside = (mod(bar, 2.0) < 0.5 ? 3.6 : 1.7) - abs(across - bar * 17.0);
        float soft = 2.6 + 0.02 * (vOn.y + 30.0);
        diffuseColor.rgb *= mix(vec3(1.0), shade, (0.62 + 0.38 * cos(bar * 1.9)) * smoothstep(-soft, soft, inside));`,
      );
  };
  return Object.assign(wall, {
    paint: (x, y, radius) => spot.set(x, y, radius),
    slide: (far) => (drift.value = far),
  });
}

/** Where a line from the lens through a point meets the wall, so paint can go on behind the thing it came from. */
export function onWall(camera, point) {
  const eye = new THREE.Vector3(...camera.from);
  const way = point.clone().sub(eye);
  return way.multiplyScalar((-24 - eye.z) / way.z).add(eye);
}

/** For things that float: no shadow, or they leave smudges on a wall far behind them. */
export const airy = (thing) => (thing.traverse((o) => (o.userData.shadow = false)), thing);

const drop = new THREE.SphereGeometry(1, 12, 8);
const wet = plastic("#ffffff", 0.05, { clearcoat: 1 });

/**
 * A thing that can sit in a soap bubble, lose it and get another one.
 * pose({ at, turn, size, skin, pop }): size is the thing's radius, skin the bubble's, and pop runs from 0 to 1 as it bursts.
 */
export function actor(thing) {
  const bounds = new THREE.Box3().setFromObject(thing).getBoundingSphere(new THREE.Sphere());
  thing.position.sub(bounds.center);
  const body = group(group(thing));
  body.children[0].scale.setScalar(1 / bounds.radius);
  thing.traverse((o) => {
    if (o.material?.map) Object.assign(o.material, { transparent: false, alphaTest: 0.5 }); // see-through print can't be seen through glass
  });
  const skin = mesh(
    new THREE.SphereGeometry(1, 96, 64),
    glass("#ffffff", 0.5, {
      ior: 1.15,
      clearcoat: 0.55,
      iridescence: 0.6,
      iridescenceIOR: 1.35,
      iridescenceThicknessRange: [260, 260],
      envMapIntensity: 1.6,
    }),
  );
  skin.userData.sketch = "edge";
  const drops = Array.from({ length: 18 }, (_, i) => {
    const [y, a] = [1 - (2 * i + 1) / 18, i * 2.4];
    const out = Math.sqrt(1 - y * y);
    return Object.assign(mesh(drop, wet), {
      way: new THREE.Vector3(out * Math.cos(a), y, out * Math.sin(a)),
      big: 0.02 + 0.03 * chance(i),
    });
  });
  const all = airy(group(body, skin, ...drops));
  all.pose = ({ at, turn, size, skin: r = 0, pop = 0 }) => {
    all.position.set(...at);
    body.rotation.set(...turn);
    body.scale.setScalar(Math.max(1e-4, size));
    body.visible = size > 0.01;
    skin.visible = r > 0.01 && pop <= 0;
    skin.scale.setScalar(Math.max(1e-4, r));
    for (const d of drops) {
      d.visible = pop > 0 && pop < 1;
      d.position.copy(d.way).multiplyScalar(r * (1 + 0.55 * (1 - (1 - pop) ** 3)));
      d.position.y -= r * 0.35 * pop * pop;
      d.scale.setScalar(Math.max(1e-4, r * d.big * (1 - pop)));
    }
  };
  return all;
}

/** Colour that spreads over the phone's screen from a spot on the page: flood(phone, color)(x, y, radius), in cm. */
export function flood(handset, color) {
  const { w, h } = handset.screen;
  const spot = new THREE.Vector3();
  const m = mesh(
    handset.children.find((o) => o.show).geometry,
    new THREE.ShaderMaterial({
      uniforms: { spot: { value: spot }, paint: { value: new THREE.Color(color) } },
      vertexShader:
        "varying vec2 p; void main() { p = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
      fragmentShader:
        "varying vec2 p; uniform vec3 spot, paint; void main() { if (distance(p, spot.xy) > spot.z) discard; gl_FragColor = vec4(paint, 1.); }",
    }),
    [0, 0, handset.at(0, 0)[2] + 0.004],
  );
  handset.add(airy(m));
  return (x, y, radius) => ((m.visible = radius > 0), spot.set(x - w / 2, h / 2 - y, radius));
}

/** Places on an oval, the same distance apart: loop(count, wide, high)(i, turned) gives { at, turn }. turned is in whole rounds. */
export function loop(count, wide, high) {
  const steps = Array.from({ length: 721 }, (_, i) => (i / 720) * TAU);
  let far = 0;
  const along = steps.map((a, i) => (far += i && Math.hypot(wide * Math.sin(a), high * Math.cos(a))));
  return (i, turned = 0) => {
    const share = i / count + turned;
    const want = (share - Math.floor(share)) * far;
    const next = Math.max(
      1,
      along.findIndex((v) => v >= want),
    );
    const a = mix(steps[next - 1], steps[next], (want - along[next - 1]) / (along[next] - along[next - 1]));
    const out = 1 + [0.05, -0.05, 0.09, -0.02, 0][i % 5]; // a perfect oval looks like a diagram
    return {
      at: [
        wide * out * Math.cos(a),
        high * out * Math.sin(a),
        -3 * Math.sin(a) + [1.5, -1.2, 2.4, -2.4, 0.2][i % 5],
      ],
      turn: [0.05 * Math.sin(i * 3), -0.3 * Math.cos(a), 0.09 * Math.sin(i * 1.7)],
    };
  };
}

/** Slow drifting, to add to a place and to a turn. i makes each thing drift its own way. */
export const float = (i, t, much = 0.35) => [
  much * Math.sin(t * 0.9 + i * 2.1),
  much * Math.cos(t * 0.75 + i * 1.3),
  much * Math.sin(t * 0.6 + i),
];
export const spin = (i, t) => [
  0.05 * Math.sin(t + i),
  0.22 * Math.sin(t * 0.7 + i * 1.7),
  0.05 * Math.cos(t * 0.8 + i),
];

/** Makes a word from "moves" solid, so it can be seen through the glass that passes in front of it. */
export const solid = (m) => {
  Object.assign(m.material, { transparent: false, alphaTest: 0.5, depthWrite: true });
  return airy(m);
};
/** Draws a word over everything else, whatever flies past it. */
export const onTop = (m) => {
  Object.assign(m.material, { transparent: true, alphaTest: 0, depthTest: false });
  m.renderOrder = 9;
  return m;
};
/** A line of solid words: [{ m, x, left }]. x is where each stands in a centred line, left in one that starts at 0. */
export const line = (parts, size, look) => {
  const s = sentence(parts, size, look);
  return s.words.map((m, i) => ({
    m: solid(m),
    x: s.home[i],
    left: s.home[i] - s.home[0] + s.words[0].wide / 2,
  }));
};
/** One word as separate solid letters. Each letter's x is its place in the word, which starts at 0. */
export const letters = (text, size, { weight = 700, tight = -0.035, ...look } = {}) => {
  const g = paper(8, 8).getContext("2d");
  g.font = `${weight} 100px ${FONT}`;
  g.letterSpacing = `${tight * 100}px`;
  return [...text].map((c, i) => {
    const m = solid(word(c, size, { weight, tight, ...look }));
    return Object.assign(m, { x: (g.measureText(text.slice(0, i)).width * size) / 100 + m.wide / 2 });
  });
};

/** A line icon on a page. name is one from icons.js, or the path of any icon drawn on a 24 by 24 square. */
export function icon(g, name, x, y, size, color, wide = 2, fill) {
  const drawn = ICONS[name] ?? name;
  if (!/^M/i.test(drawn))
    throw new Error(`No icon called "${name}". There is: ${Object.keys(ICONS).join(", ")}`);
  g.save();
  g.translate(x, y);
  g.scale(size / 24, size / 24);
  Object.assign(g, { strokeStyle: color, lineWidth: wide, lineCap: "round", lineJoin: "round" });
  const p = new Path2D(drawn);
  if (fill) ((g.fillStyle = fill), g.fill(p));
  g.stroke(p);
  g.restore();
}

/** A filled circle on a page. */
export const dot = (g, x, y, r, color) => {
  g.fillStyle = color;
  g.beginPath();
  g.arc(x, y, r, 0, 7);
  g.fill();
};
/** Someone's first letter in a circle. */
export const face = (g, name, x, y, r, color, ink = "#fff") => {
  dot(g, x, y, r, color);
  write(g, name[0], x, y + r * 0.36, r, { weight: 700, color: ink, align: "center" });
};
/** A picture that fills a round-cornered box on a page, cut at the edges. */
export const cover = (g, image, x, y, w, h, corner, zoom = 1, down = 0) => {
  const k = Math.max(w / image.width, h / image.height) * zoom;
  g.save();
  g.beginPath();
  g.roundRect(x, y, w, h, corner);
  g.clip();
  g.drawImage(
    image,
    x + (w - image.width * k) / 2,
    y + (h - image.height * k) / 2 + down,
    image.width * k,
    image.height * k,
  );
  g.restore();
};
/** For sheet(): lets a page be drawn 393 wide, the size a phone really uses, so sizes can be copied from the app. */
export const page = (draw) => (g, w, h, state) => {
  g.scale(w / 393, w / 393);
  draw(g, 393, (h * 393) / w, state);
};
/** The time, signal and battery at the top of a page. */
export function bar(g, color = INK) {
  g.letterSpacing = "-0.3px";
  write(g, "9:41", 40, 49, 17, { weight: 650, color });
  for (let i = 0; i < 4; i++) box(g, 300 + i * 5, 46 - i * 2.6, 3.4, 4 + i * 2.6, 1, color);
  box(g, 327, 36.5, 25, 12.5, 4, color);
  box(g, 353.4, 40.5, 1.8, 4.6, 1, color);
}

/** A label of frosted glass: a letter (name) or an icon (symbol), one line small and one big. */
export function chip(small, big, { name, symbol, color = INK, w = 6.1, h = 1.75 } = {}) {
  const pane = mesh(
    slab(w, h, 0.2, 0.5, 0.06),
    glass("#ffffff", 0.6, {
      roughness: 0.5,
      ior: 1.25,
      transmission: 0.3,
      clearcoat: 1,
      clearcoatRoughness: 0.1,
    }),
  );
  const words = print(
    w,
    h,
    (g) => {
      g.letterSpacing = "-0.01px";
      if (name) face(g, name, 0.92, h / 2, 0.52, color);
      else
        (box(g, 0.4, h / 2 - 0.52, 1.04, 1.04, 0.28, color),
          icon(g, symbol, 0.64, h / 2 - 0.28, 0.56, "#fff", 2.2));
      write(g, small, 1.75, 0.72, 0.4, { weight: 500, color: SOFT });
      write(g, big, 1.75, 1.32, 0.6, { weight: 700, color: INK });
    },
    { roughness: 0.6 },
  );
  words.position.z = 0.13;
  pane.userData.shadow = true; // glass has none otherwise, and a label that lands on a phone needs one
  return group(pane, words);
}

/** A round seal with a wavy edge, like a sticker on a sold thing. */
export function seal(text, color, radius = 2) {
  const shape = new THREE.Shape(
    Array.from({ length: 360 }, (_, i) => {
      const a = (i * Math.PI) / 180;
      const r = radius * (1 + 0.055 * Math.cos(16 * a));
      return new THREE.Vector2(r * Math.cos(a), r * Math.sin(a));
    }),
  );
  const body = mesh(
    new THREE.ExtrudeGeometry(shape, {
      depth: 0.16,
      bevelThickness: 0.05,
      bevelSize: 0.05,
      bevelSegments: 4,
    }),
    gloss(color, { roughness: 0.35 }),
  );
  const words = print(radius * 2, radius * 2, (g, w) => {
    const size = radius * Math.min(0.62, 2.6 / text.length);
    g.letterSpacing = `${-0.03 * size}px`;
    write(g, text, w / 2, w / 2 + size * 0.36, size, { weight: 800, color: "#fff", align: "center" });
    g.strokeStyle = "#fff";
    g.lineWidth = 0.05;
    g.beginPath();
    g.arc(w / 2, w / 2, radius * 0.83, 0, 7);
    g.stroke();
  });
  words.position.z = 0.23;
  return group(body, words);
}

/** A picture, or anything with an image, as a thick print with round corners. Its back is plain white. */
export const photo = (map, w, h = w * 0.75, corner = 0.4) => {
  const front = print(w, h, (g) => cover(g, map.image, 0, 0, w, h, corner), {
    roughness: 0.35,
    clearcoat: 0.6,
    clearcoatRoughness: 0.12,
  });
  front.position.z = 0.09;
  return group(mesh(slab(w, h, 0.16, corner, 0.04), plastic("#ffffff", 0.4)), front);
};
/** A sheet's page as it is now, for photo(). Without the copy it changes whenever the sheet is painted again. */
export const still = ({ image }) => {
  const c = paper(image.width, image.height);
  c.getContext("2d").drawImage(image, 0, 0);
  return { image: c };
};
