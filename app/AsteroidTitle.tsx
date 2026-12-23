"use client";

import { useEffect, useRef } from "react";

/* THE ASTEROID PROJECT'S NAME BURNS DOWN TO ASTEROIDS, ONE FOR EVERY LETTER
   (Son, 2026-12-21). When the reader arrives the name stands in the page's
   own type. Heat crosses it from the left: each letter goes white, then
   orange, then red, flames trailing off it as off a meteor. Each letter
   burns away, what is left of it is drawn to its own middle, and there it
   gathers into a rock of its own, which cools. So the name ends as a
   field of asteroids standing where its letters stood, and comes back
   small under them. Then, as the reader scrolls on, the rocks take off
   into the simulation behind them, burning: each to one of its copies,
   the first letter to the measured asteroid itself, and they stay with
   those copies, flying in the convoy until the chart begins
   (app/AsteroidSim.tsx says where the copies are; app/scroll.ts gives how
   far gone the name is as --out).

   HOW IT IS DRAWN. One canvas over the whole stage, so a rock can fly
   anywhere on it. The letters keep their own sharp edges: the name is
   drawn once as a mask. Heat is a small picture, a third of the size,
   worked out a pixel at a time from two times fixed for every pixel when
   the title is built (when it catches, when it is gone); it is stretched
   over the mask for the letters, and stretched soft for their glow. The
   flames and the pieces are a few hundred small lights.

   It plays when the scene arrives (scroll.ts adds `play`, and `data-rate`
   hurries it when a fast scroll is ahead of it). Without script, and with
   reduced motion, the name simply stands in its type. */

const RM = "(prefers-reduced-motion: reduce)", TAU = Math.PI * 2;
// its clock, in seconds
const IN = 0.35;                                   // the name comes up
const SWEEP = 0.95, WOBBLE = 0.4;                  // heat crosses it, left to right, unevenly
const LAST = 0.75, GRAIN = 0.5;                    // how long a pixel burns before it is gone
const GATHER = 0.45;                               // a letter's rock gathers from this long before the letter's middle is gone to this long after
const COOL = 1.0;                                  // and then cools for this long
export const DONE = 3.15, LENGTH = 4.2;            // the name may give way; the entrance is over

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const seg = (t: number, a: number, b: number) => clamp01((t - a) / (b - a));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const eIO = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const eOut = (t: number) => 1 - Math.pow(1 - t, 3);

