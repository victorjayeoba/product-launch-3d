import { orbit } from "studio";
import { THINGS, dress } from "./product.js";

export default function (set) {
  const built = Object.entries(THINGS).map(([name, [make]]) => [name, dress(make())]);
  set.props.add(...built.map(([, thing]) => thing));
  const shot = (name) => () => {
    for (const [other, thing] of built) thing.visible = other === name;
    const [, paper, view] = THINGS[name];
    return {
      camera: orbit({ mm: 85, f: 14, ...view }),
      lights: [
        { at: [-34, 52, 34], size: [34, 34], power: 7 },
        { at: [46, 22, 18], size: [14, 44], power: 5 },
        { at: [4, 30, -46], size: [44, 16], power: 5 },
      ],
      dome: name === "trophy" ? 1.3 : 0.5,
      exposure: 1.06,
      middle: [0, 5, 0],
      reach: 26,
      corners: 0.1,
      ground: { color: paper, rough: 0.9, near: 400, far: 1600 },
      sky: paper,
    };
  };
  return Object.fromEntries(built.map(([name]) => [name, shot(name)]));
}
