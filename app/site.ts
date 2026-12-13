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

export type Fig = { n: string; label: string };

/** The two course projects shown large, each with a picture of the real
 *  thing and its two headline figures. */
export const FEATURED: (Project & { figs: Fig[]; points: string[] })[] = [
  {
    id: "racetix",
    name: "RaceTix",
    year: "2026",
    tag: "CS 4310 · team of three",
    line: "A concert ticketing server written in C11 with pthreads and atomics. The site runs the real binaries behind a live seat map.",
    figs: [
      { n: "50,000", label: "buyers in one sale rush" },
      { n: "20,276", label: "seats on the live map" },
    ],
    points: ["Broken and fixed builds for oversell, deadlock and livelock"],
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
    figs: [
      { n: "125×", label: "faster than the CPU" },
      { n: "0.36 s", label: "for one million orbits" },
    ],
    points: ["40× faster than the CPU with CUDA alone", "Measured on an NVIDIA A40"],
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

/** Frames in each project's recording (public/work/live/<id>/00.webp and up):
 *  the pictures play through them as the reader scrolls. */
export const LIVE_FRAMES = 36;

/** How many projects the page holds in all. */
export const TOTAL = 1 + FEATURED.length + LEDGER.length;

/** The contents list on the first screen: the main three, each with a
 *  small picture and one line, and the rest as one "Other" row. */
export const CONTENTS: { name: string; line: string; href: string; shot?: "trivela" | "racetix" | "asteroid" }[] = [
  { name: "Trivela", line: "A football research site", href: "#trivela", shot: "trivela" },
  { name: "RaceTix", line: "A concurrent ticketing server in C", href: "#racetix", shot: "racetix" },
  { name: "Asteroid orbit simulation", line: "Monte Carlo orbits on a GPU", href: "#asteroid", shot: "asteroid" },
  { name: "Other", line: "Video streaming, a library app, a match companion", href: "#other" },
];
