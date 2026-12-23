import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import shot from "../../public/work/racetix.webp";
import { GITHUB } from "../site";
import JsonLd, { PERSON_ID, SITE_ID } from "../JsonLd";
import { MACHINE, OVERSELL, RUSH, STRESS, TSAN } from "./data";
import SeatmapChart from "./SeatmapChart";
import Footer from "../Footer";
import ScrollEffects from "../ScrollEffects";

/* RACETIX'S RESULTS. EVERY FIGURE HERE is the project's own, from its
   docs/tables.md by way of ./data.ts (checked against that file by
   script, figure by figure, 2026-12-23). The words say only what the
   numbers beside them show; where a sentence compares two figures, both
   are in the table under it. PROPOSED to Son on the preview: he has not
   asked for this page. */

const REPO = "https://github.com/SonNguyen2914/cs4310-ticketing";
const SITE = "https://cs4310.namson.dev";
const TITLE = "RaceTix: a concurrent ticketing server in C · Son Nguyen";
const DESCRIPTION =
  "A concert ticketing server in C11 with four concurrency bugs built in on purpose, each with a fix measured against it: oversell, hold timer, deadlock and livelock.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/racetix" },
  openGraph: { title: TITLE, description: DESCRIPTION, url: "/racetix", type: "article", siteName: "Son Nguyen" },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
};

function Arrow() {
  return <span className="arr" aria-hidden>→</span>;
}

const SETTINGS: [string, string][] = [
  ["Language", "C11, one thread per connection"],
  ["Libraries", "libc, pthreads and stdatomic.h, nothing else linked"],
  ["Builds", "Nine: five broken, four fixed"],
  ["Machine", MACHINE],
  ["Figures", "The median of five runs each; stress is 50 runs each"],
  ["The live site", "17,600 seats, 2,400 floor tickets and 23 suites"],
];

