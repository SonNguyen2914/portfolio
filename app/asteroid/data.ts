/* Speedup over the CPU baseline at each run size, as printed on the
   project's own benchmark plot (plots/benchmarks.png). */
export const RUNS = [
  { n: "1K", rk4: 2, nn: 7 },
  { n: "10K", rk4: 18, nn: 53 },
  { n: "100K", rk4: 38, nn: 116 },
  { n: "500K", rk4: 39, nn: 125 },
  { n: "1M", rk4: 40, nn: 125 },
] as const;

/* One million orbits, three ways: the project's README results table.
   The results page prints it as a table; the home page's info section
   prints the same rows. */
export const METHODS = [
  { name: "CPU baseline", time: "44.5 s", rate: "22,000", speed: "1×" },
  { name: "GPU, RK4 in CUDA", time: "1.11 s", rate: "905,000", speed: "40×" },
  { name: "GPU, neural network", time: "0.36 s", rate: "2,800,000", speed: "125×" },
] as const;
