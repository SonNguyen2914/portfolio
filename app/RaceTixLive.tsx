"use client";

import { useEffect, useRef } from "react";

/* RACETIX, THE SITE ITSELF. Not a recording and not a copy: the scene
   holds the public demo site in a frame, so what the reader sees is the
   live sale, and what they do in it (hold a seat, check out, start the
   on-sale rush) goes to the same C server as on the site.

   A FRAME INSIDE A SCROLLING PAGE MUST NOT TRAP THE SCROLL. The site's
   seat map takes the wheel to zoom and a finger to pan, so a reader
   scrolling down the portfolio would stop dead on it. So the frame is
   looked at, not touched, until the reader asks for it: one click on it
   (or the button in the strip above) hands it over; "Back to the page",
   a click outside it, or scrolling it away hands it back. (Escape does
   too, but only while the keyboard is on this page and not in the frame:
   a frame from another site keeps its own key presses.)

   The site is fetched only when the scene is near. Without script, or
   with data saving on, the still picture stays, the strip says it is a
   picture, and the links lead to the site. */

export const RACETIX_SITE = "https://cs4310.namson.dev";

const STILL = "A picture of the site";

export default function RaceTixLive() {
  const strip = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const bar = strip.current, host = bar?.parentElement;
    const frame = host?.querySelector<HTMLIFrameElement>("iframe"), cover = host?.querySelector<HTMLButtonElement>(".frame-cover");
    const use = bar?.querySelector<HTMLButtonElement>(".frame-use"), say = bar?.querySelector<HTMLElement>(".frame-say");
    if (!bar || !host || !frame || !cover || !use || !say || typeof IntersectionObserver === "undefined") return;
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (conn?.saveData) return;

    let on = false, top0 = 0, wait = 0;
    const set = (next: boolean, focus = false) => {
      if (on === next) return;
      on = next;
      host.dataset.frame = on ? "on" : "ready";
      frame.tabIndex = on ? 0 : -1;
      cover.hidden = on;
      use.textContent = on ? "Back to the page" : "Use it here";
      use.setAttribute("aria-pressed", String(on));
      say.textContent = on ? "The live site, in use" : "The live site";
      top0 = host.getBoundingClientRect().top;
      if (focus) (on ? frame : use).focus({ preventScroll: true });
    };
    // handed back when it has been scrolled away, or the scene has dimmed it again behind its name
    const check = () => {
      wait = 0;
      if (!on) return;
      const r = host.getBoundingClientRect(), vh = window.innerHeight;
      const seen = Math.max(0, Math.min(r.bottom, vh) - Math.max(r.top, 0)) / Math.max(1, Math.min(r.height, vh));
      if (seen < 0.6 || Math.abs(r.top - top0) > vh * 0.45 || Number(host.style.opacity || 1) < 0.95) set(false);
    };
    const onScroll = () => { if (on && !wait) wait = requestAnimationFrame(check); };
    const onKey = (e: KeyboardEvent) => { if (on && e.key === "Escape") set(false, true); };
    const onDown = (e: PointerEvent) => { if (on && e.target instanceof Node && !host.contains(e.target)) set(false); };
    const toggle = () => set(!on, true);
    const take = () => set(true, true);
    /* until the site itself has arrived the strip says what is under it: a picture */
    const onLoad = () => { if (!frame.src) return; host.dataset.frame = on ? "on" : "ready"; cover.hidden = on; use.hidden = false; say.textContent = on ? "The live site, in use" : "The live site"; };

    frame.addEventListener("load", onLoad);
    use.addEventListener("click", toggle);
    cover.addEventListener("click", take);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    const io = new IntersectionObserver((es) => {
      if (!es.some((e) => e.isIntersecting)) return;
      io.disconnect();
      frame.src = RACETIX_SITE + "/";
    }, { rootMargin: "150% 0px 150% 0px" });
    io.observe(host);
    return () => {
      io.disconnect();
      if (wait) cancelAnimationFrame(wait);
      frame.removeEventListener("load", onLoad);
      use.removeEventListener("click", toggle);
      cover.removeEventListener("click", take);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
      on = false; frame.tabIndex = -1; frame.removeAttribute("src"); cover.hidden = true; use.hidden = true; say.textContent = STILL; delete host.dataset.frame;
    };
  }, []);

  return (
    <>
      <div ref={strip} className="frame-strip">
        <p className="frame-where"><span className="frame-say">{STILL}</span><span className="frame-url">{RACETIX_SITE.replace("https://", "")}</span></p>
        <button type="button" className="frame-use" aria-pressed="false" hidden>Use it here</button>
        <a className="frame-out" href={RACETIX_SITE}>Open in a tab <span className="arr" aria-hidden>→</span></a>
      </div>
      <iframe className="frame" title="RaceTix, the live demo site" tabIndex={-1} referrerPolicy="strict-origin-when-cross-origin" />
      <button type="button" className="frame-cover" hidden><span>Use RaceTix here</span></button>
    </>
  );
}
