/* Speedup over the CPU baseline at each run size, as printed on the
   project's own benchmark plot (plots/benchmarks.png). */
export const RUNS = [
  { n: "1K", rk4: 2, nn: 7 },
  { n: "10K", rk4: 18, nn: 53 },
  { n: "100K", rk4: 38, nn: 116 },
  { n: "500K", rk4: 39, nn: 125 },
  { n: "1M", rk4: 40, nn: 125 },
] as const;
