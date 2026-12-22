"use client";

import { useEffect, useRef } from "react";
import { hueOf } from "../trivela-hero/lib/leagueHue";
import { AX0, AX1, CLUBS, DONE, DOTS, FLIGHT, HEIGHT, HI, LEAGUES, LENGTH, LO, RD, START, WEAR, WIDTH, clamp, eBack, eIO, lerp, scaleX, seg } from "./geometry";

/* TRIVELA'S NAME AS THE SCENE'S TITLE, MADE OF ITS CLUBS. One dot for
   every club on the site's rating plane (geometry.ts reads the same file
   the first screen below draws). When the reader arrives the dots stand
   on one rating scale in their league's colour, the scale says what they
   are, and then they scramble into the name: each changes colour on the
   way, so every letter lands as one colour. The seven letter colours are
   league colours.

   It plays when the scene arrives (app/scroll.ts adds `play` and takes it
   away again once the scene has left). Without script, and with reduced
   motion, the finished name simply stands, as the still drawing below. */

type RGB = [number, number, number];
const TAU = Math.PI * 2, WHITE: RGB = [255, 255, 255];
const mx = (a: RGB, b: RGB, t: number): RGB => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const css = (c: RGB, a = 1) => `rgba(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])},${a})`;
const RM = "(prefers-reduced-motion: reduce)";
/* the still drawing: the dots of each letter, in that letter's colour */
const STILL = WEAR.map((key, li) => ({ fill: hueOf(key), dots: DOTS.filter((d) => d.li === li) }));
const CAPTION = `${CLUBS} clubs · ${LEAGUES} leagues · one rating scale`;

