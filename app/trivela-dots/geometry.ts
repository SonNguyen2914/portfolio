/* THE NAME, ONE DOT PER CLUB. Trivela's first screen is a plane of clubs,
   every club a dot on one rating scale. Here the same clubs, from the same
   file that screen draws (app/trivela-hero/data/field.json), stand on the
   scale in their league's colour and then become the seven letters, one
   dot each. Nothing is counted by hand: the number of dots is the number
   of clubs in the file, and the scale's ends are read from their ratings.

   Everything is laid out in the word's own box, WIDTH x HEIGHT, so the
   still picture (an SVG) and the moving one (a canvas) share one drawing. */
import field from "../trivela-hero/data/field.json";

const RAD = Math.PI / 180;
export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const eIO = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
export const eBack = (t: number, s = 1.7) => 1 + (s + 1) * (t - 1) ** 3 + s * (t - 1) ** 2;

type Pt = [number, number];
type Run = { p: string[]; solo?: 1; ext?: [number, number]; via?: Record<string, Pt[]> };
type Skeleton = { w: number; n: Record<string, Pt>; r: Run[] };

/** the dot's radius, the letters' height, the scale of the 100-high letter box, the inset of a stroke's centre line, the space between letters */
export const RD = 7.6, HEIGHT = 200, K = HEIGHT / 100, IN = 4, TRACK = 30;

/* THE DOT LETTERS. Each letter is a few strokes through named points, in a
   box 100 high. A dot sits on every named point (an end, a corner, a place
   where two strokes meet) and the rest are spaced evenly between, so no two
   dots crowd where strokes join. `solo` strokes take any dots left over. */
const bend = (cx: number, cy: number, r: number): Pt[] => { const p: Pt[] = []; for (let a = -80; a <= 80; a += 10) p.push([cx + r * Math.cos(a * RAD), cy + r * Math.sin(a * RAD)]); return p; };
const SK: Record<string, Skeleton> = {
  T: { w: 84, n: { a: [4, 4], b: [42, 4], c: [80, 4], d: [42, 96] }, r: [{ p: ["a", "b", "c"] }, { p: ["b", "d"], solo: 1 }] },
  R: { w: 74, n: { s0: [4, 4], s1: [4, 54], s2: [4, 96], p: [45, 4], q: [45, 54], e: [70, 96] }, r: [{ p: ["s0", "s1", "s2"], solo: 1 }, { p: ["s0", "p", "q", "s1"], via: { "p>q": bend(45, 29, 25) } }, { p: ["q", "e"], solo: 1 }] },
  I: { w: 8, n: { a: [4, 4], b: [4, 96] }, r: [{ p: ["a", "b"], solo: 1 }] },
  V: { w: 92, n: { a: [4, 4], b: [46, 96], c: [88, 4] }, r: [{ p: ["a", "b", "c"] }] },
  E: { w: 66, n: { s0: [4, 4], sm: [4, 50], s2: [4, 96], t: [62, 4], m: [54, 50], b: [62, 96] }, r: [{ p: ["s0", "sm", "s2"], solo: 1 }, { p: ["s0", "t"] }, { p: ["sm", "m"], solo: 1 }, { p: ["s2", "b"] }] },
  L: { w: 60, n: { a: [4, 4], b: [4, 96], c: [56, 96] }, r: [{ p: ["a", "b", "c"], solo: 1 }] },
  A: { w: 92, n: { fl: [4, 96], cl: [17.24, 67], ap: [46, 4], cr: [74.76, 67], fr: [88, 96] }, r: [{ p: ["fl", "cl", "ap", "cr", "fr"] }, { p: ["cl", "cr"], solo: 1 }] },
};

const KEYS = field.columns.map((c) => c.key);
/** how many clubs, and so how many dots; and how many leagues they play in */
export const CLUBS = field.clubs.length, LEAGUES = field.columns.length;

/* the league whose colour each letter lands in, T to A. Seven of the eight
   league colours: the Bundesliga's teal is left out, being a near twin of
   MLS's cyan, and two letters side by side in those would read as one. */
export const WEAR = ["epl", "laliga", "mls", "ligamx", "ligue1", "seriea", "eredivisie"];
/* the order the leagues leave the scale in */
const ORDER = ["epl", "laliga", "mls", "ligamx", "bundesliga", "ligue1", "seriea", "eredivisie"];
const TURN = ORDER.filter((key) => KEYS.includes(key)).concat(KEYS.filter((key) => !ORDER.includes(key)));

const dist = (a: Pt, b: Pt) => Math.hypot(b[0] - a[0], b[1] - a[1]);
type Leg = { a: string; b: string; pts: Pt[]; len: number; m: number };
type Line = { li: number; legs: Leg[]; pts: Pt[]; solo: boolean };

let X = 0;
const letters = [..."TRIVELA"].map((ch) => { const it = { sk: SK[ch], x: X }; X += it.sk.w + TRACK; return it; });
export const WIDTH = (X - TRACK) * K;

