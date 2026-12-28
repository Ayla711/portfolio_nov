// Builds src/data/name-loop.json: the shapes of the looping name in the introduction
// (src/components/layout/AboutPanel.astro). Run `node scripts/build-name-loop.mjs` after
// changing anything here, then `npx prettier --write src/data/name-loop.json`.
//
// The loop holds on two shapes and morphs between them letter by letter:
//   word  the "Ayla." wordmark, traced from Figtree (weight 450, -0.045em tracking)
//   cat   the hand-written signature, measured from ayla-signature.png so each pen
//         stroke keeps its own thick and thin
// Every stroke is a filled outline with the same number of points in both shapes, which
// is what lets the browser interpolate one into the other.
// Grid: 100 units = 1em, baseline at y = 85.
import fs from "node:fs";
import sharp from "sharp";

const SIGNATURE = new URL(
  "../src/assets/projects/profile/ayla-signature.png",
  import.meta.url,
);
const OUTPUT = new URL("../src/data/name-loop.json", import.meta.url);

const N = 22; // samples along each stroke; an outline has 2N points
const K = 1.3,
  OX = 2,
  OY = 1; // signature px -> name grid
const toGrid = ([x, y]) => [OX + K * x, OY + K * y];
const r1 = (n) => Math.round(n * 10) / 10;

// ---------- geometry helpers ----------
const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
function dense(start, segs) {
  const pts = [start];
  let cur = start;
  for (const s of segs) {
    if (s.length === 1)
      for (let i = 1; i <= 40; i++) pts.push(lerp(cur, s[0], i / 40));
    else {
      const [c1, c2, e] = s;
      for (let i = 1; i <= 60; i++) {
        const t = i / 60,
          u = 1 - t;
        pts.push([
          u * u * u * cur[0] +
            3 * u * u * t * c1[0] +
            3 * u * t * t * c2[0] +
            t * t * t * e[0],
          u * u * u * cur[1] +
            3 * u * u * t * c1[1] +
            3 * u * t * t * c2[1] +
            t * t * t * e[1],
        ]);
      }
    }
    cur = s[s.length - 1];
  }
  return pts;
}
function resample(pts, n) {
  const L = [0];
  for (let i = 1; i < pts.length; i++)
    L.push(
      L[i - 1] +
        Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]),
    );
  const total = L[L.length - 1] || 1e-6,
    out = [];
  let j = 1;
  for (let i = 0; i < n; i++) {
    const d = (total * i) / (n - 1);
    while (j < L.length - 1 && L[j] < d) j++;
    const t = L[j] === L[j - 1] ? 0 : (d - L[j - 1]) / (L[j] - L[j - 1]);
    out.push(lerp(pts[j - 1], pts[j], t));
  }
  return out;
}
function normals(pts, fallback = [1, 0]) {
  return pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)],
      b = pts[Math.min(pts.length - 1, i + 1)];
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      l = Math.hypot(dx, dy);
    return l < 1e-6 ? fallback : [-dy / l, dx / l];
  });
}
const outline = (left, right) =>
  "M" +
  [...left, ...right.reverse()]
    .map((p) => `${r1(p[0])} ${r1(p[1])}`)
    .join("L") +
  "Z";

// ---------- wordmark strokes ----------
// offset "h": edges are the centre line moved left/right horizontally (flat, horizontal terminals)
// offset "n": edges are perpendicular to the centre line
function wordStroke({ start, segs, half, offset = "n" }) {
  const c = resample(dense(start, segs), N),
    nn = normals(c);
  const left = c.map((p, i) =>
    offset === "h"
      ? [p[0] - half, p[1]]
      : [p[0] + nn[i][0] * half, p[1] + nn[i][1] * half],
  );
  const right = c.map((p, i) =>
    offset === "h"
      ? [p[0] + half, p[1]]
      : [p[0] - nn[i][0] * half, p[1] - nn[i][1] * half],
  );
  return outline(left, right);
}

// ---------- signature strokes, measured from the image ----------
const { data, info } = await sharp(fs.readFileSync(SIGNATURE))
  .ensureAlpha()
  .raw()
  .toBuffer({ resolveWithObject: true });