export default function TrivelaDots() {
  const box = useRef<HTMLSpanElement>(null), cv = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = box.current, canvas = cv.current, ctx = canvas?.getContext("2d");
    if (!el || !canvas || !ctx || window.matchMedia(RM).matches) return;

    /* a colour as the page has it: the league tokens and the ink are read from the styles, never repeated here */
    const probe = document.createElement("span"); probe.style.display = "none"; el.append(probe);
    const read = (value: string): RGB => { probe.style.color = ""; probe.style.color = value; const m = getComputedStyle(probe).color.match(/[\d.]+/g) || []; return [Number(m[0] ?? 0), Number(m[1] ?? 0), Number(m[2] ?? 0)]; };
    const hue: Record<string, RGB> = {};
    for (const key of new Set([...WEAR, ...DOTS.map((d) => d.key)])) hue[key] = read(hueOf(key));
    const ink = read(getComputedStyle(el).color), mono = getComputedStyle(el).fontFamily;
    probe.remove();

    let w = 0, padX = 0, padY = 0, s = 1, dpr = 1;
    const size = () => {
      w = el.clientWidth; s = w / WIDTH; dpr = Math.min(2, window.devicePixelRatio || 1);
      /* room beyond the name: at the sides for a dot's bulge, above and below for the flight and, below, the scale and its line of words */
      padX = 18; padY = Math.max(76, Math.round(HEIGHT * s * 0.5));
      const cw = w + 2 * padX, ch = Math.round(HEIGHT * s) + 2 * padY;
      canvas.width = Math.round(cw * dpr); canvas.height = Math.round(ch * dpr);
      canvas.style.width = `${cw}px`; canvas.style.height = `${ch}px`;
      canvas.style.left = `${-padX}px`; canvas.style.top = `${-padY}px`;
    };

    /* the scale under the dots: a line, its hundreds, and one line of words. Its text is sized for the screen, not for the drawing. */
    const scale = (t: number) => {
      const gone = 1 - seg(t, START - 0.2, START + 0.2); if (gone <= 0) return;
      const px = (n: number) => n / s, labelPx = clamp(21 * s, 12, 15), wordsPx = clamp(23 * s, 13, 17);
      const y = HEIGHT + px(12), reach = lerp(AX0, AX1, eIO(seg(t, 0, 0.45)));
      ctx.strokeStyle = css(ink, 0.42 * gone); ctx.lineWidth = px(1.25);
      ctx.beginPath(); ctx.moveTo(AX0, y); ctx.lineTo(reach, y); ctx.stroke();
      ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
      ctx.font = `500 ${px(labelPx)}px ${mono}`; ctx.fillStyle = css(ink, 0.6 * seg(t, 0.25, 0.6) * gone);
      const fmt = (n: number) => n.toLocaleString("en-US");
      /* as many of the hundreds as have room to be read */
      let every = 1; while (every < 8 && ctx.measureText(fmt(HI)).width * 1.6 > (scaleX(LO + 100 * every) - scaleX(LO))) every++;
      for (let e = LO; e <= HI; e += 100) {
        const x = scaleX(e); if (x > reach + 1) break;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + px(5)); ctx.stroke();
        if (((e - LO) / 100) % every === 0) ctx.fillText(fmt(e), x, y + px(9 + labelPx));
      }
      ctx.font = `500 ${px(wordsPx)}px ${mono}`; ctx.fillStyle = css(ink, 0.78 * seg(t, 0.5, 0.85) * (1 - seg(t, START - 0.25, START + 0.05)));
      ctx.fillText(CAPTION, WIDTH / 2, y + px(9 + labelPx + 14 + wordsPx));
    };

    const draw = (t: number) => {
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(dpr * s, 0, 0, dpr * s, dpr * padX, dpr * padY);
      scale(t);
      for (const d of DOTS) {
        const pop = eBack(seg(t, 0.1 + d.r * 0.5, 0.36 + d.r * 0.5), 2.4); if (pop <= 0) continue;
        const u = seg(t, d.dep, d.dep + FLIGHT), e = eIO(u), lift = Math.sin(Math.PI * u);
        const x = lerp(d.x, d.tx, e), y = lerp(d.y, d.ty, e) + lift * (d.o % 2 ? 92 : -92);
        /* its league's colour on the scale, its letter's colour in the name; the change comes mid-flight, through a short flash of white */
        const from = hue[d.key], to = hue[WEAR[d.li]];
        let c = to;
        if (d.key !== WEAR[d.li]) { const k = eIO(seg(u, 0.3, 0.78)); c = mx(mx(from, to, k), WHITE, 0.6 * Math.sin(Math.PI * k)); }
        /* once the name is whole, a glint runs along it, left to right */
        const glint = Math.exp(-(((t - DONE - (d.tx / WIDTH) * 0.42) / 0.07) ** 2));
        if (glint > 0.02) c = mx(c, ink, glint * 0.7);
        ctx.beginPath(); ctx.arc(x, y, RD * pop * (1 + 0.22 * lift + 0.38 * glint), 0, TAU); ctx.fillStyle = css(c); ctx.fill();
      }
    };

    let frame = 0, began = 0, t = 0, playing = false, named = false;
    const name = (on: boolean) => { if (on !== named) { named = on; el.classList.toggle("named", on); } };
    /* its own clock, in seconds; scroll.ts may hurry it through `data-rate` while a fast scroll is ahead of it */
    const tick = () => {
      const now = performance.now();
      t += ((now - began) / 1000) * (Number(el.dataset.rate) || 1);
      began = now;
      draw(Math.min(t, LENGTH));
      /* the scene's own line of words comes back once the name is whole */
      if (t >= DONE - 0.25) name(true);
      frame = t < LENGTH ? requestAnimationFrame(tick) : 0;
    };
    /* scroll.ts speaks through two classes: `armed` (wait, unseen) and `play` (the reader has arrived) */
    const sync = () => {
      const play = el.classList.contains("play");
      if (play && !playing) {
        /* the canvas still holds the finished name, and the class that has just arrived makes it visible at once: empty it now, before the next paint, or the whole name shows for one frame ahead of its own entrance */
        /* a reader coming back UP into the scene meets the name as it fades in from nothing (scroll.ts has the
           head at no opacity until they are nearly at its top): it stands finished for them. The entrance is for
           arriving from above; replayed here it would still be scrambling as the name came into sight. */
        const head = el.closest<HTMLElement>(".scene-head"), back = !!head && head.style.opacity !== "" && Number(head.style.opacity) < 0.5;
        playing = true; began = performance.now(); t = back ? LENGTH : 0; name(back); draw(t);
        if (!back && !frame) frame = requestAnimationFrame(tick);
      }
      else if (!play && playing) { playing = false; if (frame) { cancelAnimationFrame(frame); frame = 0; } name(false); draw(LENGTH); }
    };

    size(); draw(LENGTH);
    el.classList.add("live");
    const seen = new MutationObserver(sync); seen.observe(el, { attributes: true, attributeFilter: ["class"] });
    const fit = new ResizeObserver(() => { if (el.clientWidth !== w) { size(); if (!frame) draw(LENGTH); } }); fit.observe(el);
    sync();
    return () => {
      seen.disconnect(); fit.disconnect(); if (frame) cancelAnimationFrame(frame);
      el.classList.remove("live", "named");
    };
  }, []);

  return (
    <span className="tv-dots" ref={box} aria-hidden data-play data-dwell={Math.round(DONE * 1000)} style={{ aspectRatio: `${WIDTH} / ${HEIGHT}` }}>
      <svg className="tv-dots-still" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} focusable="false">
        {STILL.map((g) => (
          <g key={g.fill} fill={g.fill}>
            {g.dots.map((d, i) => <circle key={i} cx={d.tx.toFixed(1)} cy={d.ty.toFixed(1)} r={RD} />)}
          </g>
        ))}
      </svg>
      <canvas ref={cv} />
    </span>
  );
}
