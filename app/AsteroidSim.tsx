"use client";

import { useEffect, useRef } from "react";

/* THE ASTEROID PROJECT, RUNNING. Not a recording: this is the project's own
   Monte Carlo, computed in the reader's browser when the scene comes near,
   and drawn at the moment the scroll asks for.

   THE MODEL IS THE PROJECT'S (include/physics.h and src/gpu_montecarlo.cu
   in SonNguyen2914/cuda-asteroid-simulation): the Sun at the origin and the
   Earth on a circle, Newtonian gravity from both; one asteroid measured at
   0.9 AU moving at 33.3 km/s; every copy nudged by 10,000 km in position
   and 200 m/s in speed (one standard deviation); fourth-order Runge-Kutta,
   730 steps of half a day; a copy counts once it comes within 0.05 AU of
   Earth. Run over 100,000 copies this code gives 10.0% (the GPU run in the
   project's write-up: 9.9% of 500,000). Here it runs 3,999 copies beside
   the measured asteroid, so the share shown is that run's own figure and
   says how many copies it is.

   THE PICTURE, IN FOUR PARTS, ALL TAKEN FROM THE SCROLL:
     1  it opens on the Earth (Son, 2026-12-22: the pass is the start, not
        the whole orbit with the Sun): the view rides with the Earth, the
        0.05 AU sphere drawn round it, and the copies, already an arc
        (Son, 2026-12-13: the half year in which one dot stretches into
        that arc is not shown), come up to it;
     2  the pass: a copy turns blue the moment it is counted;
     3  the view moves back out and the year runs to its end;
     4  every copy flies to its place in a chart of starting speeds. The
        counted ones land together, which is the thing the picture is
        for: which copies come close is decided by how fast they started.

   EVERY WORD AND FIGURE ON IT IS WORKED OUT FROM THIS RUN, never typed in:
   the share, the count, whether the measured asteroid itself is counted,
   and the speed the counted copies have in common.

   Without script or with reduced motion nothing runs and the still picture
   under the canvas stays. */

const G = 6.6743e-11, M_SUN = 1.98892e30, M_EARTH = 5.97219e24, AU = 1.496e11, DAY = 86400;
const DT = 0.5 * DAY, N_STEPS = 730, CLOSE_AU = 0.05, CLOSE = CLOSE_AU * AU;
const R0_AU = 0.9, V0 = 33300;                    // the measurement: distance from the Sun, and speed in m/s
const GS = G * M_SUN, GE = G * M_EARTH;
const KEEP = 2;                                   // every 2nd step is kept for drawing: one sample a day
const S = N_STEPS / KEEP + 1;
const SHORT_H = 420;                              // a wide picture shorter than this lays its chart out for a short screen
const DAYS = (N_STEPS * DT) / DAY;                // 365
const Q = 20000;                                  // positions are stored as 1/20000 AU (7,480 km)
const N = 4000;                                   // the same run on every screen, so every reader sees the same share

// the view
const SPAN_WIDE = 2.9, SPAN_CLOSE = 0.42;         // how many AU the picture is across
const EL_WIDE = 0.56, EL_CLOSE = 0.82;            // how far above the plane the eye is (radians)
const PERSP = 1.5;                                // the eye's distance, in picture widths: lower is a stronger perspective

// the colours: a copy, a counted copy, and the pale ink of the labels
const AMBER = "255,196,128", BLUE = "150,226,255", INK = "206,218,244";

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const span = (p: number, a: number, b: number) => clamp01((p - a) / (b - a));
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const fmt = (v: number) => v.toLocaleString("en-US");

/** a seeded generator: uniform numbers, and normal deviates from them, so every reader sees the same run */
function seeded(seed: number) {
  let a = seed >>> 0, spare: number | null = null;
  const u = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const normal = () => {
    if (spare !== null) { const s = spare; spare = null; return s; }
    let x = 0, y = 0, r = 0;
    do { x = 2 * u() - 1; y = 2 * u() - 1; r = x * x + y * y; } while (r >= 1 || r === 0);
    const m = Math.sqrt(-2 * Math.log(r) / r);
    spare = y * m;
    return x * m;
  };
  return { u, normal };
}

type Run = {
  n: number;
  /** where every copy is on every day, in 1/20000 AU */ x: Int16Array; y: Int16Array; z: Int16Array;
  /** where the Earth is on every day, in AU */ ex: Float32Array; ey: Float32Array;
  /** the day a copy first comes within the line, or -1 */ first: Int16Array;
  /** how many copies have been counted by each day */ soFar: Uint16Array;
  /** how much faster than measured each copy started, in m/s */ dv: Float32Array;
  /** when the pass begins and ends, as fractions of the year */ passA: number; passB: number;
};

