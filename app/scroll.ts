// SCROLL EFFECTS — the same three the Trivela landing page uses, ported
// from its lib/useScrollScene.ts and components/landing/useRise.ts:
//
//   rise    still blocks rise once, in turn (24px, 120ms apart), as their
//           group crosses 15% up the screen.
//   unfold  a picture unfolds from its top edge while it crosses the
//           reading zone. Scrubbed by the scroll position, not pinned.
//   pin     the main project holds for one screen of scroll: its picture
//           starts larger and centred, settles into its column, and the
//           heading and the words arrive after it.
//   live    a picture plays while the reader scrolls through it: a short
//           recording of the real project (public/work/live/<name>/NN.webp),
//           one frame per step of scroll, drawn over the still picture.
//
// THE RESTING STATE IS THE VISIBLE ONE. Nothing is hidden by CSS or by the
// server: script arms a block only when motion is allowed and the block
// has not been seen yet, so a reader without script or with reduced
// motion gets the whole page, still.
//
// ONE FRAME FOR EVERY SCENE, READS BEFORE WRITES: all scenes share one
// passive scroll listener and one animation frame; the frame reads every
// rect first, then draws only the scenes whose progress changed.

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
/** progress through [a, b] of an outer progress p, clamped */
const span = (p: number, a: number, b: number) => clamp01((p - a) / (b - a));
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

type Scene = { read: () => number; draw: (p: number) => void; measure: () => void; last: number };
const scenes = new Set<Scene>();
let frameId = 0;
function frame() {
  frameId = 0;
  const list = [...scenes];
  const ps = list.map((sc) => sc.read());            // every read first…
  list.forEach((sc, i) => {                           // …then the writes
    if (ps[i] !== sc.last) { sc.last = ps[i]; sc.draw(ps[i]); }
  });
}
function ask() { if (!frameId) frameId = requestAnimationFrame(frame); }
function onResize() { scenes.forEach((sc) => { sc.measure(); sc.last = NaN; }); ask(); }
function register(sc: Scene) {
  if (scenes.size === 0) {
    window.addEventListener("scroll", ask, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });
  }
  sc.measure();
  sc.last = sc.read();
  sc.draw(sc.last);                                   // a page loaded mid-scroll draws the right state at once
  scenes.add(sc);
  return () => {
    scenes.delete(sc);
    if (scenes.size === 0) {
      window.removeEventListener("scroll", ask);
      window.removeEventListener("resize", onResize);
      if (frameId) { cancelAnimationFrame(frameId); frameId = 0; }
    }
  };
}

const BAR = 65;                                       // the sticky top bar
const RM = "(prefers-reduced-motion: reduce)";
/* the pinned scene needs a screen that can hold a stage */
const PIN = "(min-width: 1024px) and (min-height: 620px)";

// ── rise ────────────────────────────────────────────────────────────
/* A block marked `data-rise-group` holds elements marked `data-rise`
   (or, with the value "children", its own children). A group already on
   screen at load is left alone; one marked `data-rise-skip` belongs to a
   pinned scene. Each group rises once per visit. */
