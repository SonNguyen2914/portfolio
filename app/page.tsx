import Image from "next/image";
import trivelaShot from "../public/work/trivela.webp";
import racetixShot from "../public/work/racetix.webp";
import asteroidShot from "../public/work/asteroid.webp";
import courseShot from "../public/work/cs4800.webp";
import { CONTENTS, FEATURED, GITHUB, LEDGER, TRIVELA_URL, type LinkT } from "./site";

const SHOTS = { racetix: racetixShot, asteroid: asteroidShot, "course-app": courseShot } as const;
const SHOT_ALT: Record<string, string> = {
  racetix: "The RaceTix seat map during a live sale, with tickets left by price",
  asteroid: "Scatter plot of closest-approach distances from the Monte Carlo runs",
  "course-app": "The course app's board screen",
};

function Arrow() {
  return <span className="arr" aria-hidden>→</span>;
}

function Links({ links, first = "btn" }: { links: LinkT[]; first?: "btn" | "link" }) {
  if (!links.length) return null;
  return (
    <p className="acts">
      {links.map((l, i) => (
        <a key={l.href} className={i === 0 && first === "btn" ? "btn" : "link"} href={l.href}>
          {l.label} <Arrow />
        </a>
      ))}
    </p>
  );
}

export default function Home() {
  return (
    <>
      <header className="top">
        <div className="wrap top-in">
          <a className="name" href="#top">Son Nguyen</a>
          <nav aria-label="Sections">
            <a href="#trivela">Trivela</a>
            <a href="#work">Projects</a>
            <a href={GITHUB}>GitHub</a>
          </nav>
        </div>
      </header>

      <main id="top">
        {/* 1 · WHO AND WHAT, with the whole list in view */}
        <section className="hero">
          <div className="wrap hero-in">
            <div className="hero-copy enter">
              <p className="meta">Computer science · Cal Poly Pomona</p>
              <h1>Software projects by Son Nguyen</h1>
              <p className="lede">
                {CONTENTS.length} projects from 2025 and 2026: a football research site, a concurrent
                ticketing server, GPU simulation and AI agents.
              </p>
              <p className="acts">
                <a className="btn" href={TRIVELA_URL}>Open Trivela <Arrow /></a>
                <a className="link" href="#work">See all projects <Arrow /></a>
              </p>
            </div>
            <ol className="toc enter enter-2" aria-label="All projects">
              {CONTENTS.map((c) => (
                <li key={c.href}>
                  <a href={c.href}>
                    <span className="num">{c.n}</span>
                    <span className="cname">{c.name}</span>
                    <span className="yr">{c.year}</span>
                  </a>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* 2 · THE MAIN PROJECT, on the dark panel */}
        <section className="flag" id="trivela">
          <div className="wrap flag-in">
            <a className="shot shot-dark" href={TRIVELA_URL} aria-label="Open Trivela">
              <Image src={trivelaShot} alt="Trivela's first screen: clubs and national teams plotted by rating" sizes="(min-width: 1000px) 56vw, 100vw" priority />
            </a>
            <div className="flag-copy">
              <p className="meta">01 · 2026 · main project</p>
              <h2>Trivela, a football research site</h2>
              <p className="body">
                Trivela reads every match in eleven football competitions against the real market:
                before kickoff, in play, and after the whistle.
              </p>
              <ul className="points">
                <li>Club and national teams, each on its own rating scale</li>
                <li>Model output labelled shadow, never advice</li>
                <li>Next.js in front, FastAPI and Postgres behind</li>
              </ul>
              <p className="acts">
                <a className="btn" href={TRIVELA_URL}>Open Trivela <Arrow /></a>
                <a className="link" href="https://github.com/SonNguyen2914/namson-dev">Read the code <Arrow /></a>
              </p>
            </div>
          </div>
        </section>

        {/* 3 · THREE MORE, each beside a picture of the real thing */}
        <section className="work" id="work">
          <div className="wrap">
            <h2 className="sec">Course projects with something to open</h2>
            {FEATURED.map((p, i) => (
              <article className={`feat${i % 2 ? " flip" : ""}`} id={p.id} key={p.id}>
                <div className={`shot${p.id === "asteroid" ? " shot-light" : " shot-dark"}`}>
                  <Image src={SHOTS[p.id as keyof typeof SHOTS]} alt={SHOT_ALT[p.id]} sizes="(min-width: 1000px) 52vw, 100vw" />
                </div>
                <div className="feat-copy">
                  <p className="meta">{String(i + 2).padStart(2, "0")} · {p.year} · {p.tag}</p>
                  <h3>{p.name}</h3>
                  <p className="body">{p.line}</p>
                  <ul className="points">{p.points.map((t) => <li key={t}>{t}</li>)}</ul>
                  <Links links={p.links} />
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* 4 · THE REST, as one ledger */}
        <section className="rest" id="more">
          <div className="wrap">
            <h2 className="sec">Agents, tools and coursework</h2>
            <ul className="ledger">
              {LEDGER.map((p, i) => (
                <li id={p.id} key={p.id}>
                  <span className="num">{String(i + 2 + FEATURED.length).padStart(2, "0")}</span>
                  <div className="l-main">
                    <h3>{p.name}</h3>
                    <p className="body">{p.line}</p>
                  </div>
                  <p className="meta l-meta">{p.year} · {p.tag}</p>
                  <div className="l-links"><Links links={p.links} first="link" /></div>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>

      <footer className="foot">
        <div className="wrap foot-in">
          <p className="name">Son Nguyen</p>
          <p className="foot-links">
            <a className="link" href={GITHUB}>See the code on GitHub <Arrow /></a>
          </p>
          <p className="meta">Cal Poly Pomona · 2026</p>
        </div>
      </footer>
    </>
  );
}
