import type { Metadata } from "next";
import Link from "next/link";
import Footer from "./Footer";
import ScrollEffects from "./ScrollEffects";
import { GITHUB } from "./site";

/* No canonical address here: the layout's ("/") would otherwise be handed down, and a wrong address would tell a
   search engine it is the home page. */
export const metadata: Metadata = { title: "Page not found · Son Nguyen", alternates: {} };

/* A WRONG ADDRESS lands here: say so, and offer the way back. */
export default function NotFound() {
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
        <section className="hero">
          <div className="wrap">
            <div className="hero-copy">
              <p className="meta">Error 404</p>
              <h1>There is no page at this address</h1>
              <p className="lede lede-wide">The address may be mistyped, or the page may have moved. Every project is on the home page.</p>
              <p className="acts">
                <Link className="btn" href="/">See all projects <span className="arr" aria-hidden>→</span></Link>
              </p>
            </div>
          </div>
        </section>
      </main>
      <Footer />
      <ScrollEffects />
    </>
  );
}