function rise(): () => void {
  if (typeof IntersectionObserver === "undefined") return () => {};
  const armed: HTMLElement[] = [];
  const items = (g: HTMLElement) => {
    const list = g.dataset.riseGroup === "children"
      ? ([...g.children] as HTMLElement[])
      : [...g.querySelectorAll<HTMLElement>("[data-rise]")];
    return g.hasAttribute("data-rise") ? [g, ...list] : list;
  };
  /* a keyboard reader who tabs into a block that has not risen yet gets
     it at once, without the wait: focus never sits on something unseen */
  const onFocus = (ev: FocusEvent) => {
    const g = (ev.target as HTMLElement | null)?.closest?.<HTMLElement>("[data-rise-group]");
    if (!g || g.hasAttribute("data-risen") || g.hasAttribute("data-rise-skip")) return;
    g.dataset.risen = "";
    items(g).forEach((el) => el.classList.remove("rise-armed", "rise-in"));
    io.unobserve(g);
  };
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    const g = e.target as HTMLElement;
    if (g.hasAttribute("data-risen")) return;
    g.dataset.risen = "";
    items(g).forEach((el) => {
      el.classList.add("rise-in");
      el.classList.remove("rise-armed");
      const done = (ev: TransitionEvent) => {         // a child's own hover transition also bubbles here
        if (ev.target !== el) return;
        el.classList.remove("rise-in");
        el.removeEventListener("transitionend", done);
      };
      el.addEventListener("transitionend", done);
    });
    io.unobserve(g);
  }), { rootMargin: "0px 0px -15% 0px", threshold: 0 });
  document.querySelectorAll<HTMLElement>("[data-rise-group]").forEach((g) => {
    if (g.hasAttribute("data-rise-skip") || g.hasAttribute("data-risen")) return;
    if (g.getBoundingClientRect().top < innerHeight * 0.85) { g.dataset.risen = ""; return; }   // seen already: leave it at rest
    items(g).forEach((el, i) => {
      el.style.setProperty("--d", `${(i * 0.12).toFixed(2)}s`);
      el.classList.add("rise-armed");
      armed.push(el);
    });
    io.observe(g);
  });
  document.addEventListener("focusin", onFocus);
  return () => {
    io.disconnect();
    document.removeEventListener("focusin", onFocus);
    armed.forEach((el) => el.classList.remove("rise-armed", "rise-in"));
  };
}

// ── unfold ──────────────────────────────────────────────────────────
/* p runs 0→1 as the picture's top travels from 98% to 35% of the screen
   height. The room outside the box is kept for the picture's shadow. */
function unfold(el: HTMLElement): () => void {
  const off = register({
    last: NaN,
    measure: () => {},
    read: () => {
      const vh = window.innerHeight;
      return clamp01((vh * 0.98 - el.getBoundingClientRect().top) / (vh * (0.98 - 0.35)));
    },
    draw: (p) => {
      const u = easeInOut(span(p, 0, 0.7));
      el.style.clipPath = u >= 1 ? "" : `inset(-80px -80px calc(${((1 - u) * 100).toFixed(2)}% - ${(u * 80).toFixed(1)}px) -80px)`;
    },
  });
  return () => { off(); el.style.clipPath = ""; };
}

// ── live ────────────────────────────────────────────────────────────
/* `data-live="<name>"` and `data-frames="<count>"` on a picture's frame.
   The frames load only when the picture is within a screen of the
   window, a few at a time; until one is in, the still picture shows.
   The frame follows the scroll: through the pinned scene for the main
   project while it is pinned, otherwise from the picture entering the
   bottom of the screen to its leaving the top. */
