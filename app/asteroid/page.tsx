import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import heatmap from "../../public/asteroid/heatmap.webp";
import hist from "../../public/asteroid/distance-hist.webp";
import accuracy from "../../public/asteroid/surrogate-accuracy.webp";
import { GITHUB } from "../site";
import JsonLd, { SITE_ID } from "../JsonLd";
import { METHODS, RUNS } from "./data";
import SpeedupChart from "./SpeedupChart";
import DemoFrame from "./DemoFrame";
import SimLoop from "./SimLoop";
import AsteroidSim from "../AsteroidSim";
import simStill from "../../public/work/asteroid-demo.webp";
import Footer from "../Footer";
import ScrollEffects from "../ScrollEffects";

/* EVERY FIGURE HERE comes from the project itself: its README results
   table, its benchmark plots, its poster and src/gpu_montecarlo.cu.
   Where the README and the poster disagree (velocity spread), the page
   follows the code that produced the results. */

const REPO = "https://github.com/SonNguyen2914/cuda-asteroid-simulation";
const TITLE = "Asteroid orbit simulation on a GPU · Son Nguyen";
const DESCRIPTION =
  "A Monte Carlo asteroid close-approach simulation run three ways: CPU, CUDA on an NVIDIA A40, and a neural network surrogate. One million orbits in 0.36 seconds.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/asteroid" },
  // the share picture is app/asteroid/opengraph-image.png
  openGraph: { title: TITLE, description: DESCRIPTION, url: "/asteroid", type: "article", siteName: "Son Nguyen" },
  // without this the page would carry the home page's title and words on X (the layout sets them there)
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
};

function Arrow() {
  return <span className="arr" aria-hidden>→</span>;
}

const SETTINGS: [string, string][] = [
  ["Hardware", "NVIDIA A40, 48 GB, on NCSA Delta, CUDA 12.8"],
  ["Bodies", "Sun and Earth, Newtonian gravity"],
  ["Asteroid", "Near-Earth orbit at 0.9 AU"],
  ["Integration", "Fourth-order Runge-Kutta, 730 steps of half a day"],
  ["Close approach", "Within 0.05 AU of Earth, about 7.48 million km"],
  ["Position spread", "10,000 km, one standard deviation"],
  ["Velocity spread", "200 m/s, one standard deviation"],
  ["Training set", "500,000 simulated orbits"],
];

