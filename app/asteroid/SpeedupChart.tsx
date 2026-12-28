"use client";

import { useState } from "react";
import type React from "react";
import { RUNS } from "./data";

/* SPEEDUP OVER THE CPU BASELINE, BY NUMBER OF SIMULATIONS.
   The ten figures are the ones printed on the project's own benchmark
   plot (plots/benchmarks.png, NVIDIA A40 on NCSA Delta). Two series, so
   there is a legend; only the last pair is labelled on the chart, the
   rest are in the tooltip and in the table under it. The two colours
   were checked against the paper with the dataviz validator.

   ITS ENTRANCE: when the chart comes on screen (data-play, app/scroll.ts)
   the five pairs appear in turn from the smallest run to the largest,
   each at its true height: the story the note beside it tells, that the
   GPU only pays off with enough work. Nothing grows or counts up, so no
   bar ever shows a figure that is not the project's.

   TWO DRAWINGS, ONE SHOWN: the wide one, and a narrow one for a chart
   box under 520 px (a phone), chosen in CSS by the box's own width. One
   drawing shrunk to fit a phone put its figures at 7 px. */
type Geo = { W: number; H: number; L: number; R: number; T: number; B: number; BAR: number; GAP: number; TICK: number };
const WIDE: Geo = { W: 720, H: 340, L: 44, R: 16, T: 28, B: 40, BAR: 24, GAP: 2, TICK: 22 };
const NARROW: Geo = { W: 340, H: 280, L: 40, R: 6, T: 24, B: 34, BAR: 18, GAP: 2, TICK: 20 };
const MAX = 125;
const mid = (g: Geo, i: number) => (g.L + ((g.W - g.L - g.R) / RUNS.length) * (i + 0.5)) / g.W;

function Plot({ g, narrow = false, on, setOn }: { g: Geo; narrow?: boolean; on: number | null; setOn: (i: number | null) => void }) {
  const { W, H, L, R, T, B, BAR, GAP } = g;
  const y = (v: number) => T + (H - T - B) * (1 - v / MAX);
  const band = (W - L - R) / RUNS.length;
  const column = (x: number, v: number) => {
    const top = y(v), base = H - B, r = Math.min(4, base - top);
    return `M${x},${base}V${top + r}Q${x},${top} ${x + r},${top}H${x + BAR - r}Q${x + BAR},${top} ${x + BAR},${top + r}V${base}Z`;
  };
  return (
    <svg className={narrow ? "narrow" : "wide"} viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Speedup over the CPU baseline at 1 thousand to 1 million simulations. The same figures are in the table just before this chart, under Speedup at every run size.">
      {[0, 25, 50, 75, 100, 125].map((t) => (
        <g key={t}>
          <line x1={L} x2={W - R} y1={y(t)} y2={y(t)} className="grid" />
          <text x={L - (narrow ? 6 : 8)} y={y(t) + 4} textAnchor="end" className="tick">{t}×</text>
        </g>
      ))}
      {RUNS.map((d, i) => {
        const cx = L + band * i + band / 2, x1 = cx - BAR - GAP / 2, x2 = cx + GAP / 2, last = i === RUNS.length - 1;
        return (
          <g key={d.n} className={on === null || on === i ? "pair" : "pair dim"} style={{ "--i": i } as React.CSSProperties}>
            <path d={column(x1, d.rk4)} className="s1" />
            <path d={column(x2, d.nn)} className="s2" />
            {last && <text x={x1 + BAR - 2} y={y(d.rk4) - 8} textAnchor="end" className="val">{d.rk4}×</text>}
            {last && <text x={x2 + BAR / 2} y={y(d.nn) - 8} textAnchor="middle" className="val">{d.nn}×</text>}
            <text x={cx} y={H - B + g.TICK} textAnchor="middle" className="tick">{d.n}</text>
            <rect
              x={L + band * i} y={T - 8} width={band} height={H - T - B + 8 + 30} fill="transparent" tabIndex={0} role="img"
              aria-label={`${d.n} simulations: GPU RK4 ${d.rk4} times, GPU neural network ${d.nn} times`}
              onPointerEnter={() => setOn(i)} onPointerLeave={() => setOn(null)} onFocus={() => setOn(i)} onBlur={() => setOn(null)}
            />
          </g>
        );
      })}
      <line x1={L} x2={W - R} y1={H - B} y2={H - B} className="axis" />
    </svg>
  );
}

export default function SpeedupChart() {
  const [on, setOn] = useState<number | null>(null);
  return (
    <figure className="chart" data-play="early">
      <figcaption className="chart-head">
        <span className="chart-title">Speedup over the CPU baseline</span>
        <span className="legend">
          <span><i className="sw sw-1" />GPU RK4</span>
          <span><i className="sw sw-2" />GPU neural network</span>
        </span>
      </figcaption>
      <div className="chart-box">
        <Plot g={WIDE} on={on} setOn={setOn} />
        <Plot g={NARROW} narrow on={on} setOn={setOn} />
        {on !== null && (
          <div className="tip" style={{ "--tw": `${mid(WIDE, on) * 100}%`, "--tn": `${mid(NARROW, on) * 100}%` } as React.CSSProperties} role="status">
            <b>{RUNS[on].n} simulations</b>
            <span><i className="sw sw-1" />GPU RK4 <em>{RUNS[on].rk4}×</em></span>
            <span><i className="sw sw-2" />Neural network <em>{RUNS[on].nn}×</em></span>
          </div>
        )}
      </div>
      <p className="meta chart-x">Number of simulations</p>
    </figure>
  );
}
