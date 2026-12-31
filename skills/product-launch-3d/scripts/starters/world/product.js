// The made-up app: its colours, its buyers and the two pages the film shows. Pages are drawn 393 wide.
import { FONT } from "parts";
import { box, write } from "screens";
import { bar, cover, dot, face, icon, page } from "world";

export const [SKY, RED, INK, WHITE, MIST] = ["#8fc6f5", "#ee2f1b", "#0b1a33", "#f4f7fa", "#e9f1f8"];
export const BUYERS = [
  ["Ada", "$155", "Lagos", INK],
  ["Theo", "$180", "Oslo", "#5ba7e6"],
  ["Kemi", "$210", "Leeds", RED],
];

const tidy = (g, tight = "-0.2px") => (g.letterSpacing = tight);

export const home = (photos) =>
  page((g, w, h, { worth = 1284 } = {}) => {
    box(g, 0, 0, w, h, 0, "#f3f7fb");
    bar(g);
    tidy(g, "-0.9px");
    write(g, "Your things", 22, 112, 32, { weight: 700, color: INK });
    for (const [x, name] of [
      [296, "search"],
      [345, "bell"],
    ]) {
      dot(g, x, 101, 20, "#fff");
      icon(g, name, x - 10, 91, 20, INK, 2);
    }
    dot(g, 353, 91, 5, RED);

    // What it is all worth
    box(g, 18, 138, 357, 158, 28, RED);
    tidy(g);
    write(g, "Sitting at home doing nothing", 40, 170, 15, { weight: 500, color: "#ffd9d3" });
    tidy(g, "-2.2px");
    write(g, `$${worth.toLocaleString("en")}`, 38, 226, 54, { weight: 700, color: "#fff" });
    tidy(g);
    box(g, 38, 248, 118, 30, 15, "#ffffff26");
    icon(g, "package", 49, 255, 16, "#fff", 2);
    write(g, "12 things", 72, 268, 14, { weight: 600, color: "#fff" });
    [64, 52, 58, 40, 30, 24, 15, 10, 7].forEach((v, i) =>
      box(g, 236 + i * 13.4, 272 - v * 1.35, 8.4, v * 1.35, 4, i > 5 ? "#fff" : "#ffffff59"),
    );

    let x = 18;
    for (const [name, on] of [
      ["All 12", 1],
      ["Music", 0],
      ["Sport", 0],
      ["Desk", 0],
      ["Old", 0],
    ]) {
      g.font = `600 14px ${FONT}`;
      const wide = g.measureText(name).width + 32;
      box(g, x, 314, wide, 36, 18, on ? INK : "#fff");
      write(g, name, x + 16, 337, 14, { weight: 600, color: on ? "#fff" : "#41546f" });
      x += wide + 8;
    }
    tidy(g, "-0.5px");
    write(g, "Not touched in ages", 22, 386, 20, { weight: 700, color: INK });
    tidy(g);
    write(g, "See all", 371, 385, 14, { weight: 600, color: RED, align: "right" });
    [
      ["camera", "Old camera", "6 years", "$140"],
      ["guitar", "Guitar", "3 years", "$220"],
      ["headphones", "Headphones", "14 months", "$95"],
      ["skateboard", "Skateboard", "5 years", "$60"],
    ].forEach(([name, title, since, worth], i) => {
      const [cx, cy] = [18 + (i % 2) * 182, 402 + Math.floor(i / 2) * 206];
      box(g, cx, cy, 174, 196, 22, "#fff");
      cover(g, photos[name].image, cx + 7, cy + 7, 160, 118, 16, 1.12);
      box(g, cx + 14, cy + 14, 66, 24, 12, "#ffffffee");
      icon(g, "hourglass", cx + 21, cy + 19.5, 13, INK, 2.2);
      write(g, since.replace("months", "mo").replace("years", "yrs"), cx + 38, cy + 30.5, 12, {
        weight: 650,
        color: INK,
      });
      write(g, title, cx + 14, cy + 148, 16, { weight: 650, color: INK });
      write(g, `Worth ${worth}`, cx + 14, cy + 172, 14, { weight: 500, color: "#62748c" });
      dot(g, cx + 151, cy + 166, 14, i ? MIST : RED);
      icon(g, "plus", cx + 143, cy + 158, 16, i ? INK : "#fff", 2.4);
    });
    box(g, 0, h - 88, w, 88, 0, "#fffffff2");
    ["house", "search", 0, "message-circle", "user"].forEach((name, i) => {
      const at = 44 + i * 76;
      if (!name) (dot(g, at, h - 56, 25, RED), icon(g, "tag", at - 12, h - 68, 24, "#fff", 2));
      else icon(g, name, at - 12, h - 68, 24, i ? "#8697ad" : INK, 2);
    });
    box(g, 128, h - 13, 137, 5, 2.5, INK);
  });

