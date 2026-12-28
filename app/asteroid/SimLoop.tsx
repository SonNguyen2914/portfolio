"use client";

import { useEffect, useRef, type ReactNode } from "react";

/* THE SIMULATION ON THE PROJECT PAGE'S FIRST SCREEN, PLAYED ON A CLOCK.
   On the home page the simulation (app/AsteroidSim.tsx) is moved by the
   scroll: its stage tells it how far through the scene the reader is.
   Here nothing scrolls past it, so this box tells it instead, with the
   same message, from a clock: the arc of copies comes up to the Earth,
   sweeps past it, the view draws back to the whole orbit, and it starts
   again. It waits for the simulation to be worked out, and stops while
   the box is off screen or the tab is hidden. Under reduced motion the
   simulation does not start at all and the still picture stays. */

const PASS = 12000, HOLD = 1200, OUT = 4200, REST = 3200, BACK = 700;
const LENGTH = PASS + HOLD + OUT + REST + BACK;
const FROM = 0.02, CLOSE = 0.56, WIDE = 0.735;   // the scene's own marks: the pass ends at 0.56, the copies start sorting into a chart after 0.75

function at(ms: number): number {
  if (ms < PASS) return FROM + (CLOSE - FROM) * (ms / PASS);
  if (ms < PASS + HOLD) return CLOSE;
  if (ms < PASS + HOLD + OUT) return CLOSE + (WIDE - CLOSE) * ((ms - PASS - HOLD) / OUT);
  if (ms < LENGTH - BACK) return WIDE;
  return FROM;
}

export default function SimLoop({ children }: { children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = box.current;
    if (!host || typeof IntersectionObserver === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0, t = 0, last = 0, seen = false;
    const tick = (now: number) => {
      frame = 0;
      if (!seen || document.hidden) { last = 0; return; }
      if (host.dataset.ready !== undefined) t = (t + (last ? Math.min(100, now - last) : 0)) % LENGTH;
      last = now;
      host.dispatchEvent(new CustomEvent("scene-progress", { detail: at(t) }));
      frame = requestAnimationFrame(tick);
    };
    const go = () => { if (!frame && seen && !document.hidden) frame = requestAnimationFrame(tick); };
    const io = new IntersectionObserver((es) => { seen = es.some((e) => e.isIntersecting); go(); }, { threshold: 0.05 });
    io.observe(host);
    document.addEventListener("visibilitychange", go);
    return () => { io.disconnect(); document.removeEventListener("visibilitychange", go); if (frame) cancelAnimationFrame(frame); };
  }, []);

  return <div ref={box} className="p-sim">{children}</div>;
}