/** The whole run, a slice of copies at a time so the page never stalls. Copy 0 is the measured asteroid itself. */
function compute(n: number, done: (r: Run) => void, alive: () => boolean) {
  const run: Run = { n, x: new Int16Array(n * S), y: new Int16Array(n * S), z: new Int16Array(n * S), ex: new Float32Array(S), ey: new Float32Array(S),
    first: new Int16Array(n).fill(-1), soFar: new Uint16Array(S), dv: new Float32Array(n), passA: 0.5, passB: 0.7 };
  const nrm = seeded(42).normal;
  let i = 0;
  const slice = () => {
    if (!alive()) return;
    const end = Math.min(n, i + 250);
    for (; i < end; i++) {
      const k = i === 0 ? 0 : 1;                  // copy 0 is not nudged
      let x = R0_AU * AU + k * 1e7 * nrm(), y = k * 1e7 * nrm(), z = k * 1e7 * nrm();
      let vx = k * 200 * nrm(), vy = V0 + k * 200 * nrm(), vz = k * 200 * nrm();
      run.dv[i] = Math.sqrt(vx * vx + vy * vy + vz * vz) - V0;
      let ex = AU, ey = 0, ez = 0, evx = 0, evy = 29784, evz = 0;
      let ax = 0, ay = 0, az = 0;
      const acc = (px: number, py: number, pz: number) => {
        const r = Math.sqrt(px * px + py * py + pz * pz), a = -GS / (r * r * r);
        const dx = px - ex, dy = py - ey, dz = pz - ez, re = Math.sqrt(dx * dx + dy * dy + dz * dz), b = -GE / (re * re * re);
        ax = a * px + b * dx; ay = a * py + b * dy; az = a * pz + b * dz;
      };
      const o = i * S;
      run.x[o] = Math.round(x / AU * Q); run.y[o] = Math.round(y / AU * Q); run.z[o] = Math.round(z / AU * Q);
      if (i === 0) { run.ex[0] = ex / AU; run.ey[0] = ey / AU; }
      for (let s = 1; s <= N_STEPS; s++) {
        acc(x, y, z); const a1x = ax, a1y = ay, a1z = az;
        const k2x = vx + 0.5 * DT * a1x, k2y = vy + 0.5 * DT * a1y, k2z = vz + 0.5 * DT * a1z;
        acc(x + 0.5 * DT * vx, y + 0.5 * DT * vy, z + 0.5 * DT * vz); const a2x = ax, a2y = ay, a2z = az;
        const k3x = vx + 0.5 * DT * a2x, k3y = vy + 0.5 * DT * a2y, k3z = vz + 0.5 * DT * a2z;
        acc(x + 0.5 * DT * k2x, y + 0.5 * DT * k2y, z + 0.5 * DT * k2z); const a3x = ax, a3y = ay, a3z = az;
        const k4x = vx + DT * a3x, k4y = vy + DT * a3y, k4z = vz + DT * a3z;
        acc(x + DT * k3x, y + DT * k3y, z + DT * k3z);
        x += DT / 6 * (vx + 2 * k2x + 2 * k3x + k4x); y += DT / 6 * (vy + 2 * k2y + 2 * k3y + k4y); z += DT / 6 * (vz + 2 * k2z + 2 * k3z + k4z);
        vx += DT / 6 * (a1x + 2 * a2x + 2 * a3x + ax); vy += DT / 6 * (a1y + 2 * a2y + 2 * a3y + ay); vz += DT / 6 * (a1z + 2 * a2z + 2 * a3z + az);
        // the Earth: one Euler step on its circle, from its old position, as the project does
        const re = Math.sqrt(ex * ex + ey * ey + ez * ez), ae = -GS / (re * re * re), ox = ex, oy = ey, oz = ez;
        ex += DT * evx; ey += DT * evy; ez += DT * evz; evx += DT * ae * ox; evy += DT * ae * oy; evz += DT * ae * oz;
        const dx = x - ex, dy = y - ey, dz = z - ez;
        const k2 = Math.ceil(s / KEEP);
        if (run.first[i] < 0 && dx * dx + dy * dy + dz * dz < CLOSE * CLOSE) run.first[i] = k2;
        if (s % KEEP === 0) {
          const at = o + s / KEEP;
          run.x[at] = Math.round(x / AU * Q); run.y[at] = Math.round(y / AU * Q); run.z[at] = Math.round(z / AU * Q);
          if (i === 0) { run.ex[s / KEEP] = ex / AU; run.ey[s / KEEP] = ey / AU; }
        }
      }
    }
    if (i < n) { setTimeout(slice, 0); return; }
    for (let c = 1; c < n; c++) if (run.first[c] >= 0) run.soFar[run.first[c]]++;      // copy 0 is the measurement, not a copy
    for (let s = 1; s < S; s++) run.soFar[s] += run.soFar[s - 1];
    const total = run.soFar[S - 1];
    if (total) {                                  // the pass: from the first 8% of the copies that come close to the last 2%
      let a = 0, b = S - 1;
      while (a < S - 1 && run.soFar[a] < total * 0.08) a++;
      while (b > a && run.soFar[b - 1] >= total * 0.98) b--;
      run.passA = a / (S - 1); run.passB = b / (S - 1);
    }
    done(run);
  };
  setTimeout(slice, 0);
}