const alpha = (x, y) => {
  // bilinear, pixel centres at +0.5
  x -= 0.5;
  y -= 0.5;
  const x0 = Math.floor(x),
    y0 = Math.floor(y),
    fx = x - x0,
    fy = y - y0;
  const a = (i, j) =>
    i < 0 || j < 0 || i >= info.width || j >= info.height
      ? 0
      : data[(j * info.width + i) * 4 + 3];
  return (
    (a(x0, y0) * (1 - fx) + a(x0 + 1, y0) * fx) * (1 - fy) +
    (a(x0, y0 + 1) * (1 - fx) + a(x0 + 1, y0 + 1) * fx) * fy
  );
};
const INK = 110; // alpha threshold for "inside the stroke"
function catStroke({ start, segs, maxHalf = 2.1, taper = true }) {
  const c = resample(dense(start, segs), N),
    nn = normals(c);
  let ext = c.map((p, i) => {
    // ink run along the normal that is nearest to the traced centre line
    let best = null;
    const step = 0.08,
      reach = maxHalf + 1.2;
    let runStart = null;
    for (let s = -reach; s <= reach + 1e-9; s += step) {
      const inside = alpha(p[0] + nn[i][0] * s, p[1] + nn[i][1] * s) >= INK;
      if (inside && runStart === null) runStart = s;
      if ((!inside || s + step > reach) && runStart !== null) {
        const run = [runStart, inside ? s : s - step];
        const dist =
          run[0] <= 0 && run[1] >= 0
            ? 0
            : Math.min(Math.abs(run[0]), Math.abs(run[1]));
        if (!best || dist < best.dist) best = { run, dist };
        runStart = null;
      }
    }
    if (!best || best.dist > 1.6) return null;
    let [a, b] = best.run;
    const mid = Math.max(-0.9, Math.min(0.9, (a + b) / 2));
    a = Math.max(a, mid - maxHalf);
    b = Math.min(b, mid + maxHalf);
    return [a, b];
  });
  // fill gaps from neighbours, then smooth
  for (let i = 0; i < N; i++)
    if (!ext[i]) {
      const prev = ext.slice(0, i).reverse().find(Boolean),
        next = ext.slice(i + 1).find(Boolean);
      const src = prev || next || [-0.5, 0.5];
      ext[i] = [src[0] * 0.6, src[1] * 0.6];
    }
  ext = ext.map((e, i) => {
    const a = ext[Math.max(0, i - 1)],
      b = ext[Math.min(N - 1, i + 1)];
    return [(a[0] + 2 * e[0] + b[0]) / 4, (a[1] + 2 * e[1] + b[1]) / 4];
  });
  if (taper) {
    ext[0] = ext[0].map((v) => v * 0.55);
    ext[N - 1] = ext[N - 1].map((v) => v * 0.55);
  }
  const left = c.map((p, i) =>
    toGrid([p[0] + nn[i][0] * ext[i][1], p[1] + nn[i][1] * ext[i][1]]),
  );
  const right = c.map((p, i) =>
    toGrid([p[0] + nn[i][0] * ext[i][0], p[1] + nn[i][1] * ext[i][0]]),
  );
  return {
    d: outline(left, right),
    centre: "M" + c.map((p) => toGrid(p).map(r1).join(" ")).join("L"),
  };
}
// a blob (eye, nose): march outwards from its centre in 2N directions
function catBlob(centre, maxR = 5) {
  const pts = [];
  for (let i = 0; i < 2 * N; i++) {
    const a = (i / (2 * N)) * Math.PI * 2 - Math.PI / 2;
    let rr = 0.2;
    while (
      rr < maxR &&
      alpha(centre[0] + Math.cos(a) * rr, centre[1] + Math.sin(a) * rr) >= INK
    )
      rr += 0.05;
    pts.push(
      toGrid([centre[0] + Math.cos(a) * rr, centre[1] + Math.sin(a) * rr]),
    );
  }
  return "M" + pts.map((p) => `${r1(p[0])} ${r1(p[1])}`).join("L") + "Z";
}
const circle = (cx, cy, rad) =>
  "M" +
  Array.from({ length: 2 * N }, (_, i) => {
    const a = (i / (2 * N)) * Math.PI * 2 - Math.PI / 2;
    return `${r1(cx + Math.cos(a) * rad)} ${r1(cy + Math.sin(a) * rad)}`;
  }).join("L") +
  "Z";

