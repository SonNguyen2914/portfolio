/* RACETIX'S MEASUREMENTS, AS THE PROJECT PUBLISHED THEM.
   Every figure here is copied from the project's own docs/tables.md
   (github.com/SonNguyen2914/cs4310-ticketing, commit 8bcf61a, 2026-12-10),
   which its bench/summarize.py writes from the raw results. Each value is
   the MEDIAN of the repeated runs named beside it; the page says so.
   Nothing is rounded further than the project rounds it, and nothing is
   derived except where a comment says so.

   The machine, in the project's words: a Docker Desktop Linux VM on an
   Apple M4, the container pinned to 8 vCPUs, the server on vCPUs 0-3 and
   the load generator on 4-7. */

export const MACHINE = "Docker Desktop Linux VM on an Apple M4, 8 vCPUs: the server on four, the load generator on the other four";

/** Table 1: the oversell test. 4 seats, every client tries all 4 seats
 *  each round, 5,000 rounds; five runs of each. `per10k` is oversells per
 *  10,000 attempts; `runs` is how many of the five runs oversold at all. */
export const OVERSELL = [
  { clients: 8, build: "Broken", rate: "143,347", per10k: "0.62", runs: "5 of 5", p99: "100" },
  { clients: 8, build: "Mutex", rate: "141,500", per10k: "0", runs: "0 of 5", p99: "103" },
  { clients: 8, build: "Compare-and-swap", rate: "138,926", per10k: "0", runs: "0 of 5", p99: "106" },
  { clients: 32, build: "Broken", rate: "289,490", per10k: "0.28", runs: "5 of 5", p99: "222" },
  { clients: 32, build: "Mutex", rate: "290,278", per10k: "0", runs: "0 of 5", p99: "221" },
  { clients: 32, build: "Compare-and-swap", rate: "286,285", per10k: "0", runs: "0 of 5", p99: "225" },
  { clients: 128, build: "Broken", rate: "383,781", per10k: "0.20", runs: "5 of 5", p99: "728" },
  { clients: 128, build: "Mutex", rate: "378,476", per10k: "0", runs: "0 of 5", p99: "746" },
  { clients: 128, build: "Compare-and-swap", rate: "373,881", per10k: "0", runs: "0 of 5", p99: "756" },
] as const;

/** Table 2: the seat map alone, no network: reserve and cancel, one
 *  million operations a thread, in millions of operations a second.
 *  The 5,000-seat rows. (The broken build is left out of the chart: it is
 *  fast because it does not check.) */
export const SEATMAP = [
  { threads: 1, mutex: 78.5, cas: 244.3 },
  { threads: 2, mutex: 15.6, cas: 154.4 },
  { threads: 4, mutex: 12.9, cas: 232.0 },
  { threads: 8, mutex: 11.1, cas: 214.3 },
] as const;

/** Table 5: the assignment's scenario. 5,000 seats, 50,000 buyers over
 *  128 connections, up to 8 random seats a buyer; five runs of each.
 *  "natural" is the load with nothing added to its timing (the project's own word, kept); "window" widens the gap between a
 *  seat's check and its sale so the race shows every time. */
export const RUSH = [
  { setting: "Natural timing", build: "Broken", time: "0.620 s", tickets: "5,000", oversold: "0 of 5" },
  { setting: "Natural timing", build: "Mutex", time: "0.643 s", tickets: "5,000", oversold: "0 of 5" },
  { setting: "Natural timing", build: "Compare-and-swap", time: "0.615 s", tickets: "5,000", oversold: "0 of 5" },
  { setting: "Race window widened", build: "Broken", time: "0.633 s", tickets: "5,025", oversold: "5 of 5" },
  { setting: "Race window widened", build: "Mutex", time: "1.738 s", tickets: "5,000", oversold: "0 of 5" },
  { setting: "Race window widened", build: "Compare-and-swap", time: "0.623 s", tickets: "5,000", oversold: "0 of 5" },
] as const;

/** Table 6: stress. Every fixed build against every test that applies,
 *  50 runs each on a fresh server, in both settings. All eleven pairs:
 *  0 failed runs of 50, twice. */
export const STRESS = { pairs: 11, runs: 50, failed: 0 } as const;

/** Table 7: ThreadSanitizer. What it flagged in each build. */
export const TSAN = [
  { build: "Broken (oversell)", races: 19, inversions: 0, note: "flagged, as expected" },
  { build: "Hold-timer race", races: 0, inversions: 0, note: "not flagged: the bug uses only atomics, so it is not a data race" },
  { build: "Deadlock", races: 0, inversions: 3, note: "flagged, as expected" },
  { build: "Livelock", races: 0, inversions: 0, note: "not flagged: only atomics and trylock" },
  { build: "Mutex fix", races: 0, inversions: 0, note: "clean" },
  { build: "Compare-and-swap fix", races: 0, inversions: 0, note: "clean" },
  { build: "Lock-order fix", races: 0, inversions: 0, note: "clean" },
  { build: "Backoff fix", races: 0, inversions: 0, note: "clean" },
] as const;
