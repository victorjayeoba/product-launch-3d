// The photo studio: softboxes, floor, camera. Units are centimetres.
import * as THREE from "three";

const swap = (chunk, from, to = "") => {
  if (!THREE.ShaderChunk[chunk].includes(from))
    throw new Error(`three.js changed: ${chunk} no longer has "${from}"`);
  THREE.ShaderChunk[chunk] = THREE.ShaderChunk[chunk].replace(from, to);
};
// Each softbox does two jobs. As a lamp it lights and casts shadows, as a picture it shows up in reflections.
// These take away the overlap, so nothing is lit twice and nothing floats.
swap("lights_fragment_maps", "iblIrradiance += getIBLIrradiance( geometryNormal );");
swap(
  "lights_physical_pars_fragment",
  "reflectedLight.directSpecular += irradiance * BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );",
);
swap(
  "lights_physical_pars_fragment",
  "clearcoatSpecularDirect += ccIrradiance * BRDF_GGX_Clearcoat( directLight.direction, geometryViewDir, geometryClearcoatNormal, material );",
);

const halton = (i, base) => {
  let [f, r] = [1, 0];
  for (; i > 0; i = Math.floor(i / base)) r += (f /= base) * (i % base);
  return r;
};
const vec = (v) => new THREE.Vector3(...v);
const UP = new THREE.Vector3(0, 1, 0);

const screen = (fragmentShader, uniforms, more = {}) =>
  new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      uniforms,
      depthTest: false,
      depthWrite: false,
      vertexShader: "varying vec2 at; void main() { at = uv; gl_Position = vec4(position.xy, 0., 1.); }",
      fragmentShader: `varying vec2 at; uniform sampler2D map; ${fragmentShader}`,
      ...more,
    }),
  );

