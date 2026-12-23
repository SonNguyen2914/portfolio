/* EVERY FACT ON THE PAGE, IN ONE PLACE.
   Nothing here is invented: each line comes from the project's own repo,
   site or course record. A project with no public address has no link. */

import { METHODS } from "./asteroid/data";
import { FIELD, NATIONS } from "./trivela-hero/lib/landingData";

export const TRIVELA_URL = "https://trivela.namson.dev";
export const GITHUB = "https://github.com/SonNguyen2914";

export type LinkT = { label: string; href: string };

export type Project = {
  id: string;
  name: string;
  year: string;
  tag: string; // course or kind, shown as small meta
  line: string;
  links: LinkT[];
};

/** One figure, read as a sentence: "125× · faster than the CPU". */
export type Fig = { n: string; label: string };
/** A titled group of plain facts. */
export type Spec = { title: string; lines: string[] };
/** The closing panel of a project's info section: one claim, then two to
 *  four short columns. `value` is a column's own large figure; `text` is
 *  its lines, lead-ins marked ** **. */
export type Tile = { title: string; cols: 2 | 3; items: { name: string; value?: string; text: string[] }[] };

/** The three projects shown as full-screen scenes. After the scene comes
 *  the info section: `headline`, `intro` (key phrases marked ** **),
 *  `figs` beside `specs` (as many of one as of the other: figure N sits
 *  on the row of fact group N), then `tile`. `frames` and `ratio` describe the
 *  project's recording in public/work/live/<id>/{l,s}/NN.webp (0 frames:
 *  no recording, the scene carries a live component instead); `stage` is
 *  that recording's own background colour, so the picture has no edge. */
export type Scene = Project & {
  kind: string; tagline: string;
  headline: string; intro: string;
  figs: Fig[]; specs: Spec[]; tile: Tile; note?: string;
  frames: number; ratio: number; stage: string; alt: string;
  /** how much scroll the stage is held for, where it holds: the default is a screen and a half */
  hold?: string;
};

/* TRIVELA'S COUNTS ARE COUNTED, not typed: from the same two files its
   own first screen draws (app/trivela-hero/data), so the words here can
   never disagree with the picture above them. */
const LEAGUES = FIELD.columns.map((c) => c.display);
const NATIONAL = NATIONS.competitions.map((c) => c.display);
const CLUBS = FIELD.clubs.length;
const NATION_TEAMS = NATIONS.competitions.reduce((n, c) => n + c.teams.length, 0);
const COMPS = LEAGUES.length + NATIONAL.length;
const WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
const word = (n: number) => WORDS[n] ?? String(n);
const Word = (n: number) => word(n).replace(/^./, (c) => c.toUpperCase());