// ---------- the pairs (same direction of travel in both shapes) ----------
const pairs = [
  // A  <->  left ear
  {
    letter: 0,
    word: { start: [5, 85], segs: [[[33.5, 15]]], half: 5, offset: "h" },
    cat: {
      start: [1, 54],
      segs: [
        [
          [4, 38],
          [7, 18],
          [11, 2],
        ],
      ],
      maxHalf: 2.6,
    },
  },
  {
    letter: 0,
    word: { start: [33.5, 15], segs: [[[62, 85]]], half: 5, offset: "h" },
    cat: {
      start: [11, 2],
      segs: [
        [
          [19, 14],
          [29, 30],
          [36, 43],
        ],
      ],
      maxHalf: 2.4,
    },
  },
  {
    letter: 0,
    word: { start: [13.5, 61.5], segs: [[[53.5, 61.5]]], half: 4 },
    cat: {
      start: [5, 36.5],
      segs: [
        [
          [12, 33.5],
          [20, 31.5],
          [27, 31],
        ],
      ],
    },
  },
  // y  <->  Y
  {
    letter: 1,
    word: { start: [67.5, 35], segs: [[[87.3, 81]]], half: 5, offset: "h" },
    cat: { start: [42.5, 23], segs: [[[52, 34]]] },
  },
  {
    letter: 1,
    word: { start: [109.5, 35], segs: [[[88.9, 85]]], half: 5, offset: "h" },
    cat: { start: [58.5, 22.5], segs: [[[52, 34]]] },
  },
  {
    letter: 1,
    word: {
      start: [91.2, 79.5],
      segs: [
        [
          [86.5, 94],
          [80.5, 106.5],
          [65.5, 99.5],
        ],
      ],
      half: 4.5,
    },
    cat: { start: [52, 34], segs: [[[52.5, 43.5]]] },
  },
  // l  <->  L
  {
    letter: 2,
    word: { start: [122, 15], segs: [[[122, 85]]], half: 4.5, offset: "h" },
    cat: { start: [78.5, 23], segs: [[[75.5, 42]]] },
  },
  {
    letter: 2,
    word: { start: [122, 79], segs: [[[122, 85]]], half: 4.5, offset: "h" },
    cat: { start: [75.5, 42], segs: [[[87.5, 44]]] },
  },
  // a  <->  right ear
  {
    letter: 3,
    word: {
      start: [138.3, 45.8],
      segs: [
        [
          [145.5, 33.2],
          [170, 33.2],
          [170, 57],
        ],
      ],
      half: 4.5,
    },
    cat: {
      start: [102, 47],
      segs: [
        [
          [113, 36],
          [128, 26],
          [142, 20],
        ],
      ],
      maxHalf: 2.6,
    },
  },
  {
    letter: 3,
    word: { start: [170, 50], segs: [[[170, 85]]], half: 4.5, offset: "h" },
    cat: {
      start: [142, 20],
      segs: [
        [
          [141, 34],
          [140, 48],
          [137.5, 62],
        ],
      ],
      maxHalf: 2.4,
    },
  },
  {
    letter: 3,
    word: {
      start: [171, 58.6],
      segs: [
        [[152, 58.6]],
        [
          [142, 58.6],
          [137, 63.5],
          [137, 70.2],
        ],
        [
          [137, 77],
          [142, 81.6],
          [150.5, 81.6],
        ],
        [
          [159, 81.6],
          [167, 76.5],
          [168.5, 64],
        ],
      ],
      half: 4.3,
    },
    cat: {
      start: [138, 49],
      segs: [
        [
          [133, 44.5],
          [126, 40],
          [119, 37.5],
        ],
      ],
    },
  },
];
const strokes = pairs.map((p) => ({
  letter: p.letter,
  word: wordStroke(p.word),
  cat: catStroke(p.cat).d,
}));
// full stop <-> nose
strokes.push({
  letter: 4,
  word: circle(186, 79.6, 6),
  cat: catBlob([67, 77.2]),
});

const mouth = (start, segs) => {
  const m = catStroke({ start, segs });
  return { d: m.d, centre: m.centre };
};
const face = {
  eyes: [catBlob([45.6, 62.8]), catBlob([89.2, 66.2])],
  mouth: [
    mouth(
      [67.5, 79.5],
      [
        [[67.5, 88]],
        [
          [67, 91],
          [64, 93.5],
          [60, 94.5],
        ],
        [
          [52, 96.5],
          [43, 92],
          [40, 84.5],
        ],
        [
          [39, 81],
          [43, 79.5],
          [47, 81.5],
        ],
      ],
    ),
    mouth(
      [67.5, 88],
      [
        [
          [68, 92],
          [71, 94.5],
          [75, 94.5],
        ],
        [
          [82, 94],
          [87.5, 88.5],
          [89, 82],
        ],
      ],
    ),
  ],
};
fs.writeFileSync(OUTPUT, JSON.stringify({ strokes, face }, null, 2) + "\n");
console.log(`${strokes.length} strokes written to src/data/name-loop.json`);