export function studio(canvas, [W, H], samples) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    preserveDrawingBuffer: true,
    powerPreference: "high-performance",
  });
  renderer.setSize(W, H, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.transmissionResolutionScale = 1;

  const half = { type: THREE.HalfFloatType };
  const shot = new THREE.WebGLRenderTarget(W, H, half);
  const mirror = new THREE.WebGLRenderTarget(W, H, half);
  const sum = new THREE.WebGLRenderTarget(W, H, {
    type: THREE.FloatType,
    depthBuffer: false,
  });
  const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const add = screen(
    "uniform float part; void main() { gl_FragColor = vec4(texture2D(map, at).rgb * part, 1.); }",
    { map: { value: shot.texture }, part: { value: 1 } },
    {
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneFactor,
    },
  );
  // Khronos "neutral" curve: brand colours stay true and only the brightest highlights roll off.
  const develop = screen(
    `vec3 neutral(vec3 c) {
      float x = min(c.r, min(c.g, c.b));
      c -= x < .08 ? x - 6.25 * x * x : .04;
      float peak = max(c.r, max(c.g, c.b));
      if (peak < .76) return c;
      float d = .24, next = 1. - d * d / (peak + d - .76);
      c *= next / peak;
      return mix(c, vec3(next), 1. - 1. / (.15 * (peak - next) + 1.));
    }
    uniform float exposure, corners, seed;
    void main() {
      vec3 c = neutral(texture2D(map, at).rgb * exposure);
      c *= 1. - corners * pow(min(1., dot(at - .5, at - .5) * 2.), 1.4);
      c = mix(12.92 * c, 1.055 * pow(max(c, 0.), vec3(1. / 2.4)) - .055, step(.0031308, c));
      float grain = fract(sin(dot(gl_FragCoord.xy + seed, vec2(12.9898, 78.233))) * 43758.5453) - .5;
      gl_FragColor = vec4(c + grain * .012, 1.);
    }`,
    {
      map: { value: sum.texture },
      exposure: { value: 1 },
      corners: { value: 0.25 },
      seed: { value: 0 },
    },
  );
  // The storyboard look: pencil lines where the surface turns, and light shading.
  const pencil = screen(
    `uniform vec2 px;
    float wob(vec2 p) { return sin(p.x * 31. + p.y * 17.) + sin(p.y * 43. - p.x * 23.); }
    float line(vec2 p) {
      vec4 a = texture2D(map, p + vec2(px.x, 0.)), b = texture2D(map, p - vec2(px.x, 0.));
      vec4 c = texture2D(map, p + vec2(0., px.y)), d = texture2D(map, p - vec2(0., px.y));
      return smoothstep(.12, .5, length(a - b) + length(c - d));
    }
    void main() {
      vec2 w = px * .9 * vec2(wob(at * 3.), wob(at.yx * 3.7));
      float ink = max(line(at + w) * .85, line(at - w * 1.4 + px) * .45);
      vec4 n = texture2D(map, at);
      float shade = n.a * (1. - smoothstep(.1, .9, dot(n.rgb * 2. - 1., normalize(vec3(-.5, .8, .6)))));
      float hatch = step(.62, fract((gl_FragCoord.x + gl_FragCoord.y) * .11)) * shade * .3;
      if (n.a > .5 && n.r + n.g + n.b < .1) ink = 1.; // a word
      vec3 paper = vec3(.955, .945, .92);
      gl_FragColor = vec4(mix(paper, vec3(.13, .13, .15), clamp(ink + hatch + shade * .08, 0., .92)), 1.);
    }`,
    {
      map: { value: shot.texture },
      px: { value: new THREE.Vector2(1.2 / W, 1.2 / H) },
    },
  );
  const paint = (mesh, target) => {
    renderer.setRenderTarget(target);
    renderer.render(mesh, flat);
  };

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(20, W / H, 1, 4000);
  const ghost = camera.clone();
  const floorBounce = new THREE.AmbientLight();
  scene.add(floorBounce);

  // Reflections
  const room = new THREE.Scene();
  const cube = new THREE.WebGLCubeRenderTarget(512, half);
  const eye = new THREE.CubeCamera(0.1, 4000, cube);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const softbox = () => {
    const c = Object.assign(document.createElement("canvas"), {
      width: 128,
      height: 128,
    });
    const g = c.getContext("2d");
    const image = g.createImageData(128, 128);
    for (let i = 0; i < 128 * 128; i++) {
      const [x, y] = [(i % 128) / 63.5 - 1, Math.floor(i / 128) / 63.5 - 1];
      const edge = Math.min(1, (1 - Math.max(Math.abs(x), Math.abs(y))) * 9);
      const v = 255 * edge * (1 - 0.45 * (x * x + y * y) * 0.5);
      image.data.set([v, v, v, 255], i * 4);
    }
    g.putImageData(image, 0, 0);
    return new THREE.CanvasTexture(c);
  };
  const boxMap = softbox();
  let baked = "";
  let environment;

  const lamp = () => {
    const light = new THREE.DirectionalLight();
    light.castShadow = true;
    light.shadow.mapSize.set(2048, 2048);
    light.shadow.bias = -0.00012;
    scene.add(light, light.target);
    return light;
  };
  const lamps = [];

  // The floor
  const shine = { value: 0 };
  const mirrorAt = { value: new THREE.Matrix4() };
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(3000, 64).rotateX(-Math.PI / 2),
    new THREE.MeshPhysicalMaterial({ roughness: 0.6, envMapIntensity: 0.25 }),
  );
  // The floor casts no shadow, so it needs no safety gap. With one, a bright line shows under round feet
  const tight = (chunk, gap) => {
    if (!THREE.ShaderChunk[chunk].includes(gap))
      throw new Error(`three.js changed: ${chunk} no longer has "${gap}"`);
    return THREE.ShaderChunk[chunk].replaceAll(gap, "0.");
  };
  floor.material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, {
      mirror: { value: mirror.texture },
      mirrorAt,
      shine,
    });
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nuniform mat4 mirrorAt; varying vec4 vMirror;")
      .replace(
        "#include <project_vertex>",
        "#include <project_vertex>\nvMirror = mirrorAt * modelMatrix * vec4(transformed, 1.);",
      )
      .replace(
        "#include <shadowmap_vertex>",
        tight("shadowmap_vertex", "directionalLightShadows[ i ].shadowNormalBias"),
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        "#include <common>\nuniform sampler2D mirror; uniform float shine; varying vec4 vMirror;",
      )
      .replace(
        "#include <opaque_fragment>",
        `vec4 seen = texture2DProj(mirror, vMirror);
        float slant = pow(1. - saturate(dot(normal, normalize(vViewPosition))), 3.);
        outgoingLight = mix(outgoingLight, seen.rgb, seen.a * shine * (.35 + .65 * slant));
        #include <opaque_fragment>`,
      )
      .replace(
        "#include <lights_fragment_begin>",
        tight("lights_fragment_begin", "directionalLightShadow.shadowBias"),
      );
  };
  floor.receiveShadow = true;
  scene.add(floor);

  const props = new THREE.Group();
  scene.add(props);
  const poses = [];
  const drawn = new THREE.MeshNormalMaterial();
  // In the storyboard a lit page keeps its words: light and dark become two shades the pencil can tell apart
  const pages = new Map();
  const pageDrawn = (map) => {
    if (!pages.has(map)) {
      const m = new THREE.MeshBasicMaterial({
        map,
        alphaTest: 0.5,
        side: THREE.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      });
      m.onBeforeCompile = (s) => {
        s.fragmentShader = s.fragmentShader.replace(
          "#include <opaque_fragment>",
          "gl_FragColor = vec4(.3 + .4 * sqrt(dot(diffuseColor.rgb, vec3(.21, .72, .07))), .9, .9, 1.);",
        );
      };
      pages.set(map, m);
    }
    return pages.get(map);
  };

  const wordDrawn = ({ alphaMap, depthTest }) => {
    if (!pages.has(alphaMap))
      pages.set(
        alphaMap,
        new THREE.MeshBasicMaterial({ alphaMap, alphaTest: 0.5, color: "#000", depthTest, fog: false }),
      );
    return pages.get(alphaMap);
  };
  // A bubble is only its outline, or it would hide what is in it
  const edgeDrawn = new THREE.ShaderMaterial({
    vertexShader: `varying vec3 n, eye;
      void main() { vec4 p = modelViewMatrix * vec4(position, 1.); n = normalMatrix * normal; eye = -p.xyz; gl_Position = projectionMatrix * p; }`,
    fragmentShader: `varying vec3 n, eye;
      void main() { if (dot(normalize(n), normalize(eye)) > .22) discard; gl_FragColor = vec4(normalize(n) * .5 + .5, 1.); }`,
  });

  // Puts every part back where it was built, so a frame never depends on the one before it.
  const rest = () => {
    for (const [o, position, quaternion, scale, visible] of poses) {
      o.position.copy(position);
      o.quaternion.copy(quaternion);
      o.scale.copy(scale);
      o.visible = visible;
    }
  };
  const remember = () => {
    poses.length = 0;
    props.traverse((o) => {
      poses.push([o, o.position.clone(), o.quaternion.clone(), o.scale.clone(), o.visible]);
      if (!o.isMesh) return;
      const clear = [o.material].flat().some((m) => m.transmission > 0 || m.transparent);
      o.castShadow = o.userData.shadow ?? !clear;
      o.receiveShadow = !clear;
    });
  };

  const strength = ({ at, size, power, to }, middle) =>
    (power * 0.7 * size[0] * size[1]) / vec(at).distanceToSquared(vec(to ?? middle));

  function light(boxes, dome, middle, ground) {
    const key = JSON.stringify([boxes, dome, middle, ground]);
    if (key === baked) return;
    baked = key;
    room.traverse((o) => o.isMesh && (o.geometry.dispose(), o.material.dispose()));
    room.clear();
    room.background = new THREE.Color(dome.color ?? "#ffffff").multiplyScalar(dome.power ?? dome);
    if (ground) {
      // Shiny things also reflect the table they stand on
      const lit = boxes.reduce((sum, b) => sum + strength(b, middle), Math.PI * (dome.power ?? dome));
      const table = new THREE.Mesh(
        new THREE.CircleGeometry(400, 48).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(ground).multiplyScalar((lit * 0.6) / Math.PI) }),
      );
      room.add(table);
    }
    for (const { at, size, power, color = "#ffffff", to = middle, seen = true } of boxes) {
      if (!seen) continue; // a sun: it lights and casts shadows, but is no dot in shiny things
      const box = new THREE.Mesh(
        new THREE.PlaneGeometry(...size),
        new THREE.MeshBasicMaterial({
          map: boxMap,
          color: new THREE.Color(color).multiplyScalar(power),
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          transparent: true,
          depthTest: false,
        }),
      );
      box.position.set(...at);
      box.lookAt(...to);
      room.add(box);
    }
    eye.position.set(...middle);
    eye.update(renderer, room);
    environment = pmrem.fromCubemap(cube.texture, environment);
    scene.environment = environment.texture;
  }

  const [x, y, z] = [0, 0, 0].map(() => new THREE.Vector3());
  function aimLamps(boxes, dome, middle, reach, r) {
    const power = dome.power ?? dome;
    const all = boxes.map((box, i) => {
      const { at, size, color = "#ffffff", to = middle } = box;
      z.copy(vec(at)).sub(vec(to)).normalize();
      x.crossVectors(UP, z).lengthSq() < 1e-6 ? x.set(1, 0, 0) : x.normalize();
      y.crossVectors(z, x);
      const [a, b] = [(r[0] + i * 0.37) % 1, (r[1] + i * 0.61) % 1];
      const from = vec(at)
        .sub(vec(middle))
        .addScaledVector(x, (a - 0.5) * size[0])
        .addScaledVector(y, (b - 0.5) * size[1]);
      return [from.normalize(), strength(box, middle), color];
    });
    if (power > 0) {
      const [up, turn] = [r[2], r[3] * Math.PI * 2];
      const out = Math.sqrt(1 - up * up);
      all.push([
        new THREE.Vector3(out * Math.cos(turn), Math.max(0.03, up), out * Math.sin(turn)),
        2 * Math.PI * power,
        dome.color ?? "#ffffff",
      ]);
    }
    while (lamps.length < all.length) lamps.push(lamp());
    let total = 0;
    lamps.forEach((l, i) => {
      l.visible = i < all.length && all[i][1] > 0;
      if (!l.visible) return;
      const [from, strength, color] = all[i];
      l.intensity = strength;
      l.color.set(color);
      l.target.position.set(...middle);
      l.position.set(...middle).addScaledVector(from, reach * 4);
      l.shadow.normalBias = reach / 512;
      Object.assign(l.shadow.camera, {
        left: -reach,
        right: reach,
        top: reach,
        bottom: -reach,
        near: 0,
        far: reach * 8,
      });
      l.shadow.camera.updateProjectionMatrix();
      total += strength * Math.max(0, from.y);
    });
    floorBounce.color.copy(floor.material.color);
    floorBounce.intensity = total * 0.22;
  }

  const [right, up, back] = [0, 0, 0].map(() => new THREE.Vector3());
  function aim({ from, at, mm = 85, f = 11, focus = at, roll = 0 }, lens, nudge) {
    camera.fov = (Math.atan(12 / mm) * 360) / Math.PI;
    camera.position.set(...from);
    camera.up.copy(UP);
    camera.lookAt(...at);
    camera.rotateZ((roll * Math.PI) / 180);
    camera.updateMatrixWorld();
    camera.matrixWorld.extractBasis(right, up, back);
    const depth = Math.max(1, -vec(focus).sub(camera.position).dot(back));
    const wide = mm / 10 / f / 2;
    const dx = lens[0] * wide;
    const dy = lens[1] * wide;
    camera.position.addScaledVector(right, dx).addScaledVector(up, dy);
    const perCm = H / 2 / (depth * Math.tan((camera.fov * Math.PI) / 360));
    camera.setViewOffset(W, H, nudge[0] - dx * perCm, nudge[1] + dy * perCm, W, H);
    camera.updateMatrixWorld();
  }

  // The camera under the floor. Tilting the mirror a little each time makes a rough floor blur things more the higher they are.
  function reflect(rough, r) {
    const n = new THREE.Vector3((r[0] - 0.5) * rough, 1, (r[1] - 0.5) * rough).normalize();
    const flip = (v) => v.addScaledVector(n, -2 * v.dot(n));
    const forward = back.clone().negate();
    ghost.position.copy(flip(camera.position.clone()));
    ghost.up.copy(flip(up.clone()));
    ghost.lookAt(ghost.position.clone().add(flip(forward)));
    ghost.projectionMatrix.copy(camera.projectionMatrix);
    ghost.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
    ghost.updateMatrixWorld();
    mirrorAt.value
      .set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1)
      .multiply(ghost.projectionMatrix)
      .multiply(ghost.matrixWorldInverse);
  }

  const clear = (color, alpha) => renderer.setClearColor(color, alpha);

  // One frame is many quick photos added together. Each one moves the time, the lens, the lamps and the
  // pixel grid a little. That gives motion blur, focus blur, soft shadows and smooth edges at once.
  function expose(state, seed = 0) {
    let last;
    renderer.autoClear = true;
    clear(0, 0);
    renderer.setRenderTarget(sum);
    renderer.clear();
    for (let k = 0; k < samples; k++) {
      const r = [2, 3, 5, 7, 11, 13, 17, 19].map((base) => halton(k + 1, base)); // the same in every frame, or the light flickers
      rest();
      const s = (last = state((k + 0.5) / samples));
      const { lights = [], dome = 0.15, middle = [0, 3, 0], reach = 16 } = s;
      const ground = { color: "#8c8c8c", rough: 0.6, shine: 0, ...s.ground };
      const sky = new THREE.Color(s.sky ?? ground.color);
      floor.visible = s.ground !== null;
      floor.material.color.set(ground.color);
      floor.material.roughness = ground.rough;
      shine.value = ground.shine;
      scene.fog = floor.visible ? new THREE.Fog(sky, ground.near ?? 60, ground.far ?? 260) : null;
      if (k === 0) light(lights, dome, middle, floor.visible && ground.color);
      aimLamps(lights, dome, middle, reach, r);
      const disc = Math.sqrt(r[4]);
      const angle = r[5] * Math.PI * 2;
      aim(s.camera, [disc * Math.cos(angle), disc * Math.sin(angle)], [r[6] - 0.5, r[7] - 0.5]);
      scene.updateMatrixWorld();
      if (floor.visible && ground.shine > 0) {
        reflect(ground.rough * 0.25, r);
        floor.visible = false;
        clear(0, 0);
        renderer.setRenderTarget(mirror);
        renderer.render(scene, ghost);
        floor.visible = true;
      }
      renderer.autoClear = true;
      clear(sky, 1);
      renderer.setRenderTarget(shot);
      renderer.render(scene, camera);
      renderer.autoClear = false;
      add.material.uniforms.part.value = 1 / samples;
      paint(add, sum);
      renderer.autoClear = true;
    }
    const u = develop.material.uniforms;
    u.exposure.value = last.exposure ?? 1;
    u.corners.value = last.corners ?? 0.25;
    u.seed.value = seed % 97;
    paint(develop, null);
    aim(last.camera, [0, 0], [0, 0]);
    return last;
  }

  function sketch(state) {
    rest();
    const s = state(0.5);
    aim(s.camera, [0, 0], [0, 0]);
    scene.updateMatrixWorld();
    floor.visible = false;
    scene.fog = null;
    const real = [];
    props.traverse((o) => {
      if (o.userData.sketch === false) o.visible = false;
      if (!o.isMesh) return;
      real.push([o, o.material]);
      const page = o.material.emissiveMap ?? (o.userData.page && o.material.map);
      if (Array.isArray(o.material)) o.material = o.material.map((m) => (m.map ? pageDrawn(m.map) : drawn));
      else if (page) o.material = pageDrawn(page);
      else if (o.userData.page && o.material.alphaMap) o.material = wordDrawn(o.material);
      else o.material = o.userData.sketch === "edge" ? edgeDrawn : drawn;
    });
    clear(0, 0);
    renderer.setRenderTarget(shot);
    renderer.render(scene, camera);
    for (const [o, material] of real) o.material = material;
    paint(pencil, null);
    return s;
  }

  return {
    props,
    renderer,
    remember,
    rest,
    expose,
    sketch,
    // Where a point lands in the picture, from 0 to 1, and how far away it is.
    // point: [x, y, z], or a part, or {on: part, at: [x, y, z]} for a spot on a part that moves.
    spot(point) {
      const on = point.isObject3D ? point : point.on;
      const p = vec(Array.isArray(point) ? point : (point.at ?? [0, 0, 0]));
      if (on) on.localToWorld(p);
      const far = p.distanceTo(camera.position);
      p.project(camera);
      return p.z > 1 ? null : [(p.x + 1) / 2, (1 - p.y) / 2, far];
    },
    size() {
      const box = new THREE.Box3().setFromObject(props);
      return {
        box,
        middle: box.getCenter(new THREE.Vector3()),
        long: box.getSize(new THREE.Vector3()).length(),
      };
    },
  };
}