export const listing = (photos) =>
  // offers: how many have come in. roll: 0 to 1 as the newest one arrives. pressed: 0 to 1
  page((g, w, h, { offers = 2, roll = 1, pressed = 0 } = {}) => {
    const best = (n) => (n ? BUYERS[n - 1][1] : "$140");
    const rolling = (x, y, size, look) => {
      g.save();
      g.beginPath();
      g.rect(0, y - size, w, size * 1.3);
      g.clip();
      if (roll < 1) write(g, best(Math.max(0, offers - 1)), x, y - size * 1.3 * roll, size, look);
      write(g, best(offers), x, y + size * 1.3 * (1 - roll), size, look);
      g.restore();
    };
    box(g, 0, 0, w, h, 0, "#ffffff");
    cover(g, photos.camera.image, 0, 0, w, 372, 0, 1.18, 22);
    bar(g);
    for (const [x, name] of [
      [38, "chevron-left"],
      [305, "share"],
      [353, "heart"],
    ]) {
      dot(g, x, 92, 20, "#ffffffe6");
      icon(g, name, x - 10, 82, 20, name === "heart" ? RED : INK, 2.2, name === "heart" && RED);
    }
    for (let i = 0; i < 4; i++)
      box(g, 170 + i * 15 + (i ? 10 : 0), 334, i ? 7 : 17, 7, 3.5, i ? "#ffffff99" : "#fff");
    box(g, 0, 356, w, 60, 28, "#fff");
    tidy(g, "-0.9px");
    write(g, "Old camera", 22, 404, 30, { weight: 700, color: INK });
    rolling(371, 404, 30, { weight: 700, color: RED, align: "right" });
    tidy(g);
    icon(g, "map-pin", 22, 418, 15, "#62748c", 2);
    write(g, "Your shelf. Bought 2019, used twice", 42, 430.5, 14, { weight: 500, color: "#62748c" });
    [
      ["star", "Like new", "Condition"],
      ["hourglass", "6 years", "Not touched"],
      ["truck", "2 days", "Sells in"],
    ].forEach(([name, big, under], i) => {
      box(g, 18 + i * 121, 450, 115, 84, 18, "#f1f6fb");
      icon(g, name, 31 + i * 121, 461, 18, RED, 2.1);
      write(g, big, 31 + i * 121, 502, 16, { weight: 700, color: INK });
      write(g, under, 31 + i * 121, 520, 12, { weight: 500, color: "#62748c" });
    });
    tidy(g, "-0.4px");
    write(g, "What people pay", 22, 566, 17, { weight: 700, color: INK });
    tidy(g);
    write(g, "$90 to $230", 371, 566, 14, { weight: 600, color: "#62748c", align: "right" });
    [3, 5, 9, 14, 20, 27, 34, 38, 41, 39, 33, 28, 21, 15, 11, 7, 5, 3].forEach((v, i) =>
      box(g, 22 + i * 19.5, 620 - v, 14, v, 4, i > 5 && i < 11 ? RED : "#d5e3f0"),
    );
    tidy(g, "-0.4px");
    write(g, "Offers", 22, 654, 17, { weight: 700, color: INK });
    box(g, 80, 640, 24, 19, 9.5, offers ? RED : "#a9b8ca");
    write(g, `${offers}`, 92, 654, 12.5, { weight: 700, color: "#fff", align: "center" });
    tidy(g);
    if (!offers) write(g, "Asking around...", 22, 696, 15, { weight: 500, color: "#62748c" });
    g.save();
    g.beginPath();
    g.rect(0, 664, w, 98);
    g.clip();
    BUYERS.slice(0, offers)
      .reverse()
      .forEach(([name, price, where, color], i) => {
        const y = 668 + (i - 1 + roll) * 46;
        face(g, name, 40, y + 20, 17, color);
        write(g, name, 68, y + 17, 15, { weight: 650, color: INK });
        write(g, `${where}, ${i ? "1 min ago" : "just now"}`, 68, y + 33, 12, {
          weight: 500,
          color: "#62748c",
        });
        write(g, price, 371, y + 26, 18, { weight: 700, color: INK, align: "right" });
      });
    g.restore();
    box(g, 18, h - 82, 60, 54, 18, "#f1f6fb");
    icon(g, "message-circle", 36, h - 67, 24, INK, 2);
    box(
      g,
      88 + 3 * pressed,
      h - 82 + 2 * pressed,
      287 - 6 * pressed,
      54 - 4 * pressed,
      18,
      pressed ? "#cf2210" : RED,
    );
    tidy(g, "-0.3px");
    write(g, `Sell for ${best(roll < 0.5 ? Math.max(0, offers - 1) : offers)}`, 231, h - 48.5, 19, {
      weight: 700,
      color: "#fff",
      align: "center",
    });
    box(g, 128, h - 13, 137, 5, 2.5, INK);
  });