const lines: Line[] = [];
letters.forEach((it, li) => it.sk.r.forEach((r) => {
  const P = ([x, y]: Pt): Pt => [(it.x + x) * K, y * K], legs: Leg[] = [];
  for (let i = 0; i < r.p.length - 1; i++) {
    const a = r.p[i], b = r.p[i + 1], pts = [it.sk.n[a], ...((r.via && r.via[a + ">" + b]) || []), it.sk.n[b]].map(P);
    let len = 0; for (let j = 1; j < pts.length; j++) len += dist(pts[j - 1], pts[j]);
    legs.push({ a, b, pts, len, m: 0 });
  }
  lines.push({ li, legs, pts: legs.flatMap((g, i) => (i ? g.pts.slice(1) : g.pts)), solo: !!r.solo });
}));

// one gap between dots for the whole word, as wide as still leaves room for every club; any left over go on the strokes with most room
const nodes = letters.reduce((s, it) => s + Object.keys(it.sk.n).length, 0), legs = lines.flatMap((l) => l.legs);
const fill = (gap: number) => legs.reduce((s, g) => s + Math.max(0, Math.round(g.len / gap) - 1), nodes);
let gap = 60; while (gap > 6 && fill(gap - 0.02) <= CLUBS) gap -= 0.02;
legs.forEach((g) => (g.m = Math.max(0, Math.round(g.len / gap) - 1)));
const spare = lines.filter((l) => l.solo).flatMap((l) => l.legs);
for (let left = CLUBS - fill(gap); left > 0; left--) spare.reduce((a, g) => (g.len / (g.m + 1) > a.len / (a.m + 1) ? g : a)).m++;

/** the point a distance d along a line */
const at = (l: Line, d: number): Pt => {
  for (let i = 1; i < l.pts.length; i++) {
    const a = l.pts[i - 1], b = l.pts[i], s = dist(a, b);
    if (d <= s || i === l.pts.length - 1) { const u = s ? clamp(d / s) : 0; return [lerp(a[0], b[0], u), lerp(a[1], b[1], u)]; }
    d -= s;
  }
  return l.pts[0];
};
const targets: { x: number; y: number; li: number }[] = [];
letters.forEach((_, li) => {
  const got: Record<string, 1> = {};
  lines.filter((l) => l.li === li).forEach((l) => {
    let D = 0; const put = (d: number) => { const [x, y] = at(l, d); targets.push({ x, y, li }); };
    l.legs.forEach((g) => {
      if (!got[g.a]) { got[g.a] = 1; put(D); }
      for (let i = 1; i <= g.m; i++) put(D + (g.len * i) / (g.m + 1));
      if (!got[g.b]) { got[g.b] = 1; put(D + g.len); }
      D += g.len;
    });
  });
});

/* THE SCALE: every club by its rating, left to right, stacked where clubs
   crowd. Its ends are the hundreds either side of the ratings in the file. */
const elos = field.clubs.map((c) => Math.round(c.elo));
export const LO = Math.floor(Math.min(...elos) / 100) * 100, HI = Math.ceil(Math.max(...elos) / 100) * 100;
export const AX0 = 26, AX1 = WIDTH - 26;
export const scaleX = (e: number) => lerp(AX0, AX1, (e - LO) / (HI - LO));
const AY = HEIGHT / 2;
const swarm = field.clubs.map((c, i) => ({ x: scaleX(elos[i]), y: AY, key: c.column, elo: elos[i], r: 0 })).sort((a, b) => a.x - b.x);
swarm.forEach((d, i) => {
  d.r = i / (CLUBS - 1);
  for (let step = 0; ; step++) {
    const y = AY + (step % 2 ? 1 : -1) * Math.ceil(step / 2) * (RD * 2 + 1.5);
    if (!swarm.slice(0, i).some((e) => Math.hypot(e.x - d.x, e.y - y) < RD * 2 + 1)) { d.y = y; break; }
  }
});

/* WHO GOES WHERE. The letters fill left to right; the leagues leave the
   scale one after another, each league's clubs lowest-rated first. */
export const START = 1.3, FLIGHT = 0.9;
export type Dot = { x: number; y: number; tx: number; ty: number; li: number; key: string; r: number; o: number; dep: number };
export const DOTS: Dot[] = (() => {
  const tg = [...targets].sort((a, b) => a.li - b.li || a.x - b.x || a.y - b.y);
  const turn = (key: string) => TURN.indexOf(key);
  const cs = [...swarm].sort((a, b) => turn(a.key) - turn(b.key) || a.elo - b.elo);
  const seen: Record<string, number> = {}, size: Record<string, number> = {};
  cs.forEach((c) => (size[c.key] = (size[c.key] || 0) + 1));
  return cs.map((c, i) => {
    seen[c.key] = (seen[c.key] || 0) + 1;
    const o = turn(c.key), g = tg[i];
    return { x: c.x, y: c.y, tx: g.x, ty: g.y, li: g.li, key: c.key, r: c.r, o, dep: START + o * 0.13 + (seen[c.key] / size[c.key]) * 0.24 };
  });
})();
/** the moment the last dot is home, in seconds */
export const DONE = Math.max(...DOTS.map((d) => d.dep + FLIGHT)) + 0.1;
/** the whole entrance, with the glint that runs along the finished name */
export const LENGTH = DONE + 0.75;