/** a soft round light, drawn once and stamped for every copy seen close */
function sprite(rgb: string): HTMLCanvasElement {
  const c = document.createElement("canvas"); c.width = c.height = 48;
  const g = c.getContext("2d");
  if (g) {
    const r = g.createRadialGradient(24, 24, 0, 24, 24, 24);
    r.addColorStop(0, `rgba(${rgb},1)`); r.addColorStop(0.18, `rgba(${rgb},0.85)`); r.addColorStop(0.45, `rgba(${rgb},0.22)`); r.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = r; g.fillRect(0, 0, 48, 48);
  }
  return c;
}

export default function AsteroidSim() {
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const hud = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const cv = canvas.current, host = cv?.parentElement, box = hud.current;
    const ctx = cv?.getContext("2d");
    const dayEl = box?.querySelector<HTMLElement>(".sim-day"), sayEl = box?.querySelector<HTMLElement>(".sim-say");
    const figEl = box?.querySelector<HTMLElement>(".sim-fig"), labEl = box?.querySelector<HTMLElement>(".sim-lab");
    if (!cv || !host || !ctx || !box || !dayEl || !sayEl || !figEl || !labEl || typeof IntersectionObserver === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let run: Run | null = null, alive = true, target = 0, cur = 0, loop = 0, W = 0, H = 0, dpr = 1;
    /* the days the scroll covers: a little before the pass, the pass itself slowly, then on to the year's end */
    let lead = 0.45, from = 0.5, over = 0.66, thMid = 0, turn = 0;
    const when = (q: number) => (q < 0.14 ? lerp(lead, from, q / 0.14) : q < 0.58 ? lerp(from, over, (q - 0.14) / 0.44) : lerp(over, 1, span(q, 0.58, 0.74)));
    // what this run says, worked out once
    let total = 0, copies = N - 1, says: string[] = ["", "", "", ""];
    // the chart: every copy's place in it, and when it sets off
    const slotX = new Float32Array(N), slotY = new Float32Array(N), delay = new Float32Array(N), jit = new Float32Array(N);
    let pitch = 4, bin = 3, chartL = 0, chartR = 0, chartBase = 0, dom = 600, tagX = 0, tagY = 0;
    const hx = new Float32Array(N), hy = new Float32Array(N), state = new Uint8Array(N);   // 0 not drawn, 1 a copy, 2 counted, 3 inside the sphere now
    const font = getComputedStyle(dayEl).fontFamily || "ui-monospace, monospace";
    const glowA = sprite(AMBER), glowB = sprite(BLUE), glowW = sprite("236,246,255");
    const stars = (() => { const r = seeded(7).u; return Array.from({ length: 260 }, () => ({ u: r(), v: r(), a: 0.18 + r() * 0.6, r: 0.6 + r() * 1.1, far: r() < 0.6 })); })();
    { const r = seeded(11).u; for (let i = 0; i < N; i++) jit[i] = r(); }

    // ── the eye ──────────────────────────────────────────────────────
    let PX = 0, PY = 0, PS = 0;                    // the last point put on the picture: where, and how many px an AU is there
    let tx = 0, ty = 0, cs = 1, sn = 0, se = 1, ce = 0, D = 1, F = 1, cy0 = 0;
    const put = (x: number, y: number, z: number) => {
      const dx = x - tx, dy = y - ty, xr = dx * cs - dy * sn, yr = dx * sn + dy * cs;
      const w = D + yr * ce - z * se;              // how far in front of the eye
      if (w < D * 0.18) { PS = 0; return; }
      PS = F / w; PX = W / 2 + xr * PS; PY = cy0 - (yr * se + z * ce) * PS;
    };

    /* THE CHART: a column of dots for every few m/s of starting speed. The pitch is the largest at which the
       tallest column still fits, so the same 3,999 dots fill a phone and a wide screen alike. Within a column
       the counted copies sit at the foot. */
    const place = () => {
      const R = run; if (!R) return;
      /* SHORT: a wide picture under 420 px tall (a phone on its side, a very short window). The words (top left),
         the count and the note (foot) take most of that height, so the chart keeps to the right of the words and
         ends above the count: narrower, right of centre, its foot at half height, its second caption left out. */
      const narrow = W < 700, short = !narrow && H < SHORT_H;
      const width = short ? W * 0.58 : Math.min(W * (narrow ? 0.9 : 0.78), 1240), top = H * (narrow ? 0.12 : short ? 0.1 : 0.25);
      /* the wide chart's axis words end 28 px under its foot and the count's figure starts about 125 px above the
         picture's foot: under 590 px of picture the two met at the left end, so there the foot keeps 165 px clear */
      chartBase = narrow ? H * 0.84 : short ? H * 0.52 : Math.min(H * 0.72, H - 165); bin = narrow ? 2 : 3;
      let bins = 1, counts = new Uint16Array(1);
      const at = (i: number) => Math.max(0, Math.min(bins - 1, Math.round((R.dv[i] / dom * 0.5 + 0.5) * (bins - 1))));
      for (pitch = 8; pitch > 1.5; pitch -= 0.25) {
        bins = Math.max(8, Math.floor(width / pitch / bin)); counts = new Uint16Array(bins);
        let most = 0;
        for (let i = 1; i < R.n; i++) most = Math.max(most, ++counts[at(i)]);
        if (Math.ceil(most / bin) * pitch <= chartBase - top) break;
      }
      chartL = (short ? W * 0.65 : W / 2) - bins * bin * pitch / 2; chartR = chartL + bins * bin * pitch;
      const filled = new Uint16Array(bins);
      for (const pass of [1, 0]) {
        for (let i = 1; i < R.n; i++) {
          if ((R.first[i] >= 0 ? 1 : 0) !== pass) continue;
          const b = at(i), k = filled[b]++;
          slotX[i] = chartL + (b * bin + (k % bin) + 0.5) * pitch; slotY[i] = chartBase - (Math.floor(k / bin) + 0.5) * pitch;
          delay[i] = 0.5 * (b / bins) + 0.1 * jit[i];
        }
        if (pass) {                                // the words for the counted copies go to the left of them, level with the middle of their stack
          let peak = 0, low = 0;
          for (let b = 0; b < bins; b++) peak = Math.max(peak, filled[b]);
          while (low < bins - 1 && filled[low] < peak * 0.25) low++;
          tagX = chartL + low * bin * pitch - 8; tagY = chartBase - Math.ceil(peak / bin) * pitch * 0.6;
        }
      }
    };

    const size = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = Math.max(1, cv.clientWidth); H = Math.max(1, cv.clientHeight);     // its laid-out size, whatever the scene is scaling it to
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      place();
    };

    const draw = (q: number) => {
      const R = run; if (!R) return;
      const t = when(q), f = t * (S - 1), s0 = Math.min(S - 2, Math.floor(f)), fr = f - s0;
      const near = 1 - ease(span(q, 0.56, 0.72));   // 1: on the Earth, where it starts (Son, 12-22: the pass is the start, not the whole orbit). 0: the whole orbit
      const sort = span(q, 0.75, 0.95), dim = 1 - 0.88 * ease(span(q, 0.71, 0.82));
      const narrow = W < 700, short = !narrow && H < SHORT_H;
      const exN = lerp(R.ex[s0], R.ex[s0 + 1], fr), eyN = lerp(R.ey[s0], R.ey[s0 + 1], fr);

      // THE EYE: over the Sun for the whole orbit, turned so the pass happens at the front; then riding with the Earth
      let thE = Math.atan2(eyN, exN); thE += 2 * Math.PI * Math.round((2 * Math.PI * t - thE) / (2 * Math.PI));
      const yaw = -Math.PI / 2 - lerp(thMid + 0.3 * (thE - thMid), thE + turn, near);
      const el = lerp(EL_WIDE, EL_CLOSE, near), across = Math.exp(lerp(Math.log(SPAN_WIDE), Math.log(narrow ? SPAN_CLOSE * 0.78 : SPAN_CLOSE), near));
      /* the point looked at moves from the Sun to the Earth in step with the zoom, so the Earth crosses the
         picture at an even pace and is never pushed off it half way */
      const hold = 1 - (1 - near) * (across / SPAN_WIDE);
      tx = hold * exN; ty = hold * eyN; cs = Math.cos(yaw); sn = Math.sin(yaw); se = Math.sin(el); ce = Math.cos(el);
      const scale = Math.min(W / across, H / (across * se * 0.74));
      D = PERSP * across; F = scale * D; cy0 = H * lerp(0.45, narrow ? 0.44 : 0.47, near);

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1; ctx.setLineDash([]);
      const sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, "#04050c"); sky.addColorStop(0.6, "#070916"); sky.addColorStop(1, "#060610");
      ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
      // stars: two depths, the nearer ones slide faster as the eye turns
      const few = Math.max(90, Math.min(stars.length, Math.round(W * H / 4600)));      // fewer on a small picture
      for (let k = 0; k < few; k++) {
        const st = stars[k];
        const slide = yaw * (st.far ? 70 : 170), x = (((st.u * W + slide) % W) + W) % W;
        ctx.fillStyle = `rgba(${INK},${(st.a * (0.45 + 0.55 * dim)).toFixed(2)})`; ctx.fillRect(x, st.v * H, st.r, st.r);
      }

      // the Earth's path and the measured asteroid's: bright where it has been, faint where it is going
      const path = (x: (s: number) => number, y: (s: number) => number, rgb: string, a: number) => {
        ctx.lineWidth = 1;
        for (const [a0, a1, alpha] of [[0, s0 + 1, a], [s0 + 1, S - 1, a * 0.34]] as const) {
          ctx.strokeStyle = `rgba(${rgb},${(alpha * dim).toFixed(3)})`; ctx.beginPath();
          let pen = false;
          for (let s = a0; s <= a1; s += 2) { put(x(s), y(s), 0); if (!PS) { pen = false; continue; } if (pen) ctx.lineTo(PX, PY); else { ctx.moveTo(PX, PY); pen = true; } }
          ctx.stroke();
        }
      };
      path((s) => R.ex[s], (s) => R.ey[s], "132,170,255", 0.42);
      path((s) => R.x[s] / Q, (s) => R.y[s] / Q, AMBER, 0.34);

      // the Sun
      put(0, 0, 0);
      const sunX = PX, sunY = PY;
      if (PS) {
        const r = Math.max(34, 0.2 * PS), g = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, r);
        g.addColorStop(0, `rgba(255,246,222,${dim.toFixed(2)})`); g.addColorStop(0.07, `rgba(255,220,138,${(0.95 * dim).toFixed(2)})`);
        g.addColorStop(0.24, `rgba(255,170,64,${(0.2 * dim).toFixed(2)})`); g.addColorStop(1, "rgba(255,170,64,0)");
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(sunX, sunY, r, 0, Math.PI * 2); ctx.fill();
      }

      // the Earth, and the sphere 0.05 AU round it
      put(exN, eyN, 0);
      const eX = PX, eY = PY, eS = PS, ball = CLOSE_AU * eS;
      if (eS && ball > 4) {
        const g = ctx.createRadialGradient(eX, eY, 0, eX, eY, ball);
        g.addColorStop(0, `rgba(96,150,255,${(0.04 * dim).toFixed(3)})`); g.addColorStop(0.8, `rgba(96,150,255,${(0.09 * dim).toFixed(3)})`); g.addColorStop(1, `rgba(120,176,255,${(0.16 * dim).toFixed(3)})`);
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(eX, eY, ball, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = `rgba(150,200,255,${(0.62 * dim).toFixed(3)})`; ctx.lineWidth = 1; ctx.stroke();
        if (ball > 40) {                           // its waist, lying in the plane, so it reads as a sphere and not a ring
          ctx.setLineDash([2, 5]); ctx.strokeStyle = `rgba(150,200,255,${(0.34 * dim * near).toFixed(3)})`; ctx.beginPath();
          for (let k = 0; k <= 72; k++) { const a = (k / 72) * Math.PI * 2; put(exN + CLOSE_AU * Math.cos(a), eyN + CLOSE_AU * Math.sin(a), 0); if (k) ctx.lineTo(PX, PY); else ctx.moveTo(PX, PY); }
          ctx.stroke(); ctx.setLineDash([]);
        }
      }
      if (eS) {                                    // the planet itself: lit from the Sun's side
        const r = lerp(3.4, 7, near), lx = sunX - eX, ly = sunY - eY, ll = Math.hypot(lx, ly) || 1;
        const g = ctx.createRadialGradient(eX + lx / ll * r * 0.45, eY + ly / ll * r * 0.45, 0, eX, eY, r);
        g.addColorStop(0, "#d6ebff"); g.addColorStop(0.5, "#4f8ff0"); g.addColorStop(1, "#102a66");
        ctx.globalAlpha = 0.35 + 0.65 * dim; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(eX, eY, r, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
      }

      // THE COPIES. Where each one is, and whether it has been counted
      const day = Math.round(f), wake = Math.max(0, s0 - 4), wex = R.ex[wake], wey = R.ey[wake];
      const trail = near > 0.3 && sort === 0 ? (near - 0.3) / 0.7 : 0;
      ctx.globalCompositeOperation = "lighter";
      const tailA = trail ? new Path2D() : null, tailB = trail ? new Path2D() : null;
      for (let i = 1; i < R.n; i++) {
        const o = i * S + s0, wx = lerp(R.x[o], R.x[o + 1], fr) / Q, wy = lerp(R.y[o], R.y[o + 1], fr) / Q, wz = lerp(R.z[o], R.z[o + 1], fr) / Q;
        put(wx, wy, wz);
        if (!PS || (!sort && (PX < -30 || PX > W + 30 || PY < -30 || PY > H + 30))) { state[i] = 0; continue; }
        hx[i] = PX; hy[i] = PY;
        const dx = wx - exN, dy = wy - eyN, counted = R.first[i] >= 0 && R.first[i] <= day;
        state[i] = dx * dx + dy * dy + wz * wz < CLOSE_AU * CLOSE_AU ? 3 : counted ? 2 : 1;
        if (tailA && tailB) {
          /* its wake, as the Earth sees it: where it was four days ago measured from where the Earth was then.
             So the lines show the way each copy is moving through the sphere. */
          const w = i * S + wake, tail = state[i] > 1 ? tailB : tailA;
          put(exN + R.x[w] / Q - wex, eyN + R.y[w] / Q - wey, R.z[w] / Q);
          if (PS) { tail.moveTo(PX, PY); tail.lineTo(hx[i], hy[i]); }
        }
      }
      /* THE NAME'S ROCKS RIDE WITH THESE COPIES (app/AsteroidTitle.tsx): the measured asteroid first, then 31
         copies spread through the run. For each: where it is, and where it was four days ago (as the Earth sees
         it once the view rides with the Earth), so a rock knows which way it is flying. Before them: how much of
         the rocks should show (they go as the chart begins) and how close the view is. */
      {
        let v = `${(1 - ease(span(q, 0.7, 0.77))).toFixed(2)}|${near.toFixed(2)}|`;
        const rel = near > 0.3;
        for (let m = 0; m < 32; m++) {
          const i = m === 0 ? 0 : 1 + Math.floor(((m - 1) * (R.n - 2)) / 30), o = i * S + s0, w = i * S + wake;
          put(lerp(R.x[o], R.x[o + 1], fr) / Q, lerp(R.y[o], R.y[o + 1], fr) / Q, lerp(R.z[o], R.z[o + 1], fr) / Q);
          if (!PS || PX < -40 || PX > W + 40 || PY < -40 || PY > H + 40) { v += ";"; continue; }
          const x = PX, y = PY;
          if (rel) put(exN + R.x[w] / Q - wex, eyN + R.y[w] / Q - wey, R.z[w] / Q); else put(R.x[w] / Q, R.y[w] / Q, R.z[w] / Q);
          v += `${x.toFixed(0)},${y.toFixed(0)},${(PS ? PX : x).toFixed(0)},${(PS ? PY : y).toFixed(0)};`;
        }
        if (host.dataset.swarm !== v) host.dataset.swarm = v;
      }
      if (tailA && tailB) {
        ctx.lineWidth = 1;
        ctx.strokeStyle = `rgba(${AMBER},${(0.1 * trail).toFixed(3)})`; ctx.stroke(tailA);
        ctx.strokeStyle = `rgba(${BLUE},${(0.16 * trail).toFixed(3)})`; ctx.stroke(tailB);
      }

      if (!sort) {
        // far off, a copy is a speck and the arc glows where they crowd; close, each is a small light
        /* a copy's size goes with the picture's width: the same 3,999 on a phone cover a thirteenth of the
           area, and at a desktop's size they would run together into one white band */
        const room = Math.max(0.27, Math.min(1, W / 1440)), rad = lerp(Math.max(0.7, Math.sqrt(room)), Math.max(1.25, 4.6 * room), near);
        for (const kind of [1, 2, 3]) {
          const big = kind === 3 ? rad * 1.7 : kind === 2 ? rad * 1.15 : rad;
          if (big < 2) {
            ctx.fillStyle = kind === 1 ? `rgba(${AMBER},${narrow ? 0.6 : 0.78})` : `rgba(${BLUE},0.95)`;
            const d = big * 1.6;
            for (let i = 1; i < R.n; i++) if (state[i] === kind) ctx.fillRect(hx[i] - d / 2, hy[i] - d / 2, d, d);
          } else {
            const img = kind === 1 ? glowA : kind === 2 ? glowB : glowW;
            ctx.globalAlpha = kind === 1 ? 0.8 : 1;
            for (let i = 1; i < R.n; i++) if (state[i] === kind) ctx.drawImage(img, hx[i] - big, hy[i] - big, big * 2, big * 2);
            ctx.globalAlpha = 1;
          }
        }
      }
      ctx.globalCompositeOperation = "source-over";

      // the measured asteroid itself, and the few words the picture needs
      const label = (text: string, x: number, y: number, a: number, align: CanvasTextAlign = "left", rgb = INK) => {
        if (a <= 0.02) return;
        ctx.font = `13px ${font}`; ctx.textBaseline = "middle"; ctx.textAlign = align;
        ctx.fillStyle = `rgba(${rgb},${a.toFixed(2)})`; ctx.fillText(text, x, y);
      };
      const mx = lerp(R.x[s0], R.x[s0 + 1], fr) / Q, my = lerp(R.y[s0], R.y[s0 + 1], fr) / Q;
      put(mx, my, 0);
      const calm = (1 - sort) * dim;
      let markY = NaN;                               // where the measured asteroid is drawn, for the Earth's name to keep clear of its arc
      if (PS && PX > -20 && PX < W + 20 && PY > -20 && PY < H + 20 && calm > 0.05) {
        ctx.strokeStyle = `rgba(255,255,255,${(0.7 * calm).toFixed(2)})`; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(PX, PY, 7, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = `rgba(255,255,255,${calm.toFixed(2)})`; ctx.beginPath(); ctx.arc(PX, PY, 2.4, 0, Math.PI * 2); ctx.fill();
        /* its name stands clear of the crowd it travels in: up a short line, on a patch of the sky's dark */
        const mX = PX, mY = PY, up = mY > 90 ? -1 : 1, tY = mY + up * 46;
        markY = mY;
        ctx.font = `13px ${font}`;
        const tw = ctx.measureText("as measured").width + 16, tX = Math.max(8, Math.min(W - tw - 8, mX - tw / 2));
        /* on a short picture the page's words and count fill the left column from top to foot (17rem and its margin):
           the name fades while it would stand behind them, and comes up as the asteroid clears the column */
        const free = short ? Math.max(0, Math.min(1, (tX - 300) / 24)) : 1;
        ctx.strokeStyle = `rgba(255,255,255,${(0.6 * calm * free).toFixed(2)})`; ctx.beginPath(); ctx.moveTo(mX, mY + up * 8); ctx.lineTo(mX, tY - up * 11); ctx.stroke();
        ctx.fillStyle = `rgba(5,6,14,${(0.82 * calm * free).toFixed(2)})`; ctx.fillRect(tX, tY - 11, tw, 22);
        if (free > 0.02) label("as measured", tX + 8, tY + 0.5, 0.92 * calm * free, "left", "255,255,255");
      }
      if (eS) {
        if (ball > 60) {
          label("Earth", eX + 13, eY + 1, 0.8 * calm);
          label(`${CLOSE_AU} AU · ${(CLOSE / 1e9).toFixed(2)} million km`, eX, eY - ball - 14, 0.72 * calm * near, "center");
        } else if (eX < W - 70) label("Earth", eX + Math.max(ball, 6) + 9, eY, 0.74 * calm);
        else {
          /* no room beside it at the picture's right edge: under it, or over it when the arc is under (to its left the name sat on the arc) */
          const side = markY >= eY ? -1 : 1;
          label("Earth", Math.min(W - 8, eX + 22), eY + side * (Math.max(ball, 6) + 15), 0.74 * calm, "right");
        }
        if (near < 0.5) label("Sun", sunX + 20, sunY + 20, 0.7 * calm * (1 - near * 2));
      }

      // THE CHART. Each copy leaves the arc for its column, the slow ones first
      if (sort) {
        const show = ease(span(sort, 0, 0.3)), rest = pitch * 0.4;
        ctx.strokeStyle = `rgba(${INK},${(0.3 * show).toFixed(2)})`; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(chartL, chartBase + 0.5); ctx.lineTo(chartR, chartBase + 0.5); ctx.stroke();
        const unit = (chartR - chartL - bin * pitch) / (2 * dom), zero = (chartL + chartR) / 2, step = narrow || short ? 400 : 200;
        for (let v = -Math.floor(dom / step) * step; v <= dom; v += step) {
          const x = zero + v * unit;
          ctx.beginPath(); ctx.moveTo(x, chartBase + 1); ctx.lineTo(x, chartBase + 7); ctx.stroke();
          label(v ? `${v > 0 ? "+" : "−"}${Math.abs(v)}${Math.abs(v) + step > dom ? " m/s" : ""}` : "measured", x, chartBase + 20, 0.78 * show, "center");
        }
        if (!narrow && !short && (W >= 780 || H >= 590)) label(`starting speed, against the measured ${(V0 / 1000).toFixed(1)} km/s`, zero, chartBase + 44, 0.6 * show, "center");
        for (const on of [0, 1]) {
          ctx.fillStyle = on ? `rgb(${BLUE})` : `rgba(${AMBER},0.6)`; ctx.beginPath();
          for (let i = 1; i < R.n; i++) {
            if ((R.first[i] >= 0 ? 1 : 0) !== on) continue;
            const u = ease(span(sort, delay[i] * 0.55, delay[i] * 0.55 + 0.45));
            let x = slotX[i], y = slotY[i], r = rest;
            if (u < 1) {
              if (!state[i]) continue;
              const lift = Math.sin(Math.PI * u) * (40 + 90 * jit[i]);
              x = lerp(hx[i], slotX[i], u); y = lerp(hy[i], slotY[i], u) - lift; r = lerp(1, rest, u);
            }
            ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, Math.PI * 2);
          }
          ctx.fill();
        }
        const told = ease(span(sort, 0.78, 1));
        if (total && told > 0) {
          ctx.font = `13px ${font}`;
          const long = `${fmt(total)} came within ${CLOSE_AU} AU`, words = !narrow && !short && tagX - ctx.measureText(long).width > 12 ? long : `${fmt(total)} counted`;
          label(words, tagX - 16, tagY, told, "right", BLUE);
          ctx.strokeStyle = `rgba(${BLUE},${(0.7 * told).toFixed(2)})`; ctx.beginPath(); ctx.moveTo(tagX - 10, tagY + 0.5); ctx.lineTo(tagX + 4, tagY + 0.5); ctx.stroke();
        }
      }

      /* the words that sit on the picture (top left, bottom left) get a patch of the sky's own dark under them,
         so a crowd of copies passing behind never costs them their contrast */
      if (!narrow) {
        for (const [x, y, r, a] of [[0, H, Math.min(W * 0.42, 560), 0.86], [0, 0, Math.min(W * 0.4, 520), 0.7]] as const) {
          const g = ctx.createRadialGradient(x, y, 0, x, y, r);
          g.addColorStop(0, `rgba(5,6,14,${a})`); g.addColorStop(0.55, `rgba(5,6,14,${(a * 0.62).toFixed(2)})`); g.addColorStop(1, "rgba(5,6,14,0)");
          ctx.fillStyle = g; ctx.fillRect(x, y ? H - r : 0, r, r);
        }
      }

      // the year along the foot of the picture: the pass marked on it, and today
      const y1 = H - 1.5;
      ctx.fillStyle = `rgba(${INK},0.14)`; ctx.fillRect(0, y1, W, 1.5);
      ctx.fillStyle = `rgba(${BLUE},0.4)`; ctx.fillRect(R.passA * W, y1, (R.passB - R.passA) * W, 1.5);
      ctx.fillStyle = "#fff"; ctx.fillRect(t * W - 1, y1 - 4, 2, 5.5);

      // the words beside it
      const close = R.soFar[Math.min(S - 1, day)];
      const act = sort > 0.02 ? 3 : q < 0.15 ? 0 : q < 0.6 ? 1 : 2;
      const set = (el: HTMLElement, text: string) => { if (el.textContent !== text) el.textContent = text; };
      set(dayEl, `Day ${Math.round(t * DAYS)} of ${DAYS}`);
      set(sayEl, says[act]);
      set(figEl, `${(100 * close / copies).toFixed(1)}%`);
      set(labEl, `${fmt(close)} of ${fmt(copies)} copies have passed within ${CLOSE_AU} AU of Earth`);
    };

    const tick = () => {
      loop = 0;
      cur += (target - cur) * 0.16;
      if (Math.abs(target - cur) < 0.0004) cur = target;
      draw(cur);
      if (cur !== target && alive) loop = requestAnimationFrame(tick);
    };
    const ask = () => { if (!loop && alive && run) loop = requestAnimationFrame(tick); };
    const onProgress = (e: Event) => { target = clamp01((e as CustomEvent<number>).detail); ask(); };
    host.addEventListener("scene-progress", onProgress);
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(() => { size(); if (run) draw(cur); });
    ro?.observe(cv);
    size();
    // run it only when the scene is near
    const io = new IntersectionObserver((es) => {
      if (!es.some((e) => e.isIntersecting)) return;
      io.disconnect();
      compute(N, (r) => {
        run = r;
        from = Math.max(0, r.passA - 0.004); over = Math.min(0.96, r.passB + 0.03); lead = Math.max(0, from - 18 / DAYS);
        const m = Math.round(((from + over) / 2) * (S - 1));
        thMid = Math.atan2(r.ey[m], r.ex[m]); thMid += 2 * Math.PI * Math.round((2 * Math.PI * (m / (S - 1)) - thMid) / (2 * Math.PI));
        /* close in, the picture is turned so the arc lies level across it: its long axis there, from the copies
           within a third of an AU of the Earth in the middle of the pass */
        { let sxx = 0, sxy = 0, syy = 0;
          const c0 = Math.cos(-Math.PI / 2 - thMid), s0 = Math.sin(-Math.PI / 2 - thMid);
          for (let i = 1; i < r.n; i++) {
            const dx = r.x[i * S + m] / Q - r.ex[m], dy = r.y[i * S + m] / Q - r.ey[m];
            if (dx * dx + dy * dy > 0.1) continue;
            const xr = dx * c0 - dy * s0, yr = dx * s0 + dy * c0;
            sxx += xr * xr; sxy += xr * yr; syy += yr * yr;
          }
          turn = 0.5 * Math.atan2(2 * sxy, sxx - syy); }
        // what the run says
        copies = r.n - 1; total = r.soFar[S - 1];
        let far = 0, slowest = Infinity;
        for (let i = 1; i < r.n; i++) { far = Math.max(far, Math.abs(r.dv[i])); if (r.first[i] >= 0) slowest = Math.min(slowest, -r.dv[i]); }
        dom = Math.max(400, Math.ceil(far / 100) * 100);
        const share = `${(100 * total / copies).toFixed(1)}%`, floor = Math.floor(slowest / 10) * 10;
        says = [
          `One asteroid, simulated ${fmt(copies)} times. Each copy starts a little differently, and by now they have spread into an arc.`,
          `The arc sweeps past the Earth. A copy is counted the moment it comes inside the sphere, ${CLOSE_AU} AU out.`,
          r.first[0] >= 0 ? `As measured, the asteroid passes inside the sphere. So do ${share} of the copies.` : `As measured, the asteroid stays outside the sphere. ${share} of the copies do not.`,
          total && floor > 0 ? `Every copy, sorted by its starting speed. Each counted one started at least ${floor} m/s slower than measured.` : "Every copy, sorted by its starting speed, with the counted ones marked.",
        ];
        cur = target; size(); draw(cur); cv.classList.add("on"); box.hidden = false; host.dataset.ready = "";
      }, () => alive);
    }, { rootMargin: "150% 0px 150% 0px" });
    io.observe(host);
    return () => { alive = false; io.disconnect(); ro?.disconnect(); host.removeEventListener("scene-progress", onProgress); if (loop) cancelAnimationFrame(loop); cv.classList.remove("on"); box.hidden = true; delete host.dataset.ready; delete host.dataset.swarm; };
  }, []);

  return (
    <>
      <canvas ref={canvas} className="sim" aria-hidden />
      <div ref={hud} className="sim-hud" hidden>
        <p className="sim-step"><span className="sim-day" /><span className="sim-say" /></p>
        <p className="sim-tally"><b className="sim-fig" /><span className="sim-lab" /></p>
        <p className="sim-note">The project&rsquo;s own model, run live in your browser. The GPU version runs a million copies.</p>
      </div>
    </>
  );
}
