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
];

/** "Other": smaller projects, as one ledger (Son, 2026-12-08). */
export const LEDGER: Project[] = [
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

/** How many projects the page holds in all. */
export const TOTAL = 1 + FEATURED.length + LEDGER.length;

/** The contents list on the first screen: the main three by name, the
 *  rest as one "Other" row that carries its count. */
export const CONTENTS: { n: string; name: string; href: string; year: string }[] = [
  { n: "01", name: "Trivela", href: "#trivela", year: "2026" },
  ...FEATURED.map((p, i) => ({ n: String(i + 2).padStart(2, "0"), name: p.name, href: `#${p.id}`, year: p.year })),
  { n: "", name: "Other", href: "#other", year: `${LEDGER.length} projects` },
];
