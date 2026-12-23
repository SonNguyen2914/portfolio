"use client";

import { useEffect, useRef } from "react";

/* RACETIX, THE SITE ITSELF. Not a recording and not a copy: the scene
   holds the public demo site in a frame, so what the reader sees is the
   live sale, and what they do in it (hold a seat, check out) goes to the
   same C server as on the site.

   WHAT OF THE SITE IS SHOWN (Son, 2026-12-21 and 12-22): the part a
   buyer works in. Its notice line, the row that sets how many tickets and
   picks the best available, the seat map, and the box beside the map
   that holds your tickets and the count of tickets left. The site's own
   header and the event's title are left out; "Open in a tab" is the whole
   site. The frame is from another site, so those parts cannot be found
   from here: where they sit was measured on the site (2026-12-22) and is
   written down below. The cut starts at the notice line on purpose: when
   the box office is up and that line is gone, everything under it moves
   up by its height and the cut still shows all of it.

   IT IS USED WHERE IT STANDS, WITH NO BUTTON TO PRESS FIRST (Son, 12-22:
   "ofcourse I want to use RaceTix there"). But a frame inside a scrolling
   page must not trap the scroll: the seat map takes the wheel to zoom and
   a finger to pan, and a reader scrolling down the portfolio would stop
   dead on it. So:
     with a mouse   the frame is the reader's the moment the mouse moves on
                    it. A wheel turned while the pointer only happens to be
                    resting there still scrolls the page; it is handed back
                    when the pointer leaves the card.
     by touch       the frame is the reader's whenever the page has stood
                    still for a moment with the card on screen. While the
                    page is moving, a finger that lands on it goes on
                    scrolling the page.
     by keyboard    the frame is left out of the Tab order: inside it Tab
                    would walk the whole site, the parts cut out of view
                    included, before it came back to this page. A keyboard
                    reader has "Open in a tab", just before it, which is
                    the whole site.

   The site is fetched only when the scene is near. Without script, or
   with data saving on, the still picture stays, the bar says it is a
   picture, and the link leads to the site. */

export const RACETIX_SITE = "https://cs4310.namson.dev";

const STILL = "A picture of the site";
const LIVE = "The live site";
const OPENING = "Opening the live site";
/* THE SITE'S OWN LOADING SCREEN. For about a second and a half after it loads, the site covers itself with its
   logo, then fades that away (measured on cs4310.namson.dev, 12-22: the cover starts to go 1.5 s after the load
   event and is gone 0.3 s later). Shown at once, that put a second RaceTix logo right under the scene's own.
   So the window stays dark until the cover is on its way out, and the site fades in as its sale page appears. */
const SPLASH = 1800;

type View = { w: number; h: number; box: [number, number, number, number] };   // the site's window, and the part of it shown (x, y, width, height)
const WIDE: View = { w: 1280, h: 1100, box: [20, 210, 1240, 726] };            // notice, ticket row, map and the box beside it
const NARROW: View = { w: 430, h: 790, box: [16, 264, 398, 526] };             // the site's phone layout: the same, one under another (the window ends where the cut does, so what the site pins to its foot is in it)

