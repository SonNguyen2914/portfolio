/* EVERY FACT ON THE PAGE, IN ONE PLACE.
   Nothing here is invented: each line comes from the project's own repo,
   site or course record. A project with no public address has no link. */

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

/** The three shown large, each with a picture of the real thing. */
export const FEATURED: (Project & { points: string[] })[] = [
  {
    id: "racetix",
    name: "RaceTix",
    year: "2026",
    tag: "CS 4310 · team of three",
    line: "A concert ticketing server written in C11 with pthreads and atomics. The site runs the real binaries behind a live seat map.",
    points: [
      "Sells seats through a 50,000-buyer rush",
      "A live seat map of a 20,276-seat venue",
      "Broken and fixed builds for oversell, deadlock and livelock",
    ],
    links: [
      { label: "Open RaceTix", href: "https://cs4310.namson.dev" },
      { label: "Read the code", href: "https://github.com/SonNguyen2914/cs4310-ticketing" },
    ],
  },
  {
    id: "asteroid",
    name: "Asteroid orbit simulation",
    year: "2026",
    tag: "CS 4220 GPU Computing",
    line: "Monte Carlo asteroid orbit propagation on the GPU, with a neural network surrogate for the orbit step.",
    points: [
      "40× faster than the CPU with CUDA alone",
      "125× with network inference on the GPU",
      "Measured on an NVIDIA A40",
    ],
    links: [
      { label: "See the results", href: "/asteroid" },
      { label: "Read the code", href: "https://github.com/SonNguyen2914/cuda-asteroid-simulation" },
    ],
  },
  {
    id: "course-app",
    name: "Trivela course app",
    year: "2026",
    tag: "CS 4800",
    line: "A football forecast product carried through one course from charter to release, built on sample data.",
    points: [
      "Board, review and field screens",
      "A fantasy builder and an AI coach",
      "Every deliverable published beside the app",
    ],
    links: [{ label: "Open the course app", href: "https://cs4800.namson.dev/product.html#board" }],
  },
];

/** The rest, as one ledger. */
export const LEDGER: Project[] = [
  {
    id: "analyst",
    name: "Trivela Analyst",
    year: "2026",
    tag: "CS 4680",
    line: "Match previews written by a language model. The server checks every number in the text against the model's fact sheet before it is shown.",
    links: [{ label: "Watch the video", href: "https://youtube.com/shorts/gPkIz8WS_yk" }],
  },
  {
    id: "agent",
    name: "Trivela Agent",
    year: "2026",
    tag: "CS 4680",
    line: "Plain-language requests turned into checked actions, with a confirmation step before anything destructive and an audit log after.",
    links: [
      { label: "Open the agent demo", href: "https://trivela-agent-production.up.railway.app/agent?demo=1" },
      { label: "Watch the video", href: "https://youtu.be/oCF6xaP58_Y" },
    ],
  },
  {
    id: "one-person-company",
    name: "One-person company",
    year: "2026",
    tag: "CS 4680",
    line: "Five AI agents with separate jobs, run through one coordinator in Herdr, using Claude Code and Codex.",
    links: [
      { label: "Read the code", href: "https://github.com/SonNguyen2914/trivela-one-person-company" },
      { label: "Watch the video", href: "https://youtu.be/ZvO8hRJOVdA" },
    ],
  },
  {
    id: "rtsp",
    name: "RTSP and RTP video streaming",
    year: "2026",
    tag: "CS 3800",
    line: "Video streaming over the RTSP and RTP protocols.",
    links: [],
  },
  {
    id: "library",
    name: "Library book management app",
    year: "2025",
    tag: "CS 4080 · group project",
    line: "A library book management app in TypeScript.",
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

/** The contents list on the first screen. */
export const CONTENTS: { n: string; name: string; href: string; year: string }[] = [
  { n: "01", name: "Trivela", href: "#trivela", year: "2026" },
  ...FEATURED.map((p, i) => ({ n: String(i + 2).padStart(2, "0"), name: p.name, href: `#${p.id}`, year: p.year })),
  ...LEDGER.map((p, i) => ({ n: String(i + 2 + FEATURED.length).padStart(2, "0"), name: p.name, href: `#${p.id}`, year: p.year })),
];
