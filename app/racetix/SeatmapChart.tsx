import type React from "react";
import { SEATMAP } from "./data";

/* THE SEAT MAP ALONE, NO NETWORK: millions of reserve-and-cancel
   operations a second, mutex against compare-and-swap, by threads.
   The eight figures are the 5,000-seat rows of the project's table 2
   (app/racetix/data.ts). Two series, so a legend; every bar carries its
   own figure, because the two differ by up to twenty times and a reader
   could not read the short ones off the axis. Drawn on the pattern of
   the asteroid page's chart, with the same entrance (each pair in turn
   at its true height; app/scroll.ts data-play).

   TWO DRAWINGS, ONE SHOWN: the wide one, and a narrow one for a chart
   box under 520 px (a phone), chosen in CSS by the box's own width. One
   drawing shrunk to fit a phone put its figures at 7 px. */
type Geo = { W: number; H: number; L: number; R: number; T: number; B: number; BAR: number; GAP: number; TICK: number };
const WIDE: Geo = { W: 720, H: 340, L: 52, R: 16, T: 28, B: 40, BAR: 30, GAP: 3, TICK: 22 };
const NARROW: Geo = { W: 340, H: 280, L: 34, R: 6, T: 24, B: 34, BAR: 22, GAP: 2, TICK: 20 };
const MAX = 250;
const LABEL = `Seat map alone, million operations a second. ${SEATMAP.map((d) => `${d.threads} ${d.threads === 1 ? "thread" : "threads"}: mutex ${d.mutex}, compare-and-swap ${d.cas}`).join("; ")}.`;

function Plot({ g, narrow = false }: { g: Geo; narrow?: boolean }) {
  const { W, H, L, R, T, B, BAR, GAP } = g;
  const y = (v: number) => T + (H - T - B) * (1 - v / MAX);
  const band = (W - L - R) / SEATMAP.length;
  const column = (x: number, v: number) => {
    const top = y(v), base = H - B, r = Math.min(4, base - top);
    return `M${x},${base}V${top + r}Q${x},${top} ${x + r},${top}H${x + BAR - r}Q${x + BAR},${top} ${x + BAR},${top + r}V${base}Z`;
  };
  return (
    <svg className={narrow ? "narrow" : "wide"} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={LABEL}>
      {[0, 50, 100, 150, 200, 250].map((t) => (
        <g key={t}>
          <line x1={L} x2={W - R} y1={y(t)} y2={y(t)} className="grid" />
          <text x={L - (narrow ? 6 : 8)} y={y(t) + 4} textAnchor="end" className="tick">{t}</text>
        </g>
      ))}
      {SEATMAP.map((d, i) => {
        const cx = L + band * i + band / 2, x1 = cx - BAR - GAP / 2, x2 = cx + GAP / 2;
        return (
          <g key={d.threads} className="pair" style={{ "--i": i } as React.CSSProperties}>
            <path d={column(x1, d.mutex)} className="s1" />
            <path d={column(x2, d.cas)} className="s2" />
            {/* on the narrow drawing the short bar's figure ends at its own bar's edge, clear of the tall bar beside it */}
            {narrow
              ? <text x={x1 + BAR - 3} y={y(d.mutex) - 7} textAnchor="end" className="val">{d.mutex}</text>
              : <text x={x1 + BAR / 2} y={y(d.mutex) - 8} textAnchor="middle" className="val">{d.mutex}</text>}
            <text x={x2 + BAR / 2} y={y(d.cas) - (narrow ? 7 : 8)} textAnchor="middle" className="val">{d.cas}</text>
            <text x={cx} y={H - B + g.TICK} textAnchor="middle" className="tick">{d.threads}</text>
          </g>
        );
      })}
      <line x1={L} x2={W - R} y1={H - B} y2={H - B} className="axis" />
    </svg>
  );
}

export default function SeatmapChart() {
  return (
    <figure className="chart" data-play="early">
      <figcaption className="chart-head">
        <span className="chart-title">Million operations a second</span>
        <span className="legend">
          <span><i className="sw sw-1" />Mutex</span>
          <span><i className="sw sw-2" />Compare-and-swap</span>
        </span>
      </figcaption>
      <div className="chart-box">
        <Plot g={WIDE} />
        <Plot g={NARROW} narrow />
      </div>
      <p className="meta chart-x">Threads</p>
    </figure>
  );
}