export const SCENES: Scene[] = [
  {
    id: "trivela",
    name: "Trivela",
    year: "2026",
    tag: "main project",
    kind: "01 · 2026 · main project",
    tagline: "A football research site",
    line: `Trivela reads every match in ${word(COMPS)} football competitions against the real market: before kickoff, in play, and after the whistle.`,
    headline: "Every match, read against the market.",
    intro: `Trivela reads **every match in ${word(COMPS)} football competitions** against the real market: before kickoff, in play, and after the whistle. Its model output is labelled **shadow, never advice**.`,
    figs: [
      { n: String(CLUBS), label: "clubs on one rating scale" },
      { n: String(NATION_TEAMS), label: "national teams on a scale of their own" },
      { n: String(COMPS), label: "competitions followed" },
    ],
    specs: [
      { title: `${Word(LEAGUES.length)} leagues`, lines: [LEAGUES.join(", ")] },
      { title: `${Word(NATIONAL.length)} national competitions`, lines: [NATIONAL.join(", ")] },
      { title: "Built with", lines: ["Next.js in front", "FastAPI and Postgres behind"] },
    ],
    tile: {
      title: "One match,\nread three times.",   // the line turns at the comma
      cols: 3,
      items: [
        { name: "Before kickoff", text: ["Every fixture is ranked by the gap between the two sides, never picked. The model’s read is locked ten minutes before kickoff."] },
        { name: "In play", text: ["Minute by minute, the model’s read sits beside the market’s price."] },
        { name: "After the whistle", text: ["The review sets what was said beside what happened."] },
      ],
    },
    links: [
      { label: "Open Trivela", href: TRIVELA_URL },
      { label: "Read the code", href: "https://github.com/SonNguyen2914/namson-dev" },
    ],
    frames: 0, ratio: 1600 / 938, stage: "#050507",   // no recording: the scene shows Trivela's own first screen, live
    alt: "Trivela's first screen: clubs and national teams plotted by rating",
  },
  {
    id: "racetix",
    name: "RaceTix",
    year: "2026",
    tag: "CS 4310",
    kind: "02 · 2026 · CS 4310",
    tagline: "A concurrent ticketing server in C",
    line: "A concert ticketing server written in C11 with pthreads and atomics. The site runs the real binaries behind a live seat map.",
    headline: "One seat, sold once.",
    intro: "A concert ticketing server written in **C11 with pthreads and atomics**, where many buyers reserve, confirm and cancel seats at the same moment. The site runs **the real binaries** behind a live seat map.",
    figs: [
      { n: "50,000", label: "buyers in one on-sale rush" },
      { n: "20,276", label: "tickets in each live sale" },
      { n: "50 of 50", label: "stress runs passed, for every fixed build and test" },
    ],
    specs: [
      { title: "The server", lines: ["C11, one thread per connection", "libc, pthreads and stdatomic.h, nothing else linked"] },
      { title: "The live site", lines: ["17,600 seats, 2,400 floor tickets and 23 suites", "Each hold, checkout and cancel is a command to the C server"] },
      { title: "Nine builds", lines: ["Five broken, four fixed", "Each bug fails on demand; each fix passes the same test"] },
    ],
    tile: {
      title: "Four bugs, each planted on purpose.",   // the project's own words: four bugs, each with a broken build that fails on demand
      cols: 2,
      items: [
        { name: "Oversell", text: ["**Broken:** two buyers pass the same check and both get the seat.", "**Fixed:** a mutex, or a single compare-and-swap."] },
        { name: "Hold timer", text: ["**Broken:** the timer frees a seat its buyer has just paid for.", "**Fixed:** a sold seat is never freed."] },
        { name: "Deadlock", text: ["**Broken:** two group orders take the same seats in opposite order, and each waits on the other for good.", "**Fixed:** seat locks are always taken in one order."] },
        { name: "Livelock", text: ["**Broken:** the trylock version retries in a tight loop and can spin without getting anywhere.", "**Fixed:** each retry first sleeps a random, growing time."] },
      ],
    },
    note: "RaceTix is a demo: no real tickets are sold, and it is not affiliated with any venue or artist.",
    links: [
      { label: "Open RaceTix", href: "https://cs4310.namson.dev" },
      { label: "See the results", href: "/racetix" },
      { label: "Read the code", href: "https://github.com/SonNguyen2914/cs4310-ticketing" },
    ],
    frames: 0, ratio: 2, stage: "#0c0d10",   // no recording: the scene shows the site itself in a card (app/RaceTixLive.tsx) and does not hold the screen (data-flow on its track, app/page.tsx)
    alt: "The RaceTix seat map during a live sale, with tickets left by price",
  },
  {
    id: "asteroid",
    name: "Asteroid orbit simulation",
    year: "2026",
    tag: "CS 4220 GPU Computing",
    kind: "03 · 2026 · CS 4220 GPU Computing",
    tagline: "Monte Carlo orbits on a GPU",
    line: "Monte Carlo asteroid orbit propagation on the GPU, with a neural network surrogate for the orbit step.",
    headline: `A million orbits in ${METHODS[2].time.replace(" s", "")} seconds.`,
    intro: "A Monte Carlo simulation of how likely an asteroid is to pass close to Earth. It starts **many copies of one asteroid**, each nudged slightly, and follows every one for a year: on a CPU, **in CUDA on a GPU**, and through **a neural network** trained on the GPU’s own results.",
    figs: [
      { n: METHODS[2].speed, label: "faster than the CPU, at a million orbits" },
      { n: "9.9%", label: "of orbits passed within 0.05 AU of Earth" },
      { n: "0.999999", label: "R² of the network against the physics" },
    ],
    specs: [
      { title: "The hardware", lines: ["NVIDIA A40, 48 GB, on NCSA Delta", "CUDA 12.8"] },
      { title: "The physics", lines: ["Sun and Earth, Newtonian gravity", "Fourth-order Runge-Kutta, 730 steps of half a day"] },
      { title: "The network", lines: ["Six inputs, layers of 128, 128 and 64, one output", "25,729 parameters, trained on 500,000 simulated orbits"] },
    ],
    tile: {
      title: "Three ways to run a million orbits.",
      cols: 3,
      items: METHODS.map((m, i) => ({
        name: m.name,
        value: m.time,
        text: [`${m.rate} orbits per second` + (i ? `, **${m.speed}** the CPU` : "")],
      })),
    },
    links: [
      { label: "See the results", href: "/asteroid" },
      { label: "Read the code", href: "https://github.com/SonNguyen2914/cuda-asteroid-simulation" },
    ],
    frames: 0, ratio: 1.6, stage: "#060610",   // no recording: the scene runs the simulation itself (app/AsteroidSim.tsx)
    alt: "The simulation: thousands of copies of one asteroid stream past the Earth, and the ones inside a sphere drawn round it are lit",
  },
];

/** "Other": smaller projects, as one ledger (Son, 2026-12-08). */
export const LEDGER: Project[] = [
  {
    id: "rtsp",
    name: "RTSP and RTP video streaming",
    year: "2026",
    tag: "CS 3800",
    line: "A networking course project.",
    links: [],
  },
  {
    id: "library",
    name: "Library book management app",
    year: "2025",
    tag: "CS 4080",
    line: "A group project in TypeScript.",
    links: [{ label: "Read the code", href: "https://github.com/SonNguyen2914/Library-Book-Management-App" }],
  },
  {
    id: "lol",
    name: "League of Legends match companion",
    year: "2026",
    tag: "Personal · in progress",
    line: "A private companion for following matches, champions and items. First phase: the local data service.",
    links: [],
  },
];

/** How many projects the page holds in all. */
export const TOTAL = SCENES.length + LEDGER.length;

/** The contents list on the first screen: the main three, each with a
 *  small picture and one line, and the rest as one "Other" row. */
export const CONTENTS: { name: string; line: string; href: string; shot?: "trivela" | "racetix" | "asteroid" }[] = [
  { name: "Trivela", line: "A football research site", href: "#trivela", shot: "trivela" },
  { name: "RaceTix", line: "A concurrent ticketing server in C", href: "#racetix", shot: "racetix" },
  { name: "Asteroid orbit simulation", line: "Monte Carlo orbits on a GPU", href: "#asteroid", shot: "asteroid" },
  { name: "Other", line: "Video streaming, a library app, a match companion", href: "#other" },
];