/** smooth noise in 0..1 from a seed: the same title burns the same way every time */
function noise(seed: number) {
  const h = (x: number, y: number) => { let n = (x * 374761393 + y * 668265263 + seed * 1442695041) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  return (x: number, y: number) => {
    const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    return lerp(lerp(h(x0, y0), h(x0 + 1, y0), u), lerp(h(x0, y0 + 1), h(x0 + 1, y0 + 1), u), v);
  };
}

/** a soft round light, drawn once and stamped for every flame and piece */
function sprite(rgb: string): HTMLCanvasElement {
  const c = document.createElement("canvas"); c.width = c.height = 32;
  const g = c.getContext("2d");
  if (g) {
    const r = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    r.addColorStop(0, `rgba(${rgb},1)`); r.addColorStop(0.3, `rgba(${rgb},0.6)`); r.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = r; g.fillRect(0, 0, 32, 32);
  }
  return c;
}

/* the colour of a burning letter by how long it has burned: the page's pale ink, white hot, yellow, orange, red, ember */
const RAMP: [number, number, number, number][] = [[0, 244, 241, 234], [0.06, 255, 250, 225], [0.18, 255, 214, 120], [0.4, 255, 150, 50], [0.7, 226, 84, 30], [1, 120, 30, 16]];
const LUT = (() => {
  const out = new Uint8Array(256 * 3);
  for (let i = 0; i < 256; i++) {
    const a = i / 255; let k = 0;
    while (k < RAMP.length - 2 && a > RAMP[k + 1][0]) k++;
    const p = RAMP[k], q = RAMP[k + 1], u = clamp01((a - p[0]) / (q[0] - p[0]));
    out[i * 3] = lerp(p[1], q[1], u); out[i * 3 + 1] = lerp(p[2], q[2], u); out[i * 3 + 2] = lerp(p[3], q[3], u);
  }
  return out;
})();
const BURNS = 1.25;                                // seconds of burning the ramp covers

// the rock: its outline (a lumpy round), its craters, and where the light comes from
const EDGE = Array.from({ length: 72 }, (_, k) => { const a = (k / 72) * TAU; return 0.94 + 0.1 * Math.sin(2 * a + 1.3) + 0.075 * Math.sin(3 * a + 0.4) + 0.05 * Math.sin(5 * a + 2.1) + 0.035 * Math.sin(8 * a + 5) + 0.02 * Math.sin(13 * a + 1); });
const CRATERS = [[0.6, 0.44, 0.2], [2.5, 0.52, 0.14], [4.1, 0.34, 0.25], [5.3, 0.64, 0.1], [3.3, 0.74, 0.09], [1.5, 0.72, 0.08], [0.1, 0.06, 0.07], [3.9, 0.8, 0.06], [5.9, 0.3, 0.05], [2.0, 0.2, 0.05]];
const TEX = 256;                                   // the rock's surface, px across
const LX = -0.67, LY = -0.74;

const CAP = 900;                                   // lights at once
type Rock = { x: number; y: number; r: number; from: number; to: number; sx: number; sy: number; shift: number; spin: number; lag: number; bend: number };

export default function AsteroidTitle({ id, name }: { id: string; name: string }) {
  const box = useRef<HTMLHeadingElement>(null), cv = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = box.current, canvas = cv.current, words = el?.querySelector<HTMLElement>(".ast-words");
    const ctx = canvas?.getContext("2d"), head = el?.closest<HTMLElement>(".scene-head"), stage = el?.closest<HTMLElement>(".scene-stage");
    if (!el || !canvas || !ctx || !words || !head || !stage || window.matchMedia(RM).matches) return;
    const low = document.createElement("canvas"), glow = document.createElement("canvas"), haze = document.createElement("canvas"), mask = document.createElement("canvas"), cut = document.createElement("canvas");
    const lowX = low.getContext("2d", { willReadFrequently: true }), glowX = glow.getContext("2d"), hazeX = haze.getContext("2d"), maskX = mask.getContext("2d"), cutX = cut.getContext("2d");
    if (!lowX || !glowX || !hazeX || !maskX || !cutX) return;
    const hot = sprite("255,236,170"), warm = sprite("255,150,50"), red = sprite("226,70,28");
    const n1 = noise(3), n2 = noise(8), n3 = noise(21), rnd = noise(77);
    /* A ROCK'S SURFACE, worked out once and shared: grey-brown stone with a coarse and a fine grain, and its
       craters, each a darker floor inside a paler rim. It has no light of its own: the light is laid over it
       every frame, so it stays put while the rock turns under it. */
    const stone = document.createElement("canvas"); stone.width = stone.height = TEX;
    { const g = stone.getContext("2d"), a = noise(31), b = noise(47);
      if (g) {
        const im = g.createImageData(TEX, TEX), d = im.data;
        for (let y = 0, o = 0; y < TEX; y++) for (let x = 0; x < TEX; x++, o += 4) {
          const u = (x / TEX) * 2 - 1, v = (y / TEX) * 2 - 1;
          let m = 0.78 + 0.3 * (a(x / 38, y / 38) - 0.5) + 0.22 * (a(x / 11 + 5, y / 11) - 0.5) + 0.16 * (b(x / 3.5, y / 3.5) - 0.5);
          for (const [ca, cd, cr] of CRATERS) {
            const q = Math.hypot(u - cd * Math.cos(ca), v - cd * Math.sin(ca)) / cr;
            if (q < 0.82) m *= 0.62 + 0.14 * q; else if (q < 1.12) m *= 1 + 0.26 * (1 - Math.abs(q - 0.97) / 0.15); else if (q < 1.6) m *= 1 + 0.06 * (1.6 - q);
          }
          d[o] = Math.min(255, 150 * m); d[o + 1] = Math.min(255, 136 * m); d[o + 2] = Math.min(255, 124 * m); d[o + 3] = 255;
        }
        g.putImageData(im, 0, 0);
      } }

    let alive = true, built = false, frame = 0, last = 0, t = 0, clock = 0, playing = false, named = false;
    let dpr = 1, CW = 0, CH = 0;                    // the canvas: the whole stage where the stage holds
    let rdpr = 1, RW = 0, RH = 0, gx = 0, gy = 0;   // the part of it the letters are worked in (the heading and room round it), and where that starts
    let LW = 1, LH = 1, sc = 1;                     // the small picture of that part, and its size against it
    let y0 = 0, y1 = 0, rows = 0, lastGone = 0;     // the rows of it that hold letters; when the last pixel is gone
    let cover = new Uint8Array(0), at = new Float32Array(0), gone = new Float32Array(0), glyph = new Int32Array(0), owner = new Int16Array(0);
    let fire: ImageData | null = null, light: ImageData | null = null;
    let rocks: Rock[] = [], k = 1, rockCap = 30;    // one rock a letter; k: how large everything is, against a desktop's; rockCap: the largest a rock may be
    const flick = new Float32Array(64 * 64); for (let i = 0; i < flick.length; i++) flick[i] = n3((i % 64) / 5, Math.floor(i / 64) / 5);
    // the lights: flames (kind 0) and pieces on their way to their letter's rock (kind 1)
    const px = new Float32Array(CAP), py = new Float32Array(CAP), vx = new Float32Array(CAP), vy = new Float32Array(CAP), age = new Float32Array(CAP), life = new Float32Array(CAP), big = new Float32Array(CAP), kind = new Uint8Array(CAP), goal = new Int16Array(CAP);
    let count = 0;
    const add = (kd: number, x: number, y: number, a: number, b: number, l: number, s: number, to: number) => {
      if (count >= CAP) return;
      px[count] = x; py[count] = y; vx[count] = a; vy[count] = b; age[count] = 0; life[count] = l; big[count] = s; kind[count] = kd; goal[count] = to; count++;
    };

    const name_ = (on: boolean) => { if (on !== named) { named = on; el.classList.toggle("named", on); } };

    /* BUILT ONCE FOR A SIZE: the letters as a mask, drawn word by word where the page itself set them; the small
       picture's own copy of it; for every pixel which letter it belongs to, when it catches and when it is gone;
       and for every letter where its rock gathers, how large, and when. */
    const build = () => {
      built = false;
      const cs = getComputedStyle(words), size = parseFloat(cs.fontSize) || 48;
      const r = el.getBoundingClientRect(), st = stage.getBoundingClientRect();
      if (r.width < 2) return;
      /* k follows the type: under 1 on a phone, 1 at a desktop's 136 px, and on up to a large monitor's 184 px
         (the type grows there since 12-22), so the fire, the sparks and the rocks keep their size against the
         letters. A rock is as large as its letter was, up to a cap that grows the same way. */
      k = Math.max(0.42, Math.min(1.36, size / 136));
      rockCap = 30 * Math.max(1, k);
      const side = Math.round(Math.min(150, 40 + 110 * k)), up = Math.round(150 * k + 20), down = Math.round(70 * k + 20);
      /* the canvas covers the stage where the stage holds (the rocks fly across it); elsewhere, the heading and room round it */
      const whole = document.documentElement.dataset.pin === "on" && st.width >= r.width && st.height >= r.height;
      const cl = whole ? st.left : r.left - side, ct = whole ? st.top : r.top - up;
      CW = Math.round(whole ? st.width : r.width + side * 2); CH = Math.round(whole ? st.height : r.height + up + down);
      const full = Math.min(window.devicePixelRatio || 1, 2);
      dpr = Math.min(full, Math.sqrt(5.5e6 / (CW * CH))); rdpr = full;
      canvas.style.left = `${(cl - r.left).toFixed(1)}px`; canvas.style.top = `${(ct - r.top).toFixed(1)}px`; canvas.style.width = `${CW}px`; canvas.style.height = `${CH}px`;
      canvas.width = Math.round(CW * dpr); canvas.height = Math.round(CH * dpr);
      RW = Math.round(r.width + side * 2); RH = Math.round(r.height + up + down); gx = r.left - side - cl; gy = r.top - up - ct;
      for (const c of [mask, cut]) { c.width = Math.round(RW * rdpr); c.height = Math.round(RH * rdpr); }

      // the letters, and the box of each
      maskX.setTransform(rdpr, 0, 0, rdpr, 0, 0); maskX.clearRect(0, 0, RW, RH);
      maskX.font = `${cs.fontStyle} ${cs.fontWeight} ${size}px ${cs.fontFamily}`;
      (maskX as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = cs.letterSpacing === "normal" ? "0px" : cs.letterSpacing;
      maskX.textBaseline = "alphabetic"; maskX.textAlign = "left"; maskX.fillStyle = "#fff";
      const rise = maskX.measureText("Hg").fontBoundingBoxAscent || size * 0.8;
      const node = words.firstChild, text = node?.textContent ?? "";
      const boxes: [number, number, number, number][] = [];       // each letter, in the worked part's px: left, top, right, bottom
      if (node) {
        const range = document.createRange();
        for (const m of text.matchAll(/\S+/g)) {
          range.setStart(node, m.index); range.setEnd(node, m.index + m[0].length);
          const w = range.getClientRects()[0]; if (!w) continue;
          maskX.fillText(m[0], w.left - r.left + side, w.top - r.top + up + rise);
          for (let c = 0; c < m[0].length; c++) {
            range.setStart(node, m.index + c); range.setEnd(node, m.index + c + 1);
            const q = range.getClientRects()[0]; if (q) boxes.push([q.left - r.left + side, q.top - r.top + up, q.right - r.left + side, q.bottom - r.top + up]);
          }
        }
      }
      if (!boxes.length) return;

      // the small picture
      LW = Math.max(60, Math.min(440, RW)); sc = LW / RW; LH = Math.max(20, Math.round(RH * sc));
      for (const c of [low, glow]) { c.width = LW; c.height = LH; }
      haze.width = Math.max(8, LW >> 2); haze.height = Math.max(8, LH >> 2);
      lowX.clearRect(0, 0, LW, LH); lowX.drawImage(mask, 0, 0, LW, LH);
      const a = lowX.getImageData(0, 0, LW, LH).data;
      cover = new Uint8Array(LW * LH); y0 = LH; y1 = 0;
      let x0 = LW, x1 = 0, n = 0;
      for (let i = 0; i < cover.length; i++) { const v = a[i * 4 + 3]; cover[i] = v; if (v > 24) { n++; const y = (i / LW) | 0, x = i % LW; if (y < y0) y0 = y; if (y > y1) y1 = y; if (x < x0) x0 = x; if (x > x1) x1 = x; } }
      if (!n) return;
      y0 = Math.max(0, y0 - 2); y1 = Math.min(LH - 1, y1 + 2); rows = y1 - y0 + 1;
      glyph = new Int32Array(n); owner = new Int16Array(LW * rows); at = new Float32Array(LW * rows); gone = new Float32Array(LW * rows);
      const wide = Math.max(1, x1 - x0), g1 = 46 * sc * (RW / 1100 + 0.6), g2 = Math.max(7, 26 * sc);   // never as fine as the small picture's own pixels: that shows as blocks
      const L = boxes.length, sx = new Float64Array(L), sy = new Float64Array(L), sg = new Float64Array(L), sn = new Float64Array(L);
      lastGone = 0;
      for (let y = y0, j = 0, g = 0; y <= y1; y++) for (let x = 0; x < LW; x++, j++) {
        at[j] = IN + SWEEP * clamp01((x - x0) / wide) + WOBBLE * n1(x / g1, y / g1);
        gone[j] = at[j] + LAST + GRAIN * (0.7 * n2(x / g2, y / g2) + 0.3 * n2(x / (g2 * 0.55) + 9, y / (g2 * 0.55)));
        if (cover[y * LW + x] <= 24) continue;
        glyph[g++] = j;
        // whose pixel: the letter whose box it is in, or failing that the nearest on its line
        const fx = (x + 0.5) / sc, fy = (y + 0.5) / sc;
        let own = -1, best = 1e9;
        for (let b = 0; b < L; b++) {
          const q = boxes[b]; if (fy < q[1] || fy > q[3]) continue;
          const d = fx < q[0] ? q[0] - fx : fx > q[2] ? fx - q[2] : 0;
          if (d < best) { best = d; own = b; }
        }
        if (own < 0) own = 0;
        owner[j] = own; sx[own] += fx; sy[own] += fy; sg[own] += gone[j]; sn[own]++;
        if (gone[j] > lastGone) lastGone = gone[j];
      }
      // a rock for every letter: at the middle of its ink, as large as the ink is, gathering as the letter goes
      // (a phone's letters are small: its rocks are a third larger for their letter, and never under 5 px)
      rocks = [];
      for (let b = 0; b < L; b++) {
        if (!sn[b]) continue;
        const mid = sg[b] / sn[b], u = rnd(b * 3.7, 1.3), v = rnd(b * 5.1, 8.2), w = rnd(b * 2.3, 4.4);
        rocks.push({ x: gx + sx[b] / sn[b], y: gy + sy[b] / sn[b], r: Math.max(5, Math.min(rockCap, Math.sqrt(sn[b]) / sc * 0.36 * (k < 0.6 ? 1.35 : 1))), from: mid - GATHER, to: mid + GATHER,
          sx: 1 + 0.22 * u, sy: 0.82 + 0.14 * v, shift: Math.floor(w * EDGE.length), spin: (u < 0.5 ? -1 : 1) * (0.12 + 0.3 * v), lag: 0.3 * w, bend: (v - 0.5) * 2 });
      }
      for (let i = 0; i < owner.length; i++) owner[i] = Math.min(owner[i], Math.max(0, rocks.length - 1));
      fire = lowX.createImageData(LW, rows); light = glowX.createImageData(LW, rows);
      built = rocks.length > 0;
    };

    /** one rock: where, how large, how far turned, how hot (0 to 1), how much of it is there (0 to 1) */
    const rock = (q: Rock, x: number, y: number, r: number, heat: number, show: number) => {
      if (show <= 0 || r <= 0) return;
      const turn = clock * q.spin + q.shift;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (heat > 0.01) {                             // the heat round it
        const halo = r * (1.8 + 0.8 * heat);
        ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = show * 0.6 * heat; ctx.drawImage(warm, x - halo, y - halo, halo * 2, halo * 2);
      }
      ctx.globalAlpha = show; ctx.globalCompositeOperation = "source-over";
      if (r < 2.6) { ctx.fillStyle = heat > 0.3 ? "#ffc880" : "#b9aa98"; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; return; }
      const co = Math.cos(turn), si = Math.sin(turn), E = EDGE.length;
      ctx.save();
      ctx.beginPath();
      for (let i = 0; i < E; i++) {
        const a = (i / E) * TAU, e = EDGE[(i + q.shift) % E], lx = Math.cos(a) * e * q.sx, ly = Math.sin(a) * e * q.sy;
        const X = x + r * (lx * co - ly * si), Y = y + r * (lx * si + ly * co);
        if (i) ctx.lineTo(X, Y); else ctx.moveTo(X, Y);
      }
      ctx.closePath(); ctx.clip();
      // its surface, turned with it
      ctx.translate(x, y); ctx.rotate(turn); ctx.scale(q.sx, q.sy);
      ctx.imageSmoothingEnabled = true; ctx.drawImage(stone, -r * 1.25, -r * 1.25, r * 2.5, r * 2.5);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // the light, which does not turn: bright on the side the Sun is, and on a large rock the far wall of each crater catching it
      const sun = ctx.createRadialGradient(x + LX * r * 0.62, y + LY * r * 0.62, r * 0.05, x + LX * r * 0.3, y + LY * r * 0.3, r * 1.25);
      sun.addColorStop(0, "rgba(255,244,222,0.5)"); sun.addColorStop(0.45, "rgba(255,240,215,0.12)"); sun.addColorStop(1, "rgba(255,240,215,0)");
      ctx.globalCompositeOperation = "lighter"; ctx.fillStyle = sun; ctx.fillRect(x - r * 1.4, y - r * 1.4, r * 2.8, r * 2.8);
      ctx.globalCompositeOperation = "source-over";
      if (r > 16) {
        const far = Math.atan2(-LY, -LX);
        for (const [a, d, s] of CRATERS) {
          if (s < 0.08) continue;
          const lx = d * Math.cos(a) * q.sx, ly = d * Math.sin(a) * q.sy, X = x + r * (lx * co - ly * si), Y = y + r * (lx * si + ly * co), c = r * s;
          ctx.strokeStyle = "rgba(246,234,214,0.42)"; ctx.lineWidth = Math.max(1, c * 0.16); ctx.beginPath(); ctx.arc(X, Y, c * 0.86, far - 1.05, far + 1.05); ctx.stroke();
          ctx.strokeStyle = "rgba(8,7,10,0.5)"; ctx.lineWidth = Math.max(1, c * 0.3); ctx.beginPath(); ctx.arc(X, Y, c * 0.62, far + Math.PI - 1.0, far + Math.PI + 1.0); ctx.stroke();
        }
      }
      const night = ctx.createLinearGradient(x + LX * r, y + LY * r, x - LX * r, y - LY * r);
      night.addColorStop(0, "rgba(4,5,12,0)"); night.addColorStop(0.38, "rgba(4,5,12,0.14)"); night.addColorStop(0.72, "rgba(4,5,12,0.74)"); night.addColorStop(1, "rgba(4,5,12,0.94)");
      ctx.fillStyle = night; ctx.fillRect(x - r * 1.4, y - r * 1.4, r * 2.8, r * 2.8);
      if (heat > 0.01) {
        ctx.globalCompositeOperation = "lighter";
        const g = ctx.createRadialGradient(x, y, 0, x, y, r * 1.2);
        g.addColorStop(0, `rgba(255,214,130,${(0.95 * heat).toFixed(3)})`); g.addColorStop(0.6, `rgba(255,120,40,${(0.8 * heat).toFixed(3)})`); g.addColorStop(1, `rgba(200,50,20,${(0.6 * heat).toFixed(3)})`);
        ctx.fillStyle = g; ctx.fillRect(x - r * 1.4, y - r * 1.4, r * 2.8, r * 2.8);
      }
      ctx.restore();
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over";
    };

    /* WHERE THE ROCKS FLY TO, AND THEN RIDE: copies in the simulation behind the name, the first letter's the
       measured asteroid itself. The simulation says where each is and where it was four days before (data-swarm,
       in its own canvas's px), with how much of the rocks to show and how close its view is. */
    const sim = stage.querySelector<HTMLElement>("[data-sim]");
    const SW = 32, aims = new Float32Array(SW * 4), there = new Uint8Array(SW);
    let swarm = "", fade = 1, close = 0;
    const aim = () => {
      const s = sim?.dataset.swarm ?? "";
      if (s === swarm) return;
      swarm = s; there.fill(0);
      const part = s.split("|");
      if (part.length < 3) return;
      fade = Number(part[0]) || 0; close = Number(part[1]) || 0;
      const pts = part[2].split(";");
      for (let i = 0; i < SW && i < pts.length; i++) {
        if (!pts[i]) continue;
        const p = pts[i].split(",");
        aims[i * 4] = +p[0]; aims[i * 4 + 1] = +p[1]; aims[i * 4 + 2] = +p[2]; aims[i * 4 + 3] = +p[3]; there[i] = 1;
      }
    };
    /** which copy a rock rides with: the first letter with the measured asteroid, the rest spread through the others */
    const mate = (i: number) => (i === 0 ? 0 : 1 + ((i * 7) % (SW - 1)));

    const draw = (dt: number) => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1;
      ctx.clearRect(0, 0, CW, CH);
      const F = fire, Lt = light;
      if (t < lastGone + 0.1 && F && Lt) {           // letters are still on the page
        const f = F.data, l = Lt.data, up = Math.round(t * 46), shown = eIO(seg(t, 0, IN));
        for (let y = 0, j = 0; y < rows; y++) for (let x = 0; x < LW; x++, j++) {
          const o = j * 4, left = gone[j] - t, c = cover[(y + y0) * LW + x];
          if (left <= 0) { f[o + 3] = 0; l[o + 3] = 0; continue; }
          const burnt = t - at[j];
          let r = 244, g = 241, b = 234, heat = 0;
          if (burnt > 0) {
            const fl = flick[((y + up) & 63) * 64 + (x & 63)];
            const i = Math.min(255, Math.round(clamp01(burnt / BURNS + (fl - 0.5) * 0.22 * clamp01(burnt * 4)) * 255)) * 3;
            r = LUT[i]; g = LUT[i + 1]; b = LUT[i + 2]; heat = clamp01(burnt * 5) * (0.55 + 0.45 * fl);
          }
          if (left < 0.14) { const e = 1 - left / 0.14; r = lerp(r, 255, e); g = lerp(g, 246, e); b = lerp(b, 190, e); heat = Math.max(heat, e); }   // the edge of what is burning away
          f[o] = r; f[o + 1] = g; f[o + 2] = b; f[o + 3] = 255 * clamp01(left / 0.07) * shown;
          l[o] = r; l[o + 1] = g; l[o + 2] = b; l[o + 3] = c * heat * shown;
        }
        lowX.clearRect(0, 0, LW, LH); lowX.putImageData(F, 0, y0);
        glowX.clearRect(0, 0, LW, LH); glowX.putImageData(Lt, 0, y0);
        hazeX.clearRect(0, 0, haze.width, haze.height); hazeX.drawImage(glow, 0, 0, haze.width, haze.height);
        // their glow, soft and softer
        ctx.globalCompositeOperation = "lighter"; ctx.imageSmoothingEnabled = true;
        ctx.globalAlpha = 0.85; ctx.drawImage(haze, gx, gy, RW, RH);
        ctx.globalAlpha = 0.5; ctx.drawImage(glow, gx, gy, RW, RH);
        // the letters themselves: the heat, cut to their own edges
        cutX.setTransform(1, 0, 0, 1, 0, 0); cutX.globalCompositeOperation = "source-over"; cutX.clearRect(0, 0, cut.width, cut.height);
        cutX.imageSmoothingEnabled = true; cutX.drawImage(low, 0, 0, cut.width, cut.height);
        cutX.globalCompositeOperation = "destination-in"; cutX.drawImage(mask, 0, 0);
        ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1; ctx.drawImage(cut, gx, gy, RW, RH);

        // new flames off what is burning, new pieces off what has just gone
        const n = glyph.length, tries = Math.min(90, Math.round(dt * 1500 * Math.min(1, n / 9000 + 0.35)));
        for (let q = 0; q < tries; q++) {
          const j = glyph[(Math.random() * n) | 0], burnt = t - at[j], left = gone[j] - t;
          const x = gx + (j % LW + Math.random()) / sc, y = gy + (((j / LW) | 0) + y0 + Math.random()) / sc;
          if (left > 0 && burnt > 0.04) { if (Math.random() < 0.55) add(0, x, y, -(50 + 120 * Math.random()) * k, -(60 + 130 * Math.random()) * k, 0.3 + 0.5 * Math.random(), (3 + 6 * Math.random()) * k, 0); }
          else if (left <= 0 && left > -0.2) add(1, x, y, (Math.random() - 0.5) * 2, 0, 0.3 + 0.3 * Math.random(), (2 + 2.2 * Math.random()) * Math.max(0.6, k), owner[j]);
        }
      }

      // the lights
      ctx.globalCompositeOperation = "lighter";
      for (let i = 0; i < count; i++) {
        age[i] += dt;
        const u = age[i] / life[i];
        if (u >= 1) { count--; px[i] = px[count]; py[i] = py[count]; vx[i] = vx[count]; vy[i] = vy[count]; age[i] = age[count]; life[i] = life[count]; big[i] = big[count]; kind[i] = kind[count]; goal[i] = goal[count]; i--; continue; }
        if (kind[i] === 0) {                         // a flame: up and back, as off something falling
          px[i] += vx[i] * dt; py[i] += vy[i] * dt; vy[i] -= 60 * k * dt;
          const s = big[i] * (1 - 0.55 * u), a = Math.atan2(vy[i], vx[i]), c = Math.cos(a), n = Math.sin(a);
          ctx.setTransform(dpr * c, dpr * n, -dpr * n, dpr * c, dpr * px[i], dpr * py[i]);   // a tongue: three times as long as it is wide, lying along its way
          ctx.globalAlpha = 0.5 * (1 - u) * (1 - u);
          ctx.drawImage(u < 0.22 ? hot : u < 0.6 ? warm : red, -s * 3.2, -s, s * 4.2, s * 2);
        } else {                                     // a piece: drawn in to its letter's rock along a bent path
          const to = rocks[goal[i]], e = u * u * (3 - 2 * u), dx = to.x - px[i], dy = to.y - py[i], d = Math.hypot(dx, dy) || 1, bend = Math.sin(Math.PI * u) * vx[i] * Math.min(14 * k, d * 0.5);
          const x = px[i] + dx * e - (dy / d) * bend, y = py[i] + dy * e + (dx / d) * bend, s = big[i] * (1 - 0.45 * e);
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.globalAlpha = 0.9 * Math.min(1, u * 6);
          ctx.drawImage(u > 0.7 ? hot : warm, x - s, y - s, s * 2, s * 2);
        }
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over";

      /* THE ROCKS. Each stands where its letter stood, still smouldering. As the name gives way (--out) each
         takes off for its copy in the simulation, one after another, burning harder and trailing flame, growing
         small on the way; and then it stays with that copy, flying with the rest of them for as long as the
         simulation shows them (Son, 12-21: with the convoy, not dropped into it). With no simulation to fly to,
         they fade where they stand. */
      const out = Number(head.style.getPropertyValue("--out")) || 0;
      let ax = 0, ay = 0, aw = 1, ah = 1, to = false;
      if (out > 0) {
        aim();
        const pic = sim?.querySelector<HTMLCanvasElement>("canvas.sim");
        if (pic && pic.clientWidth && swarm) { const p = pic.getBoundingClientRect(), c = canvas.getBoundingClientRect(); ax = p.left - c.left; ay = p.top - c.top; aw = p.width / pic.clientWidth; ah = p.height / pic.clientHeight; to = true; }
      }
      const ride = Math.max(3.2, 5.2 * Math.max(0.7, k)) * (1 + 0.5 * close);     // a rock's size in the convoy: larger when the view is close
      for (let i = 0; i < rocks.length; i++) {
        const q = rocks[i], grow = seg(t, q.from, q.to);
        if (grow <= 0) continue;
        const ember = 0.3 + 0.1 * Math.sin(clock * 5 + i * 1.7);                     // it never goes cold
        const cool = Math.max(ember, 1 - eIO(seg(t, q.to - 0.25, q.to - 0.25 + COOL)));
        const show = Math.min(1, grow * 4), r0 = q.r * (0.25 + 0.75 * eOut(grow));
        if (out <= 0 || !to) {
          rock(q, q.x, q.y, r0, cool, show * (to || out <= 0 ? 1 : 1 - out));
          if (out <= 0 && grow >= 1 && Math.random() < dt * 2.2) add(0, q.x + (Math.random() - 0.5) * r0, q.y - r0 * 0.4, -(14 + 30 * Math.random()) * k, -(30 + 40 * Math.random()) * k, 0.35 + 0.3 * Math.random(), (1.6 + 2 * Math.random()) * Math.max(0.6, k), 0);
          continue;
        }
        let m = mate(i);
        for (let tries = 0; tries < SW && !there[m]; tries++) m = (m + 1) % SW;       // its own copy is off the picture: the next one that is on it
        if (!there[m]) continue;
        const e = eIO(clamp01((out - q.lag * 0.5) / (1 - q.lag * 0.5))), X = ax + aims[m * 4] * aw, Y = ay + aims[m * 4 + 1] * ah;
        const dx = X - q.x, dy = Y - q.y, d = Math.hypot(dx, dy) || 1, bend = Math.sin(Math.PI * e) * q.bend * Math.min(70, d * 0.18);
        const x = q.x + dx * e - (dy / d) * bend, y = q.y + dy * e + (dx / d) * bend, r = lerp(r0, ride * (0.8 + 0.4 * (q.sx - 1) / 0.22), Math.pow(e, 0.75));
        const a = show * (e < 1 ? 1 : fade), heat = lerp(cool, 0.78 + 0.12 * Math.sin(clock * 9 + i), Math.min(1, e * 3));
        // its flame: behind it. In flight, back along the way it has come; in the convoy, back along the copy's own path
        let bx = -dx / d, by = -dy / d;
        if (e >= 1) { const wx = ax + aims[m * 4 + 2] * aw - X, wy = ay + aims[m * 4 + 3] * ah - Y, wl = Math.hypot(wx, wy); if (wl > 0.5) { bx = wx / wl; by = wy / wl; } }
        if (a > 0.05 && Math.random() < dt * (e >= 1 ? 26 : 40)) {
          const sp = (40 + 70 * Math.random()) * Math.max(0.6, k), j = (Math.random() - 0.5) * 0.7;
          add(0, x + bx * r * 0.6, y + by * r * 0.6, (bx - by * j) * sp, (by + bx * j) * sp + 60 * k * 0.3, 0.22 + 0.3 * Math.random(), Math.max(1.4, r * (0.5 + 0.5 * Math.random())), 0);
        }
        rock(q, x, y, r, heat, a);
      }
    };

    const tick = () => {
      frame = 0;
      if (!alive || !playing) return;
      const now = performance.now(), real = Math.min(0.05, (now - last) / 1000), dt = real * (Number(el.dataset.rate) || 1);
      last = now; t += dt; clock += real;
      if (built) draw(dt);
      if (t >= DONE - 0.3) name_(true);
      frame = requestAnimationFrame(tick);           // they go on turning for as long as they are on screen
    };
    /* scroll.ts speaks through two classes: `armed` (wait, unseen) and `play` (the reader has arrived) */
    const sync = () => {
      const play = el.classList.contains("play");
      if (play && !playing) {
        playing = true; last = performance.now(); count = 0;
        /* a reader coming back up finds the name already gone to rocks: there is nothing left to burn */
        t = (Number(head.style.getPropertyValue("--out")) || 0) > 0.4 ? LENGTH : 0; name_(t > 0);
        if (built) draw(0);
        if (!frame) frame = requestAnimationFrame(tick);
      } else if (!play && playing) {
        playing = false; if (frame) { cancelAnimationFrame(frame); frame = 0; }
        t = LENGTH; count = 0; name_(true); if (built) draw(0);
      }
    };

    let w0 = 0, h0 = 0;
    const seen = new MutationObserver(sync);
    const fit = new ResizeObserver(() => {
      const w = Math.round(el.clientWidth), h = Math.round(stage.clientHeight + stage.clientWidth);
      if (w === w0 && h === h0) return;
      w0 = w; h0 = h; build(); swarm = ""; if (built) draw(0);
    });
    const start = () => {
      if (!alive) return;
      el.classList.add("live");
      build();
      if (!built) { el.classList.remove("live"); return; }
      w0 = Math.round(el.clientWidth); h0 = Math.round(stage.clientHeight + stage.clientWidth);
      t = LENGTH; name_(true); draw(0);
      seen.observe(el, { attributes: true, attributeFilter: ["class"] });
      /* the pin comes and goes with the window's size (scroll.ts sets it on <html>): the canvas follows */
      pin.observe(document.documentElement, { attributes: true, attributeFilter: ["data-pin"] });
      fit.observe(el); fit.observe(stage);
      sync();
    };
    const pin = new MutationObserver(() => { build(); swarm = ""; if (built) draw(0); });
    /* the mask is drawn in the page's own type, so not before that type is there */
    (document.fonts?.ready ?? Promise.resolve()).then(start, start);
    return () => {
      alive = false; seen.disconnect(); pin.disconnect(); fit.disconnect(); if (frame) cancelAnimationFrame(frame);
      el.classList.remove("live", "named");
    };
  }, []);

  return (
    <h2 className="scene-title ast-title" id={id} ref={box} data-play data-carry data-dwell={Math.round(DONE * 1000)}>
      <span className="ast-words">{name}</span>
      <canvas ref={cv} aria-hidden />
      <span className="ast-name" aria-hidden><span>{name}</span></span>
    </h2>
  );
}