// Movement

const clamp = (u) => Math.min(1, Math.max(0, u));
/** 0 to 1 between second a and second b. Slow at both ends. */
export const ease = (t, a, b) => {
  const u = clamp((t - a) / (b - a));
  return u * u * u * (u * (u * 6 - 15) + 10);
};
/** 0 to 1, arriving fast and settling. For things that land. */
export const land = (t, a, b) => 1 - (1 - clamp((t - a) / (b - a))) ** 4;
/** Speed ramp over a whole shot: tears in, hangs, tears away. hang: 0 is even speed, 1 stops in the middle. */
export const ramp = (p, hang = 0.85) => p + (hang * Math.sin(2 * Math.PI * p)) / (2 * Math.PI);
export const mix = (a, b, u) => (Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * u) : a + (b - a) * u);

/** A smooth path through [second, {name: number or [x, y, z]}] stops. It never pauses at a stop, and keeps moving at both ends. */
export function path(t, stops) {
  const out = {};
  for (const name of Object.keys(stops[0][1])) {
    const wide = [stops[0][1][name]].flat().length;
    const v = Array.from({ length: wide }, (_, c) => {
      const p = stops.map(([s, o]) => [s, [o[name]].flat()[c]]);
      const slope = (i) => {
        const [a, b] = [p[Math.max(0, i - 1)], p[Math.min(p.length - 1, i + 1)]];
        return a === b ? 0 : (b[1] - a[1]) / (b[0] - a[0]);
      };
      let i = p.findIndex(([s]) => s > t) - 1;
      if (i === -2) i = p.length - 2;
      i = Math.max(0, i);
      if (p.length === 1) return p[0][1];
      const long = p[i + 1][0] - p[i][0];
      const u = (t - p[i][0]) / long;
      if (u < 0) return p[0][1] + slope(0) * (t - p[0][0]);
      if (u > 1) return p[i + 1][1] + slope(i + 1) * (t - p[i + 1][0]);
      const [m0, m1] = [slope(i) * long, slope(i + 1) * long];
      const [u2, u3] = [u * u, u ** 3];
      return (
        (2 * u3 - 3 * u2 + 1) * p[i][1] +
        (u3 - 2 * u2 + u) * m0 +
        (3 * u2 - 2 * u3) * p[i + 1][1] +
        (u3 - u2) * m1
      );
    });
    out[name] = Array.isArray(stops[0][1][name]) ? v : v[0];
  }
  return out;
}

/** A camera on a circle round a point. yaw 0 is straight in front, 90 its right side. Degrees. */
export function orbit({ at = [0, 3, 0], dist = 50, yaw = 0, pitch = 10, ...more }) {
  const [a, b] = [(yaw * Math.PI) / 180, (pitch * Math.PI) / 180];
  return {
    at,
    from: [
      at[0] + dist * Math.sin(a) * Math.cos(b),
      at[1] + dist * Math.sin(b),
      at[2] + dist * Math.cos(a) * Math.cos(b),
    ],
    ...more,
  };
}
export { THREE };

/** Where a lamp must stand for a camera at this yaw to see it in one face of a shiny thing. side: 0 its front, 90 its right edge, -90 its left */
export const seenIn = (yaw, side, height, far = 60) => {
  const a = ((2 * side - yaw) * Math.PI) / 180;
  return [Math.sin(a) * far, height, Math.cos(a) * far];
};

/** A number from 0 to 1 that looks random and is always the same for the same i. */
export const chance = (i) => {
  const v = Math.sin(i * 127.1) * 43758.5453;
  return v - Math.floor(v);
};
