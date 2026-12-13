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

   Without script or with reduced motion nothing runs and the still picture
   under the canvas stays. */

const G = 6.6743e-11, M_SUN = 1.98892e30, M_EARTH = 5.97219e24, AU = 1.496e11, DAY = 86400;
const DT = 0.5 * DAY, N_STEPS = 730, CLOSE = 0.05 * AU;
const GS = G * M_SUN, GE = G * M_EARTH;
const KEEP = 2;                                   // every 2nd step is kept for drawing: one sample a day
const S = N_STEPS / KEEP + 1;
const Q = 20000;                                  // positions are stored as 1/20000 AU (7,480 km)
const TILT = 0.58;                                // the plane is seen from above and to one side

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const span = (p: number, a: number, b: number) => clamp01((p - a) / (b - a));
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** a seeded normal deviate, so every reader sees the same run */
function normal(seed: number) {
  let a = seed >>> 0, spare: number | null = null;
  const u = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  return () => {
    if (spare !== null) { const s = spare; spare = null; return s; }
    let x = 0, y = 0, r = 0;
    do { x = 2 * u() - 1; y = 2 * u() - 1; r = x * x + y * y; } while (r >= 1 || r === 0);
    const m = Math.sqrt(-2 * Math.log(r) / r);
    spare = y * m;
    return x * m;
  };
}

type Run = { n: number; x: Int16Array; y: Int16Array; ex: Float32Array; ey: Float32Array; first: Int16Array; soFar: Uint16Array;
  /** when the pass begins and ends, as fractions of the year */ passA: number; passB: number };