export default function Asteroid() {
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
        {/* 1 · what it is, and the headline figure */}
        <section className="hero p-hero">
          <div className="wrap hero-in">
            <div className="hero-copy enter">
              <p className="meta">CS 4220 GPU Computing · Cal Poly Pomona · 2026</p>
              <h1>Asteroid orbit simulation on a GPU</h1>
              <p className="lede lede-wide">
                A Monte Carlo simulation that estimates how likely an asteroid is to pass close to
                Earth, run three ways: on a CPU, in CUDA on a GPU, and through a neural network
                trained on the GPU&rsquo;s own results.
              </p>
              <dl className="figs">
                <div><dt>125×</dt><dd>faster than the CPU</dd></div>
                <div><dt>0.36 s</dt><dd>for one million orbits</dd></div>
              </dl>
              <p className="acts">
                <a className="btn" href="#demo">Try the 3D demo <Arrow /></a>
                <a className="link" href={REPO}>Read the code <Arrow /></a>
              </p>
            </div>
            {/* the project's own model, live: the same simulation as the home page's scene, played on a clock */}
            <div className="enter enter-2">
              <SimLoop>
                <Image src={simStill} alt="The simulation: thousands of copies of one asteroid, spread into an arc, passing the Earth" sizes="(min-width: 1000px) 40vw, 100vw" priority />
                <AsteroidSim />
              </SimLoop>
            </div>
          </div>
        </section>

        {/* 2 · the question */}
        <section className="p-sec">
          <div className="wrap p-two">
            <div className="p-copy" data-reveal="children">
              {/* the figures in this section are the 500,000-orbit run's; the million is the timed run, in the next section */}
              <h2>One asteroid, simulated 500,000 times</h2>
              <p className="body">
                A measured asteroid position always carries some error. So the simulation starts
                many copies of the same asteroid, each nudged slightly in position and speed,
                follows every one for a year, and counts how many pass within 0.05 AU of Earth.
              </p>
              <ul className="points">
                <li>49,510 of 500,000 orbits passed that close</li>
                <li>About 9.9%, the same from all three methods</li>
              </ul>
            </div>
            <div className="p-figs">
              <div className="shot shot-light">
                <Image src={heatmap} alt="Scatter plot: each dot is one simulated orbit, placed by how far its start was nudged and coloured by how close it came to Earth" sizes="(min-width: 1000px) 28vw, 100vw" />
              </div>
              <div className="shot shot-light">
                <Image src={hist} alt="Two histograms of closest-approach distance: all 500,000 orbits, and the 9.9% that passed within 0.05 AU" sizes="(min-width: 1000px) 56vw, 100vw" />
              </div>
            </div>
          </div>
        </section>

        {/* 3 · the measurement */}
        <section className="p-sec p-alt">
          <div className="wrap">
            <h2 className="sec sec-wide" data-reveal>Three ways to run a million orbits</h2>
            <div className="p-two p-two-top">
              <div className="tbl-wrap">
                <table className="tbl">
                  <thead>
                    <tr><th scope="col">Method</th><th scope="col">1M orbits</th><th scope="col">Orbits per second</th><th scope="col">Speedup</th></tr>
                  </thead>
                  <tbody>
                    {METHODS.map((m) => (
                      <tr key={m.name}><th scope="row">{m.name}</th><td>{m.time}</td><td>{m.rate}</td><td>{m.speed}</td></tr>
                    ))}
                  </tbody>
                </table>
                <p className="body p-note">
                  The GPU only pays off with enough work: at 1,000 orbits it is 2× faster, at
                  100,000 it is 38×.
                </p>
                <details className="more">
                  <summary>Speedup at every run size</summary>
                  <table className="tbl tbl-sm">
                    <thead><tr><th scope="col">Simulations</th><th scope="col">GPU RK4</th><th scope="col">GPU neural network</th></tr></thead>
                    <tbody>{RUNS.map((r) => <tr key={r.n}><th scope="row">{r.n}</th><td>{r.rk4}×</td><td>{r.nn}×</td></tr>)}</tbody>
                  </table>
                </details>
              </div>
              <SpeedupChart />
            </div>
          </div>
        </section>

        {/* 4 · the surrogate */}
        <section className="p-sec">
          <div className="wrap p-two p-flip">
            <div className="shot shot-light">
              <Image src={accuracy} alt="Neural network prediction plotted against the RK4 result: the points lie on the diagonal" sizes="(min-width: 1000px) 56vw, 100vw" />
            </div>
            <div className="p-copy" data-reveal="children">
              <h2>A network in place of 730 physics steps</h2>
              <p className="body">
                The GPU run produced 500,000 pairs of starting state and closest distance. A small
                network learned that mapping in PyTorch, and its weights were exported to a
                hand-written CUDA kernel, so each GPU thread answers in one forward pass.
              </p>
              <ul className="points">
                <li>Six inputs, layers of 128, 128 and 64, one output</li>
                <li>25,729 parameters, trained for 200 epochs</li>
                <li>R² of 0.999999 against the RK4 result</li>
              </ul>
            </div>
          </div>
        </section>

        {/* 5 · the thing itself */}
        <section className="flag p-demo" id="demo">
          <div className="wrap">
            <div className="p-demo-head" data-reveal="children">
              <h2>Launch one yourself</h2>
              <p className="body">
                Drag on the scene to launch an asteroid, or press Aim at Earth for one on an impact
                course. Right-drag turns the view, and the wheel zooms once you have clicked it; on a
                phone, one finger launches and two fingers turn and zoom. Monte Carlo sprays copies of
                your last launch.
              </p>
            </div>
            <div className="demo-frame">
              <DemoFrame />
            </div>
            <p className="acts">
              <a className="link" href="/asteroid/demo.html">Open the demo full screen <Arrow /></a>
            </p>
          </div>
        </section>

        {/* 6 · the settings, for anyone repeating it */}
        <section className="p-sec">
          <div className="wrap p-two p-two-top">
            <div className="p-copy" data-reveal="children">
              <h2>Run settings</h2>
              <p className="acts">
                <a className="btn" href={REPO}>Read the code <Arrow /></a>
                <a className="link" href="/asteroid/poster.pdf">Read the poster <Arrow /></a>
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

      <JsonLd data={{ "@type": "SoftwareSourceCode", name: TITLE.split(" · ")[0], description: DESCRIPTION, url: "https://namson.dev/asteroid", codeRepository: REPO, isPartOf: { "@type": "WebSite", "@id": SITE_ID, name: "Son Nguyen", url: "https://namson.dev/" } }} />
      <ScrollEffects />
    </>
  );
}
