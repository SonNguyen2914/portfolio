import Image from "next/image";
import trivelaShot from "../public/work/trivela.webp";
import racetixShot from "../public/work/racetix.webp";
import asteroidShot from "../public/work/asteroid-demo.webp";
import Footer from "./Footer";
import ScrollEffects from "./ScrollEffects";
import { CONTENTS, FEATURED, GITHUB, LEDGER, LIVE_FRAMES, TOTAL, TRIVELA_URL, type LinkT } from "./site";

const SHOTS = { trivela: trivelaShot, racetix: racetixShot, asteroid: asteroidShot } as const;
const SHOT_ALT: Record<string, string> = {
  racetix: "The RaceTix seat map during a live sale, with tickets left by price",
  asteroid: "The project's 3D demo: two sprays of simulated asteroids sweeping past Earth's orbit around the Sun",
};

function Arrow() {
  return <span className="arr" aria-hidden>→</span>;
}

/* "Read the code" appears once per project: each carries the project's
   name for screen readers, so a list of links tells them apart. */
function Links({ links, of, first = "btn" }: { links: LinkT[]; of: string; first?: "btn" | "link" }) {
  if (!links.length) return null;
  return (
    <p className="acts">
      {links.map((l, i) => (
        <a key={l.href} className={i === 0 && first === "btn" ? "btn" : "link"} href={l.href}>
          <span>{l.label}{l.label.includes(of) ? null : <span className="sr"> ({of})</span>}</span> <Arrow />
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
          <a className="name" href="#top" aria-label="Son Nguyen, back to the top">Son Nguyen</a>
          <nav aria-label="Sections">
            <a href="#trivela">Trivela</a>
            <a href="#work">Projects</a>
            <a href={GITHUB}>GitHub</a>
          </nav>
        </div>
      </header>

      <main id="main" tabIndex={-1}>
        {/* 1 · WHO AND WHAT, with every project in view as a picture large
            enough to read */}
        <section className="hero">
          <div className="wrap hero-in">
            <div className="hero-copy enter">
              <p className="meta">Computer science · Cal Poly Pomona</p>
              <h1>Software projects by Son Nguyen</h1>
              <p className="lede">
                {TOTAL} projects from 2025 and 2026: a football research site, a concurrent
                ticketing server and a GPU simulation among them.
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
                    {c.shot ? (
                      <span className="thumb"><Image src={SHOTS[c.shot]} alt="" sizes="(min-width: 2200px) 300px, 240px" /></span>
                    ) : (
                      <span className="thumb thumb-count" aria-hidden>+{LEDGER.length}</span>
                    )}
                    <span className="cmain">
                      <span className="cname">{c.name}</span>{" "}
                      <span className="cline">{c.line}</span>
                    </span>
                    <span className="go" aria-hidden>→</span>
                  </a>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* 2 · THE MAIN PROJECT, on the dark panel: heading across the top,
            the picture large under it with the words beside it. On a
            desktop the section holds for one screen of scroll while its
            picture settles into place (app/scroll.ts, "pin"). */}
        <section className="flag" id="trivela">
          <div className="flag-stage">
          <div className="wrap flag-wrap">
            <h2 className="flag-title" data-rise-group data-rise>Trivela, a football research site</h2>
            <div className="flag-in">
              <a className="shot shot-dark" href={TRIVELA_URL} tabIndex={-1} data-live="trivela" data-frames={LIVE_FRAMES}>
                <Image src={trivelaShot} alt="Trivela's first screen: clubs and national teams plotted by rating" sizes="(min-width: 1000px) 75vw, 100vw" priority />
              </a>
              <div className="flag-copy" data-rise-group="children">
                <div className="flag-intro">
                  <p className="body">
                    Trivela reads every match in eleven football competitions against the real market:
                    before kickoff, in play, and after the whistle.
                  </p>
                  <p className="meta">01 · 2026 · main project</p>
                </div>
                <div className="flag-do">
                  <ul className="points">
                    <li>Club and national teams, each on its own rating scale</li>
                    <li>Model output labelled shadow, never advice</li>
                    <li>Next.js in front, FastAPI and Postgres behind</li>
                  </ul>
                  <p className="acts">
                    <a className="btn" href={TRIVELA_URL}>Open Trivela <Arrow /></a>
                    <a className="link" href="https://github.com/SonNguyen2914/namson-dev"><span>Read the code<span className="sr"> (Trivela)</span></span> <Arrow /></a>
                  </p>
                </div>
              </div>
            </div>
          </div>
          </div>
        </section>

        {/* 3 · TWO COURSE PROJECTS, one screen each, picture on alternate sides */}
        <section className="work" id="work" aria-label="Course projects">
          {FEATURED.map((p, i) => (
            <article className={`feat${i % 2 ? " alt" : " flip"}`} id={p.id} key={p.id}>
              <div className="wrap feat-in">
                <a className="shot shot-dark" href={p.links[0].href} tabIndex={-1} data-unfold data-live={p.id} data-frames={LIVE_FRAMES}>
                  <Image src={SHOTS[p.id as "racetix" | "asteroid"]} alt={SHOT_ALT[p.id]} sizes="(min-width: 1000px) 52vw, 100vw" />
                </a>
                <div className="feat-copy" data-rise-group="children">
                  <h2>{p.name}</h2>
                  <p className="body">{p.line}</p>
                  <dl className="figs">
                    {p.figs.map((f) => (
                      <div key={f.n}><dt>{f.n}</dt><dd>{f.label}</dd></div>
                    ))}
                  </dl>
                  <ul className="points">{p.points.map((t) => <li key={t}>{t}</li>)}</ul>
                  <Links links={p.links} of={p.name} />
                  <p className="meta">{String(i + 2).padStart(2, "0")} · {p.year} · {p.tag}</p>
                </div>
              </div>
            </article>
          ))}
        </section>

        {/* 4 · THE REST, three across */}
        <section className="rest" id="other">
          <div className="wrap">
            <h2 className="sec" data-rise-group data-rise>Other projects</h2>
            <ul className="ledger" data-rise-group="children">
              {LEDGER.map((p, i) => (
                <li id={p.id} key={p.id}>
                  <p className="l-top"><span className="num">{String(i + 2 + FEATURED.length).padStart(2, "0")} · {p.tag}</span><span className="num">{p.year}</span></p>
                  <h3>{p.name}</h3>
                  <p className="body">{p.line}</p>
                  <Links links={p.links} of={p.name} first="link" />
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>

      <Footer />
      <ScrollEffects />
    </>
  );
}