/** The whole run, a slice of copies at a time so the page never stalls. Copy 0 is the measured asteroid itself. */
function compute(n: number, done: (r: Run) => void, alive: () => boolean) {
  const run: Run = { n, x: new Int16Array(n * S), y: new Int16Array(n * S), ex: new Float32Array(S), ey: new Float32Array(S), first: new Int16Array(n).fill(-1), soFar: new Uint16Array(S), passA: 0.5, passB: 0.7 };
  const nrm = normal(42);
  let i = 0;
  const slice = () => {
    if (!alive()) return;
    const end = Math.min(n, i + 250);
    for (; i < end; i++) {
      const k = i === 0 ? 0 : 1;                  // copy 0 is not nudged
      let x = 0.9 * AU + k * 1e7 * nrm(), y = k * 1e7 * nrm(), z = k * 1e7 * nrm();
      let vx = k * 200 * nrm(), vy = 33300 + k * 200 * nrm(), vz = k * 200 * nrm();
      let ex = AU, ey = 0, ez = 0, evx = 0, evy = 29784, evz = 0;
      let ax = 0, ay = 0, az = 0;
      const acc = (px: number, py: number, pz: number) => {
        const r = Math.sqrt(px * px + py * py + pz * pz), a = -GS / (r * r * r);
        const dx = px - ex, dy = py - ey, dz = pz - ez, re = Math.sqrt(dx * dx + dy * dy + dz * dz), b = -GE / (re * re * re);
        ax = a * px + b * dx; ay = a * py + b * dy; az = a * pz + b * dz;
      };
      const o = i * S;
      run.x[o] = Math.round(x / AU * Q); run.y[o] = Math.round(y / AU * Q);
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
          run.x[o + s / KEEP] = Math.round(x / AU * Q); run.y[o + s / KEEP] = Math.round(y / AU * Q);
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

const fmt = (v: number) => v.toLocaleString("en-US");

export default function AsteroidSim() {
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const note = useRef<HTMLParagraphElement | null>(null);

  useEffect(() => {
    const cv = canvas.current, host = cv?.parentElement, cap = note.current;
    const ctx = cv?.getContext("2d");
    if (!cv || !host || !ctx || !cap || typeof IntersectionObserver === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const N = 4000;                                // the same run on every screen, so every reader sees the same share
    let run: Run | null = null, alive = true, target = 0, cur = 0, loop = 0, W = 0, H = 0, dpr = 1;
    /* THE SCENE OPENS AT THE PASS (Son, 2026-12-13): the cloud of copies arriving at the Earth's line, the first
       few inside it. The half year before that, one dot stretching into an arc, is not shown. So the scroll runs
       from the day the pass begins (`from`, set once the run knows it) to day 365. */
    let from = 0.5, over = 0.66;
    /* the pass itself takes the first 60% of the scroll, at about a day per 1% of it; the rest of the year,
       the arc moving on round the Sun, takes the other 40% */
    const when = (p: number) => { const q = clamp01(p); return q < 0.6 ? lerp(from, over, q / 0.6) : lerp(over, 1, (q - 0.6) / 0.4); };
    const hx = new Float32Array(N), hy = new Float32Array(N), state = new Uint8Array(N);   // 0 off screen, 1 drawn, 2 inside the line
    const stars = (() => { const r = normal(7); return Array.from({ length: 150 }, () => [Math.abs(r()) % 1, Math.abs(r() * 0.7) % 1, 0.25 + (Math.abs(r()) % 1) * 0.55, 0.5 + (Math.abs(r()) % 1) * 0.9]); })();

    const size = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = Math.max(1, cv.clientWidth); H = Math.max(1, cv.clientHeight);     // its laid-out size, whatever the scene is scaling it to
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    };

    const draw = (t: number) => {
      if (!run) return;
      const R = run, f = clamp01(t) * (S - 1), s0 = Math.min(S - 2, Math.floor(f)), fr = f - s0;
      const X = (i: number, s: number) => R.x[i * S + s] / Q, Y = (i: number, s: number) => R.y[i * S + s] / Q;
      const exNow = lerp(R.ex[s0], R.ex[s0 + 1], fr), eyNow = lerp(R.ey[s0], R.ey[s0 + 1], fr);
      // THE CAMERA: on the Earth for the pass (the scene opens there: see `from` below), then back out for
      // the whole arc on its way round the Sun
      const pass = 1 - ease(span(t, R.passB + 0.04, R.passB + 0.2));
      const rot = -0.42 + 0.3 * t;
      const cxW = pass * exNow, cyW = pass * eyNow;
      const spanW = Math.exp(pass * Math.log(0.4) + (1 - pass) * Math.log(2.9));
      const sc = Math.min(W / spanW, H / (spanW * TILT * 0.92));
      const cr = Math.cos(rot), sr = Math.sin(rot);
      const cxr = cxW * cr - cyW * sr, cyr = cxW * sr + cyW * cr;
      const px = (x: number, y: number) => W / 2 + (x * cr - y * sr - cxr) * sc;
      const py = (x: number, y: number) => H / 2 - (x * sr + y * cr - cyr) * sc * TILT;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalCompositeOperation = "source-over";
      ctx.fillStyle = "#060610"; ctx.fillRect(0, 0, W, H);
      // stars, a little behind the camera's turn
      for (const [u, v, a, r] of stars) { ctx.fillStyle = `rgba(214,226,255,${a.toFixed(2)})`; const x = ((u * W + rot * 60) % W + W) % W; ctx.fillRect(x, v * H, r, r); }
      // the Earth's orbit
      ctx.lineWidth = 1; ctx.strokeStyle = "rgba(140,170,255,0.2)"; ctx.beginPath();
      for (let k = 0; k <= 96; k++) { const a = (k / 96) * Math.PI * 2, x = px(Math.cos(a), Math.sin(a)), y = py(Math.cos(a), Math.sin(a)); if (k) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
      ctx.stroke();
      // where the measured asteroid has been
      ctx.strokeStyle = "rgba(255,205,140,0.3)"; ctx.beginPath();
      for (let s = 0; s <= s0; s += 2) { const x = px(X(0, s), Y(0, s)), y = py(X(0, s), Y(0, s)); if (s) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
      ctx.stroke();
      // the Sun
      const sx = px(0, 0), sy = py(0, 0), sR = Math.max(26, 0.11 * sc);
      const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, sR);
      g.addColorStop(0, "rgba(255,244,214,1)"); g.addColorStop(0.12, "rgba(255,214,120,0.95)"); g.addColorStop(0.4, "rgba(255,170,60,0.2)"); g.addColorStop(1, "rgba(255,170,60,0)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(sx, sy, sR, 0, Math.PI * 2); ctx.fill();
      // the Earth and its 0.05 AU line
      const ex = px(exNow, eyNow), ey = py(exNow, eyNow), ring = 0.05 * sc;
      ctx.fillStyle = "rgba(96,150,255,0.07)"; ctx.strokeStyle = "rgba(140,185,255,0.7)"; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.ellipse(ex, ey, ring, ring * TILT, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#8fc0ff"; ctx.beginPath(); ctx.arc(ex, ey, Math.max(2.5, Math.min(6, 0.006 * sc)), 0, Math.PI * 2); ctx.fill();

      // the copies: a short wake, then each one, brighter while it is inside the line
      ctx.globalCompositeOperation = "lighter";
      const wake = Math.max(0, s0 - 5), dot = sc > 900 ? 2 : 1.5;
      ctx.strokeStyle = "rgba(255,186,104,0.09)"; ctx.lineWidth = 1; ctx.beginPath();
      for (let i = 1; i < R.n; i++) {
        const wx = lerp(X(i, s0), X(i, s0 + 1), fr), wy = lerp(Y(i, s0), Y(i, s0 + 1), fr);
        hx[i] = px(wx, wy); hy[i] = py(wx, wy);
        if (hx[i] < -40 || hx[i] > W + 40 || hy[i] < -40 || hy[i] > H + 40) { state[i] = 0; continue; }
        state[i] = 1;
        ctx.moveTo(px(X(i, wake), Y(i, wake)), py(X(i, wake), Y(i, wake))); ctx.lineTo(hx[i], hy[i]);
      }
      ctx.stroke();
      let inside = 0;
      ctx.fillStyle = "rgba(255,206,142,0.8)";
      for (let i = 1; i < R.n; i++) {
        if (!state[i]) continue;
        const dx = (hx[i] - ex) / ring, dy = (hy[i] - ey) / (ring * TILT);
        if (dx * dx + dy * dy < 1) { inside++; state[i] = 2; continue; }           // left for the bright pass
        ctx.fillRect(hx[i] - dot / 2, hy[i] - dot / 2, dot, dot);
      }
      if (inside) {
        ctx.fillStyle = "rgba(214,238,255,0.95)";
        for (let i = 1; i < R.n; i++) if (state[i] === 2) ctx.fillRect(hx[i] - dot, hy[i] - dot, dot * 2, dot * 2);
      }
      ctx.globalCompositeOperation = "source-over";
      // the measured asteroid itself
      const mx = px(lerp(X(0, s0), X(0, s0 + 1), fr), lerp(Y(0, s0), Y(0, s0 + 1), fr)), my = py(lerp(X(0, s0), X(0, s0 + 1), fr), lerp(Y(0, s0), Y(0, s0 + 1), fr));
      ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(mx, my, 2.6, 0, Math.PI * 2); ctx.fill();
      // three words on the picture, where they help
      ctx.font = "12px ui-monospace, SFMono-Regular, Menlo, monospace"; ctx.textBaseline = "middle";
      ctx.fillStyle = "rgba(185,200,235,0.75)";
      ctx.fillText(spanW < 1.2 ? "Earth · the line is 0.05 AU" : "Earth", ex + ring + 10, ey);
      if (spanW > 1.2) ctx.fillText("Sun", sx + 18, sy + 18);

      const day = Math.round(clamp01(t) * 365), close = R.soFar[Math.min(S - 1, Math.round(f))], copies = R.n - 1;
      const line = `Day ${day} of 365 · ${fmt(copies)} copies · ${fmt(close)} have passed within 0.05 AU of Earth (${(100 * close / copies).toFixed(1)}%)`;
      if (cap.firstChild?.nodeValue !== line) cap.firstChild!.nodeValue = line;
    };

    const tick = () => {
      loop = 0;
      cur += (target - cur) * 0.16;
      if (Math.abs(target - cur) < 0.0004) cur = target;
      draw(when(cur));
      if (cur !== target && alive) loop = requestAnimationFrame(tick);
    };
    const ask = () => { if (!loop && alive && run) loop = requestAnimationFrame(tick); };
    const onProgress = (e: Event) => { target = clamp01((e as CustomEvent<number>).detail); ask(); };
    host.addEventListener("scene-progress", onProgress);
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(() => { size(); if (run) draw(when(cur)); });
    ro?.observe(cv);
    size();
    // run it only when the scene is near
    const io = new IntersectionObserver((es) => {
      if (!es.some((e) => e.isIntersecting)) return;
      io.disconnect();
      compute(N, (r) => { run = r; from = Math.max(0, r.passA - 0.004); over = Math.min(0.96, r.passB + 0.03); cur = target; size(); draw(when(cur)); cv.classList.add("on"); cap.hidden = false; host.dataset.ready = ""; }, () => alive);
    }, { rootMargin: "150% 0px 150% 0px" });
    io.observe(host);
    return () => { alive = false; io.disconnect(); ro?.disconnect(); host.removeEventListener("scene-progress", onProgress); if (loop) cancelAnimationFrame(loop); cv.classList.remove("on"); cap.hidden = true; delete host.dataset.ready; };
  }, []);

  return (
    <>
      <canvas ref={canvas} className="sim" aria-hidden />
      <p ref={note} className="sim-note" hidden>
        {" "}
        <span>The project&rsquo;s own model, run live in your browser. The GPU version runs a million copies.</span>
      </p>
    </>
  );
}