export default function RaceTixLive({ children }: { children?: React.ReactNode }) {
  const strip = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const bar = strip.current, host = bar?.closest<HTMLElement>(".scene-media-frame"), unit = host?.querySelector<HTMLElement>(".frame-unit"), port = host?.querySelector<HTMLElement>(".frame-port");
    const frame = host?.querySelector<HTMLIFrameElement>("iframe"), cover = host?.querySelector<HTMLElement>(".frame-cover"), say = bar?.querySelector<HTMLElement>(".frame-say");
    if (!bar || !host || !unit || !port || !frame || !cover || !say || typeof IntersectionObserver === "undefined") return;
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (conn?.saveData) return;
    const touch = window.matchMedia("(hover: none), (pointer: coarse)").matches;

    let on = false, loaded = false, near = false, still = 0, gone = 0, lx = 0, ly = 0, top0 = 0;
    /* the window's opening has the shape of the part shown (globals.css); the site is scaled so that part fills it */
    const fit = () => {
      const pw = port.clientWidth;
      if (pw < 1) return;
      /* a phone on its side is short, not narrow: the tall phone cut made a sliver of a card there (146 px wide on a
         640x360 screen), so it gets the wide cut, as a tablet does (globals.css has the matching rule) */
      const lying = window.matchMedia("(orientation: landscape) and (max-height: 520px)").matches;
      const v = host.clientWidth < 700 && !lying ? NARROW : WIDE, [bx, by, bw] = v.box, k = pw / bw;
      frame.style.width = `${v.w}px`;
      frame.style.height = `${v.h}px`;
      frame.style.transform = `translate3d(${(-bx * k).toFixed(1)}px, ${(-by * k).toFixed(1)}px, 0) scale(${k.toFixed(4)})`;
    };
    fit();
    const sized = new ResizeObserver(fit);
    sized.observe(host); sized.observe(port);
    host.dataset.live = "";                         // the site is on its way: the picture that stands in for it goes
    say.textContent = OPENING;

    const set = (next: boolean) => {
      if (!loaded) next = false;
      if (on === next) return;
      on = next;
      host.dataset.frame = on ? "on" : "ready";
      cover.hidden = on;
      top0 = port.getBoundingClientRect().top;
    };
    // by touch: the reader's once the page has stood still with the card on screen
    const rest = () => { window.clearTimeout(still); still = window.setTimeout(() => { if (near) set(true); }, 450); };
    const onScroll = () => {
      if (touch) { set(false); rest(); }
      else if (on && Math.abs(port.getBoundingClientRect().top - top0) > 80) set(false);     // scrolled on by key or scroll bar while it was held
    };
    // with a mouse: the reader's the moment the mouse moves on it (a pointer merely resting there as the page scrolls under it does not count)
    const onEnter = (e: PointerEvent) => { lx = e.clientX; ly = e.clientY; gone = 0; };
    const onOver = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      gone += Math.abs(e.clientX - lx) + Math.abs(e.clientY - ly); lx = e.clientX; ly = e.clientY;
      if (gone > 6) set(true);
    };
    const onTap = () => set(true);                  // a tap or click that lands before either of those has happened
    const onAway = (e: PointerEvent) => { if (on && !touch && e.pointerType === "mouse" && e.target instanceof Node && !unit.contains(e.target)) set(false); };
    const onKey = (e: KeyboardEvent) => { if (on && e.key === "Escape") set(false); };
    /* a click that reached the frame takes the window's focus with it */
    const onBlur = () => window.setTimeout(() => { if (document.activeElement === frame) set(true); }, 0);
    /* until the site itself has arrived the bar says what is in the window: a picture */
    /* THE WAIT COUNTS ONLY WHILE THE WINDOW IS ON SCREEN. The site is fetched before the reader reaches it, and a
       browser does not run a frame that is off screen: its loading logo then plays when the card scrolls into
       view, however long ago it loaded (seen 12-22: revealed on a clock from the load alone, the logo was still
       playing in the card). So the clock starts when the site has loaded AND the window is in view, and starts
       over if the window leaves. */
    let arrive = 0, arrived = false, inView = false;
    const count = () => {
      window.clearTimeout(arrive);
      delete host.dataset.opening;
      if (!arrived || !inView || loaded) return;
      host.dataset.opening = "";                    // a thin line runs across the top of the window for as long as the wait (app/globals.css)
      arrive = window.setTimeout(() => { loaded = true; delete host.dataset.opening; host.dataset.frame = on ? "on" : "ready"; say.textContent = LIVE; if (touch) rest(); }, SPLASH);
    };
    const onLoad = () => { if (!frame.src) return; arrived = true; count(); };
    const inSight = new IntersectionObserver((es) => { inView = es[es.length - 1].isIntersecting; count(); });
    inSight.observe(port);

    frame.addEventListener("load", onLoad);
    cover.addEventListener("pointerenter", onEnter);
    cover.addEventListener("pointermove", onOver);
    cover.addEventListener("click", onTap);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("keydown", onKey);
    window.addEventListener("blur", onBlur);
    document.addEventListener("pointermove", onAway);
    const fetchIt = new IntersectionObserver((es) => {
      if (!es.some((e) => e.isIntersecting)) return;
      fetchIt.disconnect();
      /* IS THE SITE THERE AT ALL? A frame cannot say that its page failed: it "loads" the browser's own error
         page, and the card would show a grey sheet with a sad face under the words "The live site". So the site
         is asked first (an answer of any kind will do; from another site its content cannot be read, and need
         not be). No answer, and the picture stays, with the bar saying it is a picture. */
      fetch(RACETIX_SITE + "/", { mode: "no-cors", cache: "no-store" }).then(
        () => { if (host.isConnected) { frame.src = RACETIX_SITE + "/"; say.textContent = OPENING; } },
        () => { delete host.dataset.live; say.textContent = STILL; },
      );
    }, { rootMargin: "150% 0px 150% 0px" });
    fetchIt.observe(host);
    const seen = new IntersectionObserver((es) => {
      near = es[es.length - 1].intersectionRatio >= 0.6;
      if (!near) set(false); else if (touch) rest();
    }, { threshold: [0, 0.6, 1] });
    seen.observe(port);
    return () => {
      fetchIt.disconnect(); seen.disconnect(); sized.disconnect();
      window.clearTimeout(still);
      frame.style.width = frame.style.height = frame.style.transform = "";
      frame.removeEventListener("load", onLoad);
      cover.removeEventListener("pointerenter", onEnter);
      cover.removeEventListener("pointermove", onOver);
      cover.removeEventListener("click", onTap);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("blur", onBlur);
      document.removeEventListener("pointermove", onAway);
      window.clearTimeout(arrive); inSight.disconnect(); delete host.dataset.opening;
      on = false; frame.removeAttribute("src"); cover.hidden = false; say.textContent = STILL; delete host.dataset.frame; delete host.dataset.live;
    };
  }, []);

  return (
    <div className="frame-unit">
      <div className="frame-card">
        <div ref={strip} className="frame-strip">
          <p className="frame-where"><span className="frame-say">{STILL}</span><span className="frame-url">{RACETIX_SITE.replace("https://", "")}</span></p>
          <a className="frame-out" href={RACETIX_SITE}>Open in a tab <span className="arr" aria-hidden>→</span></a>
        </div>
        <div className="frame-view">
          <div className="frame-port">
            {children}
            <iframe className="frame" title="RaceTix, the live demo site: pick seats and check out" tabIndex={-1} referrerPolicy="strict-origin-when-cross-origin" />
            <div className="frame-cover" aria-hidden />
          </div>
        </div>
      </div>
    </div>
  );
}
