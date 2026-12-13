import Image from "next/image";
import trivelaShot from "../public/work/trivela.webp";
import racetixShot from "../public/work/racetix.webp";
import asteroidShot from "../public/work/asteroid-demo.webp";
import Footer from "./Footer";
import AsteroidSim from "./AsteroidSim";
import ScrollEffects from "./ScrollEffects";
import TrivelaHero from "./trivela-hero/TrivelaHero";
import { CONTENTS, GITHUB, LEDGER, SCENES, TOTAL, TRIVELA_URL, type LinkT, type Scene } from "./site";

const SHOTS = { trivela: trivelaShot, racetix: racetixShot, asteroid: asteroidShot } as const;

function Arrow() {
  return <span className="arr" aria-hidden>→</span>;
}

/* "Read the code" appears once per project: each carries the project's
   name for screen readers, so a list of links tells them apart. */
function Links({ links, of, first = "btn" }: { links: LinkT[]; of: string; first?: "btn" | "link" }) {
  if (!links.length) return null;
  return (
    <p className="acts" data-reveal>
      {links.map((l, i) => (
        <a key={l.href} className={i === 0 && first === "btn" ? "btn" : "link"} href={l.href}>
          <span>{l.label}{l.label.includes(of) ? null : <span className="sr"> ({of})</span>}</span> <Arrow />
        </a>
      ))}
    </p>
  );
}

/* RACETIX'S OWN LOGO, the one its site opens with: the ticket slides in
   behind three streaks, the flag flickers and the X is drawn. The markup
   and the timings are the site's (cs4310-ticketing web/public/index.html
   and app.css); its letters are set in Manrope there, which this site
   does not carry, so they are a picture of that same setting. It plays
   when the scene arrives (app/scroll.ts adds `play`); without script or
   with reduced motion it stands still. */
function RaceTixLogo() {
  const chk = [[180, 14], [192, 14], [186, 20], [198, 20], [180, 26], [192, 26], [186, 32], [198, 32], [180, 38], [192, 38], [186, 44], [198, 44]];
  return (
    <svg className="rt-logo" viewBox="0 0 220 64" aria-hidden focusable="false" data-play>
      <g transform="skewX(-16)">
        <g className="lg-lines">
          <line x1="24" y1="20" x2="44" y2="20" />
          <line x1="33" y1="32" x2="44" y2="32" opacity=".7" />
          <line x1="30" y1="44" x2="44" y2="44" opacity=".4" />
        </g>
        <g className="lg-ticket">
          <path d="M58 8H210a6 6 0 0 1 6 6V26a6 6 0 0 0 0 12V50a6 6 0 0 1-6 6H58a6 6 0 0 1-6-6V38a6 6 0 0 0 0-12V14a6 6 0 0 1 6-6Z" fill="#5b54e8" />
          <line className="lg-perf" x1="174" y1="12" x2="174" y2="52" />
          <g className="lg-chk" fill="#fff">{chk.map(([x, y]) => <rect key={`${x}-${y}`} x={x} y={y} width="6" height="6" />)}</g>
          <image href="/work/racetix-wordmark.webp" x="62" y="16" width="90" height="30" />
          <line className="lg-x1" x1="152.5" y1="29" x2="163.5" y2="39" />
          <line className="lg-x2" x1="163.5" y1="29" x2="152.5" y2="39" />
        </g>
      </g>
    </svg>
  );
}

/* A PROJECT AS A FULL-SCREEN SCENE. The stage is one screen: the
   project's own recording edge to edge on its own background, with the
   name over it. On a desktop the stage holds while the reader scrolls
   (app/scroll.ts): the name gives way and the recording plays, one frame
   per step of scroll. The words come after, on the same ground. Without
   script the name sits above a still picture and nothing is hidden. */
function ProjectScene({ s, first }: { s: Scene; first: boolean }) {
  const lede = s.lede.split("**");
  return (
    <section className="scene" id={s.id} aria-labelledby={`${s.id}-name`} data-dark
      style={{ "--stage": s.stage, "--ar": String(s.ratio) } as React.CSSProperties}>
      <div className="scene-track" data-scene>
        <div className="scene-stage">
          <div className="scene-head">
            <p className="scene-kind">{s.kind}</p>
            {s.id === "racetix" ? (
              <h2 className="scene-title scene-title-logo" id={`${s.id}-name`}><span className="sr">{s.name}</span><RaceTixLogo /></h2>
            ) : (
              <h2 className="scene-title" id={`${s.id}-name`}>{s.name}</h2>
            )}
            <p className="scene-tag">{s.tagline}</p>
          </div>
          {s.id === "asteroid" ? (
            /* the asteroid project: its own simulation, run in the browser and moved by the scroll */
            <div className="scene-media scene-media-sim" data-sim>
              <Image src={SHOTS.asteroid} alt={s.alt} sizes="100vw" />
              <AsteroidSim />
            </div>
          ) : s.frames ? (
            <a className="scene-media" href={s.links[0].href} tabIndex={-1} data-live={s.id} data-frames={s.frames}>
              <Image src={SHOTS[s.id as keyof typeof SHOTS]} alt={s.alt} sizes="100vw" priority={first} />
            </a>
          ) : (
            /* Trivela: not a recording but the landing page's own first screen, live */
            <div className="scene-media scene-media-live"><TrivelaHero /></div>
          )}
        </div>
      </div>
      <div className="wrap scene-body">
        <p className="scene-lede" data-reveal>
          {lede.map((t, i) => (i % 2 ? <strong key={i}>{t}</strong> : t))}
        </p>
        <div className={`scene-facts${s.figs.length ? "" : " scene-facts-one"}`}>
          {s.figs.length ? (
            <dl className="scene-figs">
              {s.figs.map((f) => (
                <div key={f.n} data-reveal><dt>{f.n}</dt><dd>{f.label}</dd></div>
              ))}
            </dl>
          ) : null}
          <ul className="points" data-reveal="children">{s.points.map((t) => <li key={t}>{t}</li>)}</ul>
        </div>
        <Links links={s.links} of={s.name} />
      </div>
    </section>
  );
}

export default function Home() {
  return (
    <>
      <header className="top" data-top>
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

        {/* 2 · THE MAIN PROJECT, then 3 · TWO COURSE PROJECTS: each a scene */}
        <ProjectScene s={SCENES[0]} first />
        <div id="work">
          {SCENES.slice(1).map((s) => <ProjectScene s={s} first={false} key={s.id} />)}
        </div>

        {/* 4 · THE REST, three across */}
        <section className="rest" id="other">
          <div className="wrap">
            <h2 className="sec" data-reveal>Other projects</h2>
            <ul className="ledger" data-reveal="children">
              {LEDGER.map((p, i) => (
                <li id={p.id} key={p.id}>
                  <p className="l-top"><span className="num">{String(i + 1 + SCENES.length).padStart(2, "0")} · {p.tag}</span><span className="num">{p.year}</span></p>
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