export default function RaceTix() {
  return (
    <>
      <header className="top" data-top>
        <div className="wrap top-in">
          <Link className="name" href="/">Son Nguyen</Link>
          <nav aria-label="Sections">
            <Link href="/#work">All projects</Link>
            <a href={GITHUB}>GitHub</a>
          </nav>
        </div>
      </header>

      <main id="main" tabIndex={-1}>
        {/* 1 · what it is */}
        <section className="hero p-hero">
          <div className="wrap hero-in">
            <div className="hero-copy enter">
              <p className="meta">CS 4310 · Cal Poly Pomona · 2026</p>
              <h1>RaceTix, a concurrent ticketing server in C</h1>
              <p className="lede lede-wide">
                Many buyers reserve, confirm and cancel seats at the same moment. The project builds
                four concurrency bugs in on purpose, each with a build that fails on demand, and
                measures a fix against every one.
              </p>
              <dl className="figs">
                <div><dt>0.615 s</dt><dd>for 50,000 buyers, compare-and-swap build</dd></div>
                <div><dt>{STRESS.failed} of {STRESS.runs}</dt><dd>stress runs failed, for every fix</dd></div>
              </dl>
              <p className="acts">
                <a className="btn" href={SITE}>Open RaceTix <Arrow /></a>
                <a className="link" href={REPO}>Read the code <Arrow /></a>
              </p>
            </div>
            <div className="shot shot-dark enter enter-2">
              <Image src={shot} alt="The RaceTix seat map during a live sale, with tickets left by price" sizes="(min-width: 1000px) 40vw, 100vw" priority />
            </div>
          </div>
        </section>

        {/* 2 · the first bug, measured */}
        <section className="p-sec">
          <div className="wrap">
            <h2 className="sec sec-wide" data-reveal>Two buyers, one seat</h2>
            <div className="p-stack">
              <div className="p-copy" data-reveal="children">
                <p className="body">
                  Two buyers can both pass the check that a seat is free before either one marks it
                  sold. The broken build lets that happen. In the oversell test, four seats with
                  every client trying all four each round, it oversold in 5 of 5 runs.
                </p>
                <ul className="points">
                  <li>A mutex, or one compare-and-swap, and no run oversells</li>
                  <li>All three builds run within about 3% of each other</li>
                </ul>
              </div>
              <div className="tbl-wrap">
                <table className="tbl tbl-even">
                  <thead>
                    <tr><th scope="col">Clients</th><th scope="col" className="txt">Build</th><th scope="col" className="opt">Reservations per second</th><th scope="col">Oversells per 10,000</th><th scope="col">Runs that oversold</th></tr>
                  </thead>
                  <tbody>
                    {OVERSELL.map((r) => (
                      <tr key={`${r.clients}-${r.build}`}><th scope="row">{r.clients}</th><td className="txt">{r.build}</td><td className="opt">{r.rate}</td><td>{r.per10k}</td><td>{r.runs}</td></tr>
                    ))}
                  </tbody>
                </table>
                <p className="body p-note">5,000 rounds a run. Each figure is the median of five runs.</p>
              </div>
            </div>
          </div>
        </section>

        {/* 3 · what the fix costs */}
        <section className="p-sec p-alt">
          <div className="wrap p-two p-two-top">
            <div className="p-copy" data-reveal="children">
              <h2>What each fix costs</h2>
              <p className="body">
                Over the network the two fixes cost about the same. Take the network away, the seat map
                alone reserving and cancelling a million times a thread, and they part. On one
                thread the mutex does 78.5 million operations a second and compare-and-swap 244.3
                million. On eight threads the mutex falls to 11.1 million; compare-and-swap holds
                214.3 million.
              </p>
              <ul className="points">
                <li>5,000 seats, one million operations a thread</li>
                <li>The median of the repeated runs</li>
              </ul>
            </div>
            <SeatmapChart />
          </div>
        </section>

        {/* 4 · the assignment's scenario */}
        <section className="p-sec">
          <div className="wrap">
            <h2 className="sec sec-wide" data-reveal>50,000 buyers, 5,000 seats</h2>
            <div className="p-stack">
              <div className="p-copy" data-reveal="children">
                <p className="body">
                  The on-sale rush: 50,000 buyers over 128 connections, each after up to eight
                  random seats. With natural timing, even the broken build sells exactly 5,000.
                  Widen the gap between a seat&rsquo;s check and its sale and it issues 5,025
                  tickets for 5,000 seats, in 5 of 5 runs.
                </p>
                <ul className="points">
                  <li>The mutex build stays right, at 1.738 s</li>
                  <li>Compare-and-swap stays right, at 0.623 s</li>
                </ul>
              </div>
              <div className="tbl-wrap">
                <table className="tbl tbl-even">
                  <thead>
                    <tr><th scope="col">Load</th><th scope="col" className="txt">Build</th><th scope="col">Time</th><th scope="col">Tickets issued</th><th scope="col" className="opt">Runs that oversold</th></tr>
                  </thead>
                  <tbody>
                    {RUSH.map((r) => (
                      <tr key={`${r.setting}-${r.build}`}><th scope="row">{r.setting}</th><td className="txt">{r.build}</td><td>{r.time}</td><td>{r.tickets}</td><td className="opt">{r.oversold}</td></tr>
                    ))}
                  </tbody>
                </table>
                <p className="body p-note">Each figure is the median of five runs.</p>
              </div>
            </div>
          </div>
        </section>

        {/* 5 · proof that the fixes hold, and what a tool does not see */}
        <section className="p-sec p-alt">
          <div className="wrap">
            <h2 className="sec sec-wide" data-reveal>Fifty runs of every fix</h2>
            <div className="p-stack">
              <div className="p-copy" data-reveal="children">
                <p className="body">
                  Every fixed build was run against every test that applies to it, {STRESS.runs} times
                  each on a fresh server, with natural timing and again with the race window widened:
                  {" "}{STRESS.pairs} pairings, {STRESS.failed} failed runs.
                </p>
                <p className="body">
                  ThreadSanitizer flags the oversell build and the deadlock build and passes all four
                  fixes. It does not flag the hold-timer race or the livelock: those two use only
                  atomics and trylock, so they are not data races, and each has a test of its own.
                </p>
              </div>
              <div className="tbl-wrap">
                <table className="tbl tbl-even">
                  <thead>
                    <tr><th scope="col">Build</th><th scope="col">Data races</th><th scope="col">Lock-order inversions</th><th scope="col" className="txt">ThreadSanitizer</th></tr>
                  </thead>
                  <tbody>
                    {TSAN.map((r) => (
                      <tr key={r.build}><th scope="row">{r.build}</th><td>{r.races}</td><td>{r.inversions}</td><td className="txt">{r.note}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </section>

        {/* 6 · the settings, and where the rest is */}
        <section className="p-sec">
          <div className="wrap p-two p-two-top">
            <div className="p-copy" data-reveal="children">
              <h2>How it was run</h2>
              <p className="acts">
                <a className="btn" href={`${REPO}/blob/main/docs/tables.md`}>Read every table <Arrow /></a>
                <a className="link" href={REPO}>Read the code <Arrow /></a>
              </p>
              <p className="body p-note">
                RaceTix is a demo: no real tickets are sold, and it is not affiliated with any venue
                or artist.
              </p>
            </div>
            <dl className="settings">
              {SETTINGS.map(([k, v]) => (
                <div key={k}><dt>{k}</dt><dd>{v}</dd></div>
              ))}
            </dl>
          </div>
        </section>
      </main>

      <Footer />

      <JsonLd data={{ "@type": "SoftwareSourceCode", name: TITLE.split(" · ")[0], description: DESCRIPTION, url: "https://namson.dev/racetix", codeRepository: REPO, isPartOf: { "@type": "WebSite", "@id": SITE_ID, name: "Son Nguyen", url: "https://namson.dev/" }, programmingLanguage: "C", author: { "@type": "Person", "@id": PERSON_ID, name: "Son Nguyen", url: "https://namson.dev/" } }} />
      <ScrollEffects />
    </>
  );
}
