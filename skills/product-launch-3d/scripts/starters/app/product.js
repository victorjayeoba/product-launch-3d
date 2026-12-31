// The app: its pages, the question as a thing you could hold, and the neighbours' answers. Made up, so swap it for the real one.
import { group, mesh, phone, plastic, print, slab } from "parts";
import { box, card, sheet, write } from "screens";

export const CARD = [6.3, 2.7];
export const YELLOW = "#ffc81f";
const [PAPER, INK, GREY] = ["#f1f1ed", "#14161a", "#7c8188"];
export const ANSWERS = [
  [14, "Ladder? Come and get it."],
  [9, "I have two."],
  [22, "Yes. Ring twice."],
  [31, "Mine is 3 metres."],
  [5, "Yes, by the back gate."],
  [17, "Sure. After six."],
  [40, "No ladder. Tall son."],
  [28, "Keep it till Sunday."],
];

// Every neighbour is a house number
const house = (g, number, x, y, size) => {
  box(g, x, y, size * 1.35, size, size * 0.16, INK);
  write(g, number, x + size * 0.675, y + size * 0.74, size * 0.66, {
    weight: 700,
    color: "#fff",
    align: "center",
  });
};

/** One answer, for the crowd */
export const answers = ANSWERS.map(([number, text]) => (g, w, h) => {
  box(g, 0, 0, w, h, 0, PAPER);
  house(g, number, 0.4, 0.4, 0.8);
  write(g, text, 0.4, 2.06, 0.5, { weight: 500 });
});

/** The question as a card. paint(how many said yes) */
export const question = (text) =>
  card(...CARD, (g, w, h, yes) => {
    box(g, 0, 0, w, h, 0, PAPER);
    house(g, 12, 0.4, 0.4, 0.62);
    write(g, text, 0.4, 1.68, 0.54, { weight: 700 });
    if (!yes) return write(g, "Mill Lane", 0.4, 2.26, 0.32, { color: GREY });
    box(g, 0.4, 1.96, 0.32, 0.32, 0.16, YELLOW);
    write(g, `${yes} yes`, 0.86, 2.24, 0.36, { weight: 700 });
  });

/** The phone and its two pages */
export function app(text, total) {
  const p = phone({ color: "#8f9298" });
  const { w, h } = p.screen;
  const asking = sheet(w, h, (g, _, __, { count = 0, cursor = true } = {}) => {
    box(g, 0, 0, w, h, 0, PAPER);
    write(g, "Cancel", 0.45, 2, 0.36, { color: GREY });
    const said = text.slice(0, count);
    const wide = write(g, said, 0.45, 3.75, 0.56, { weight: 700 });
    if (cursor) box(g, 0.45 + wide + (count ? 0.05 : 0), 3.2, 0.06, 0.72, 0.03, INK);
    write(g, "To everyone on Mill Lane", 0.45, 4.6, 0.32, { color: GREY });
    const keys = h - 5.1;
    box(g, 0, keys, w, 6, 0, "#d3d5d8");
    ["qwertyuiop", "asdfghjkl", "zxcvbnm"].forEach((row, r) => {
      const left = (w - row.length * 0.65) / 2;
      [...row].forEach((letter, i) => {
        box(g, left + i * 0.65 + 0.045, keys + 0.22 + r * 0.98, 0.56, 0.8, 0.1, "#fff");
        write(g, letter, left + i * 0.65 + 0.325, keys + 0.75 + r * 0.98, 0.4, { align: "center" });
      });
    });
    box(g, 1.7, keys + 3.16, w - 3.4, 0.8, 0.1, "#fff");
  });
  const home = sheet(w, h, (g) => {
    box(g, 0, 0, w, h, 0, PAPER);
    house(g, 12, 0.45, 1.6, 0.62);
    write(g, text, 0.45, 3.05, 0.52, { weight: 700 });
    box(g, 0.45, 3.42, 0.36, 0.36, 0.18, YELLOW);
    write(g, `${total} yes`, 0.95, 3.72, 0.38, { weight: 700 });
    ANSWERS.slice(0, 5).forEach(([number, said], i) => {
      const y = 4.45 + i * 1.95;
      box(g, 0, y, w, 0.025, 0, "#d9dad6");
      house(g, number, 0.45, y + 0.42, 0.7);
      write(g, said, 1.7, y + 0.93, 0.4, { weight: 500 });
      write(g, `${i + 1} min`, 1.7, y + 1.42, 0.29, { color: GREY });
    });
  });
  const button = group(
    mesh(slab(1.62, 0.76, 0.3, 0.38, 0.07), plastic(YELLOW, 0.25)),
    print(1.62, 0.76, (g) => write(g, "Ask", 0.81, 0.51, 0.38, { weight: 700, align: "center" })),
  );
  button.children[1].position.z = 0.153;
  button.position.set(...p.at(w - 1.15, 1.88, 0.13));
  const all = group(p, button);
  all.position.y = 7.6;
  return Object.assign(all, { show: p.show, asking, home, button });
}