function live(el: HTMLElement): () => void {
  const name = el.dataset.live, n = Number(el.dataset.frames);
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  if (!name || !(n > 1) || conn?.saveData || typeof IntersectionObserver === "undefined") return () => {};
  const canvas = document.createElement("canvas");
  canvas.className = "live";
  canvas.setAttribute("aria-hidden", "true");
  const ctx = canvas.getContext("2d");
  if (!ctx) return () => {};
  el.appendChild(canvas);
  const frames: (HTMLImageElement | null)[] = Array(n).fill(null);
  let next = 0, busy = 0, started = false, stopped = false, shown = -1;
  const sec = el.closest<HTMLElement>("#trivela"), stage = sec?.querySelector<HTMLElement>(".flag-stage");
  const sc: Scene = {
    last: NaN,
    measure: () => {},
    read: () => {                                     // the frame wanted, as a whole number
      let p: number;
      if (sec && stage && document.documentElement.dataset.pin === "on") {
        p = clamp01((BAR - sec.getBoundingClientRect().top) / Math.max(1, sec.offsetHeight - stage.offsetHeight));
      } else {
        const r = el.getBoundingClientRect(), vh = window.innerHeight;
        p = clamp01((vh * 0.9 - r.top) / (vh * 0.8 + r.height));
      }
      return Math.round(p * (n - 1));
    },
    draw: (want) => {
      let best = -1;                                  // the nearest frame that has arrived
      for (let d = 0; d < n && best < 0; d++) {
        if (frames[want - d]) best = want - d; else if (frames[want + d]) best = want + d;
      }
      if (best < 0 || best === shown) return;
      const img = frames[best]!;
      if (canvas.width !== img.naturalWidth) { canvas.width = img.naturalWidth; canvas.height = img.naturalHeight; }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      shown = best;
      canvas.classList.add("on");
    },
  };
  const pump = () => {
    while (!stopped && busy < 4 && next < n) {
      const i = next++, img = new Image();
      busy++;
      img.decoding = "async";
      img.onload = img.onerror = () => {
        busy--;
        if (img.naturalWidth) { frames[i] = img; sc.last = NaN; ask(); }
        pump();
      };
      img.src = `/work/live/${name}/${String(i).padStart(2, "0")}.webp`;
    }
  };
  const io = new IntersectionObserver((es) => {
    if (started || !es.some((e) => e.isIntersecting)) return;
    started = true; io.disconnect(); pump();
  }, { rootMargin: "100% 0px 100% 0px" });
  io.observe(el);
  const off = register(sc);
  return () => { stopped = true; io.disconnect(); off(); canvas.remove(); };
}

// ── pin ─────────────────────────────────────────────────────────────
function pin(): () => void {
  const sec = document.getElementById("trivela");
  const stage = sec?.querySelector<HTMLElement>(".flag-stage");
  const wrap = sec?.querySelector<HTMLElement>(".flag-wrap");
  const shot = sec?.querySelector<HTMLElement>(".shot");
  const parts = sec ? [".flag-title", ".flag-intro", ".flag-do"].map((q) => sec.querySelector<HTMLElement>(q)) : [];
  if (!sec || !stage || !wrap || !shot || parts.some((x) => !x) || !window.matchMedia(PIN).matches) return () => {};
  /* the settled scene has to fit one screen, or pinning would cut it */
  const cs = getComputedStyle(stage);
  const room = window.innerHeight - BAR - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
  if (wrap.offsetHeight > room + 1) return () => {};

  const root = document.documentElement;
  const groups = [...sec.querySelectorAll<HTMLElement>("[data-rise-group]")];
  /* SWITCHING THE PIN ON makes the section one screen taller. A reader
     who is already past it (a link to a later project) keeps their place. */
  const hold = (on: boolean) => {
    const next = sec.nextElementSibling as HTMLElement | null;
    const before = next ? next.getBoundingClientRect().top : Infinity;
    root.style.overflowAnchor = "none";
    if (on) root.dataset.pin = "on"; else delete root.dataset.pin;
    if (next && before < window.innerHeight) {
      const delta = next.getBoundingClientRect().top - before;
      if (delta) window.scrollTo({ top: window.scrollY + delta, behavior: "instant" });
    }
    root.style.overflowAnchor = "";
  };
  hold(true);
  groups.forEach((g) => g.setAttribute("data-rise-skip", ""));

  let dx0 = 0, dy0 = 0, S0 = 1.4, travel = 1, lastP = 1;
  const clear = () => {
    shot.style.transform = "";
    parts.forEach((el) => { el!.style.opacity = ""; el!.style.transform = ""; });
  };
  const off = register({
    last: NaN,
    measure: () => {
      clear();
      const sr = stage.getBoundingClientRect(), pr = shot.getBoundingClientRect();
      dx0 = sr.left + sr.width / 2 - (pr.left + pr.width / 2);
      dy0 = sr.top + sr.height / 2 - (pr.top + pr.height / 2);
      S0 = Math.max(1, Math.min(1.4, (sr.width - 64) / pr.width, (sr.height - 48) / pr.height));
      travel = Math.max(1, sec.offsetHeight - stage.offsetHeight);
    },
    read: () => clamp01((BAR - sec.getBoundingClientRect().top) / travel),
    draw: (p) => {
      lastP = p;
      const settle = easeInOut(span(p, 0.08, 0.6));
      shot.style.transform = `translate3d(${(dx0 * (1 - settle)).toFixed(1)}px,${(dy0 * (1 - settle)).toFixed(1)}px,0) scale(${lerp(S0, 1, settle).toFixed(4)})`;
      parts.forEach((el, i) => {
        const t = easeOut(span(p, 0.44 + i * 0.08, 0.72 + i * 0.08));
        el!.style.opacity = String(t);
        el!.style.transform = `translate3d(0,${(24 * (1 - t)).toFixed(1)}px,0)`;
      });
    },
  });
  /* a keyboard reader who tabs to a link the scene has not shown yet is
     taken to the settled scene, so focus never lands on something unseen */
  const onFocus = () => {
    if (lastP >= 0.9) return;
    window.scrollTo({ top: window.scrollY + sec.getBoundingClientRect().top - BAR + travel, behavior: "instant" });
  };
  wrap.addEventListener("focusin", onFocus);
  return () => {
    off();
    wrap.removeEventListener("focusin", onFocus);
    clear();
    groups.forEach((g) => g.removeAttribute("data-rise-skip"));
    hold(false);
  };
}

