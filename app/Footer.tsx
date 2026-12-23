import Link from "next/link";
import { GITHUB, TRIVELA_URL } from "./site";

/* THE CLOSING BAND, shared by every page: who, where the code is, and
   the three main projects once more. Addresses start with a slash so the same
   markup works from / and from /asteroid. */
export default function Footer() {
  return (
    <footer className="foot">
      <div className="wrap">
        <div className="foot-in">
          <div className="foot-copy" data-reveal="children">
            <p className="foot-name">Son Nguyen</p>
            <p className="body">Computer science at Cal Poly Pomona. Most of this code is public on GitHub.</p>
            <p className="acts">
              <a className="btn" href={GITHUB}>See the code on GitHub <span className="arr" aria-hidden>→</span></a>
            </p>
          </div>
          <ul className="foot-list" aria-label="Main projects" data-reveal="children">
            {/* this one leaves the site (Trivela has its own); a screen reader hears so, since "Trivela" in the top bar goes to the section here */}
            <li><a href={TRIVELA_URL}><span>Trivela<span className="sr-only">, the live site</span></span><span className="arr" aria-hidden>→</span></a></li>
            <li><Link href="/#racetix"><span>RaceTix</span><span className="arr" aria-hidden>→</span></Link></li>
            <li><Link href="/asteroid"><span>Asteroid orbit simulation</span><span className="arr" aria-hidden>→</span></Link></li>
            <li><Link href="/#other"><span>Other projects</span><span className="arr" aria-hidden>→</span></Link></li>
          </ul>
        </div>
        <div className="foot-end">
          <p className="meta">Cal Poly Pomona · 2026</p>
          <a className="link" href="#top">Back to the top <span className="arr" aria-hidden>↑</span></a>
        </div>
      </div>
    </footer>
  );
}