// ── start ───────────────────────────────────────────────────────────
function setup(): () => void {
  if (window.matchMedia(RM).matches) return () => {};
  // the pin first: it changes the page's height, and marks its groups
  const all = (q: string) => [...document.querySelectorAll<HTMLElement>(q)];
  const offs = [pin(), rise(), ...all("[data-unfold]").map(unfold), ...all("[data-live]").map(live)];
  return () => offs.forEach((f) => f());
}

/** Start every effect on this page; returns the function that stops them
 *  and puts every element back to rest. */
export function startScrollEffects(): () => void {
  let stop = setup();
  /* A PAGE OPENED AT A LINK TO A PROJECT (/#racetix). The browser sets off
     for it at once, with a smooth scroll whose end point is fixed at the
     start. Two things can move the project after that: the pinned scene
     makes the page a screen taller, and the text font arriving re-wraps a
     line above. So, until the reader touches the page, check again once
     the scroll has ended and send it to the project if it stopped short. */
  let touched = false;
  const mark = () => { touched = true; };
  const inputs = ["wheel", "touchstart", "keydown", "pointerdown"] as const;
  inputs.forEach((ev) => window.addEventListener(ev, mark, { once: true, passive: true }));
  const settle = () => {
    if (touched || location.hash.length < 2) return;
    let target: HTMLElement | null = null;
    try { target = document.getElementById(decodeURIComponent(location.hash.slice(1))); } catch { /* a malformed address */ }
    if (target && Math.abs(target.getBoundingClientRect().top - BAR) > 1) target.scrollIntoView();
  };
  if (document.documentElement.dataset.pin === "on") requestAnimationFrame(settle);
  window.addEventListener("scrollend", settle, { once: true });
  const later = window.setTimeout(settle, 1600);
  let w = window.innerWidth, h = window.innerHeight;
  const again = () => { stop(); stop = setup(); };
  /* a phone's address bar moves the height by 50 to 100px as the reader
     scrolls and must not restart anything: only a width change or a
     height change of 120px or more does (a rotation, a window drag) */
  const resized = () => {
    if (window.innerWidth === w && Math.abs(window.innerHeight - h) < 120) return;
    w = window.innerWidth; h = window.innerHeight;
    again();
  };
  const mq = window.matchMedia(RM);
  mq.addEventListener("change", again);
  window.addEventListener("resize", resized, { passive: true });
  return () => {
    mq.removeEventListener("change", again);
    window.removeEventListener("resize", resized);
    window.removeEventListener("scrollend", settle);
    inputs.forEach((ev) => window.removeEventListener(ev, mark));
    window.clearTimeout(later);
    stop();
  };
}
