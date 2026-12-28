// SCROLL EFFECTS. One motion at a time, tied to the scroll position.
//
//   scene   a project's stage. It holds under the top bar while the
//           reader scrolls a screen and a half: the project's name sits
//           over a dimmed picture, gives way, and the picture plays: a
//           recording of the real project, one frame per step of scroll
//           (public/work/live/<id>/{l,s}/NN.webp), drawn over the still
//           picture. On an upright phone the stage holds too; a picture
//           taller than the screen (Trivela's first screen) holds by its
//           top and scrolls on once the hold is over. Where the stage
//           does not hold (a phone on its side, a short window) the
//           recording plays as the picture crosses the screen. Trivela's scene carries no recording but that page's
//           own first screen, live; there the scroll presses its switch:
//           All, then the Premier League, then La Liga.
//   reveal  words arrive as they enter: 30px up and into view, by their
//           own position on the screen, not by a timer. Once shown they
//           stay shown.
//   info    the words under a scene arrive in parts, each by its own
//           place on the screen: the headline word by word, the paragraph
//           lighting up as it is read, each keyline drawn and its figure
//           rising from behind it, the panel growing in with its columns
//           one after another. Eased, so a wheel that moves in steps
//           still gives motion that flows; once arrived, a part stays.
//   play    a block with its own entrance (RaceTix's logo) plays it each
//           time it comes onto the screen.
//   tone    the top bar turns dark while a dark section is under it.
//
// THE RESTING STATE IS THE VISIBLE ONE. Nothing is hidden by CSS or by the
// server: script moves a block only when motion is allowed, so a reader
// without script or with reduced motion gets the whole page, still.
//
// ONE FRAME FOR EVERYTHING, READS BEFORE WRITES: every scene shares one
// passive scroll listener and one animation frame; the frame reads every
// rect first, then draws only what changed. (The scheduler is the Trivela
// landing page's, lib/useScrollScene.ts.)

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
/* a stage holds only on a screen that can hold it: a desktop window, or
   a phone or tablet held upright. A phone on its side is too short. */
const PIN = "(min-width: 1000px) and (min-height: 620px), (max-width: 999px) and (min-height: 420px) and (orientation: portrait)";
const all = (q: string, root: ParentNode = document) => [...root.querySelectorAll<HTMLElement>(q)];

// ── tone ────────────────────────────────────────────────────────────
/* Sections marked `data-dark` turn the top bar dark while they are under
   it. Not motion: it runs for every reader. The page's own ground colour
   (and its theme colour) follows too: a phone's browser paints the strips
   round the page, behind the clock and behind its own address bar, in
   that colour, and a pale strip over a dark project reads as a fault.
   Safari takes the colour from <body>, so <body> changes too; the pale
   sections sit on <main>'s own paper (globals.css) and never show it. */
function tone(): () => void {
  const bar = document.querySelector<HTMLElement>("[data-top]");
  const darks = all("[data-dark]");
  /* THE FOOT OF THE PAGE. The closing band is a colour of its own, and at the page's end a phone's browser shows a
     strip of the page's ground under it, behind its address bar: paper under a blue band (seen in the iPhone
     simulator, 12-22). While the closing band is on screen, and no dark project is under the top bar, the ground
     is the band's colour. The top bar and the theme colour stay as they are. */
  const foot = document.querySelector<HTMLElement>("footer.foot");
  if (!bar || (!darks.length && !foot)) return () => {};
  const root = document.documentElement;
  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  const paper = meta?.content;
  const off = register({
    last: NaN,
    measure: () => {},
    /* twice the dark project's number, plus one when the closing band is on screen */
    read: () => 2 * (darks.findIndex((d) => { const r = d.getBoundingClientRect(); return r.top < BAR + 1 && r.bottom > BAR + 1; }) + 1)
      + (foot && foot.getBoundingClientRect().top < window.innerHeight ? 1 : 0),
    draw: (v) => {
      const k = v >> 1;
      if (k) {
        bar.dataset.tone = "dark";
        const ground = getComputedStyle(darks[k - 1]).backgroundColor;
        root.style.backgroundColor = document.body.style.backgroundColor = ground;
        if (meta) meta.content = ground;
      } else {
        delete bar.dataset.tone;
        root.style.backgroundColor = document.body.style.backgroundColor = v & 1 && foot ? getComputedStyle(foot).backgroundColor : "";
        if (meta && paper) meta.content = paper;
      }
    },
  });
  return () => { off(); delete bar.dataset.tone; root.style.backgroundColor = document.body.style.backgroundColor = ""; if (meta && paper) meta.content = paper; };
}

// ── reveal ──────────────────────────────────────────────────────────
/* `data-reveal` on a block, or `data-reveal="children"` for each of its
   children. A block's progress runs 0→1 as its top travels from the
   bottom edge of the screen to 24% above it. */
function reveal(): () => void {
  const items = all("[data-reveal]").flatMap((g) => (g.dataset.reveal === "children" ? ([...g.children] as HTMLElement[]) : [g]));
  if (!items.length) return () => {};
  const shown = new Map<HTMLElement, number>(), moved = new Map<HTMLElement, number>(), want = new Map<HTMLElement, number>();
  const paint = (el: HTMLElement, t: number) => {
    const y = 30 * (1 - t);
    moved.set(el, y);
    if (t >= 1) { el.style.opacity = ""; el.style.transform = ""; el.style.willChange = ""; return; }
    el.style.opacity = t.toFixed(3);
    el.style.transform = `translate3d(0,${y.toFixed(1)}px,0)`;
    el.style.willChange = "transform, opacity";
  };
  const off = register({
    last: NaN,
    measure: () => {},
    read: () => {
      const vh = window.innerHeight;
      let sum = 0;
      for (const el of items) {
        const done = shown.get(el) ?? 0;
        if (done >= 1) { sum += 1; continue; }
        const top = el.getBoundingClientRect().top - (moved.get(el) ?? 0);   // where it rests, without our own offset
        const t = Math.max(done, easeOut(clamp01((vh * 0.99 - top) / (vh * 0.24))));
        want.set(el, t);
        sum += t;
      }
      return sum;
    },
    draw: () => {
      for (const el of items) {
        const t = want.get(el);
        if (t === undefined || t === shown.get(el)) continue;
        shown.set(el, t);
        paint(el, t);
      }
    },
  });
  /* a keyboard reader who tabs to something not yet revealed gets it at
     once: focus never sits on something unseen */
  const onFocus = (ev: FocusEvent) => {
    const t = ev.target as HTMLElement | null;
    for (const el of items) if (t && el.contains(t) && (shown.get(el) ?? 0) < 1) { shown.set(el, 1); want.set(el, 1); paint(el, 1); }
  };
  document.addEventListener("focusin", onFocus);
  return () => {
    off();
    document.removeEventListener("focusin", onFocus);
    items.forEach((el) => { el.style.opacity = ""; el.style.transform = ""; el.style.willChange = ""; });
  };
}

// ── info ────────────────────────────────────────────────────────────
/* `data-info` on the block of words under a scene. Every part has a
   place where it starts (how far down the screen its top is) and a
   stretch of scroll over which it arrives. The part does not jump to
   where the scroll says: it eases there (`run`), so a notched wheel and
   a fast flick both give a smooth arrival. A figure is never counted up:
   a number on this page is true at every moment it can be read. */
type Part = { top: () => number; from: number; over: number; lag: number; want: number; cur: number; els: HTMLElement[]; paint: (t: number) => void };
const PROPS = ["opacity", "transform", "filter", "clip-path", "will-change", "--draw"];
const still = (els: HTMLElement[]) => els.forEach((el) => PROPS.forEach((k) => el.style.removeProperty(k)));
/** up from 14px below and into view */
const rise = (el: HTMLElement, l: number, by = 14) => {
  el.style.opacity = l.toFixed(3);
  el.style.transform = `translate3d(0,${(by * (1 - l)).toFixed(1)}px,0)`;
};
/** a figure rises from behind its own baseline, as if from behind the line below it */
const lift = (el: HTMLElement, l: number) => {
  const k = ((1 - l) * 112).toFixed(1);
  el.style.transform = `translate3d(0,${k}%,0)`;
  el.style.clipPath = `inset(-20% -10% ${k}% -10%)`;
};
/** a headline, word after word: each up, into focus and into view */
const wordsIn = (ws: HTMLElement[], t: number) => {
  const n = ws.length, w = 0.52;                    // each word takes about half the stretch
  ws.forEach((el, i) => {
    const a = (1 - w) * (n > 1 ? i / (n - 1) : 0), l = easeOut(span(t, a, a + w));
    el.style.opacity = l.toFixed(3);
    el.style.transform = `translate3d(0,${(58 * (1 - l)).toFixed(1)}%,0)`;
    el.style.filter = l >= 1 ? "" : `blur(${(9 * (1 - l)).toFixed(1)}px)`;
  });
};
function info(body: HTMLElement): () => void {
  const one = (q: string, root: ParentNode = body) => root.querySelector<HTMLElement>(q);
  const parts: Part[] = [];
  const add = (top: () => number, from: number, over: number, els: HTMLElement[], paint: (t: number) => void) => {
    const part: Part = { top, from, over, lag: 0, want: 0, cur: 0, els, paint };
    parts.push(part);
    return part;
  };
  const topOf = (el: HTMLElement) => () => el.getBoundingClientRect().top;

  // 1 · the claim, word by word
  const title = one(".info-title");
  if (title) { const ws = all(".w", title); add(topOf(title), 0.98, 0.4, ws, (t) => wordsIn(ws, t)); }

  // 2 · the paragraph lights up in reading order, a few words at a time
  const intro = one(".info-intro");
  if (intro) {
    const ws = all(".w", intro), n = ws.length, w = 0.3;
    add(topOf(intro), 0.92, 0.44, ws, (t) => ws.forEach((el, i) => {
      const a = (1 - w) * (n > 1 ? i / (n - 1) : 0);
      el.style.opacity = lerp(0.16, 1, span(t, a, a + w)).toFixed(3);
    }));
  }

  // 3 · each row: its line is drawn, the figure rises from behind it, the facts follow
  const rows: { el: HTMLElement; part: Part }[] = [];
  all(".stat", body).forEach((stat) => {
    const num = stat.querySelector<HTMLElement>("strong"), label = stat.querySelector<HTMLElement>(":scope > span");
    if (!num || !label) return;
    rows.push({ el: stat, part: add(topOf(stat), 0.95, 0.34, [stat, num, label], (t) => {
      stat.style.setProperty("--draw", easeInOut(span(t, 0, 0.6)).toFixed(3));
      lift(num, easeOut(span(t, 0.14, 0.86)));
      rise(label, easeOut(span(t, 0.5, 1)), 8);
    }) });
  });
  all(".info-specs > div", body).forEach((g) => {
    const lines = [...g.children] as HTMLElement[];
    add(topOf(g), 0.95, 0.34, [g, ...lines], (t) => {
      g.style.setProperty("--draw", easeInOut(span(t, 0.12, 0.72)).toFixed(3));
      lines.forEach((el, j) => rise(el, easeOut(span(t, Math.min(0.5, 0.24 + 0.1 * j), Math.min(1, 0.78 + 0.1 * j)))));
    });
  });

  // 4 · the panel grows in; its headline, then its columns one after another
  const tile = one(".info-tile");
  let s = 1, y = 0, mid = 0;                          // what the panel wears now, and where its middle rests
  const cols: { el: HTMLElement; part: Part }[] = [];
  if (tile) {
    const ws = all(".tile-title .w", tile);
    const restTop = () => {                           // where the panel rests, without what it wears
      const r = tile.getBoundingClientRect(), h = r.height / s, top = r.top - y - (h * (1 - s)) / 2;
      mid = top + h / 2;
      return top;
    };
    add(restTop, 1, 0.56, [tile, ...ws], (t) => {
      const g = easeOut(span(t, 0, 0.78));
      s = lerp(0.9, 1, g); y = 72 * (1 - g);
      tile.style.transform = `translate3d(0,${y.toFixed(1)}px,0) scale(${s.toFixed(4)})`;
      tile.style.opacity = span(t, 0, 0.32).toFixed(3);
      tile.style.willChange = "transform, opacity";
      wordsIn(ws, span(t, 0.3, 1));
    });
    all(".tile-cols > li", tile).forEach((li) => {
      const name = li.querySelector<HTMLElement>("h4"), rest = [...(li.querySelector(":scope > div")?.children ?? [])] as HTMLElement[];
      if (!name) return;
      cols.push({ el: li, part: add(() => mid + (li.getBoundingClientRect().top - y - mid) / s, 0.93, 0.36, [name, ...rest], (t) => {
        rise(name, easeOut(span(t, 0, 0.5)), 16);
        name.style.setProperty("--draw", easeInOut(span(t, 0.08, 0.72)).toFixed(3));
        rest.forEach((el, j) => {
          const l = easeOut(span(t, Math.min(0.55, 0.26 + 0.12 * j), Math.min(1, 0.8 + 0.12 * j)));
          if (el.classList.contains("tile-value")) { lift(el, l); el.style.opacity = span(l, 0, 0.3).toFixed(3); } else rise(el, l);
        });
      }) });
    });
  }

  /* parts that sit side by side arrive left to right: each starts a little later than its neighbour */
  const stagger = (group: { el: HTMLElement; part: Part }[], step: number) => {
    const seen = new Map<number, number>();
    group.forEach(({ el, part }) => { const k = seen.get(el.offsetTop) ?? 0; seen.set(el.offsetTop, k + 1); part.lag = k * step; });
  };

  let loop = 0, prev = 0, first = true, done = false, stopped = false;
  const run = (now: number) => {
    loop = 0;
    const k = 1 - Math.exp(-Math.max(8, Math.min(64, now - prev)) / 130);
    prev = now;
    let moving = false, left = 0;
    for (const p of parts) {
      if (p.cur !== p.want) {
        p.cur += (p.want - p.cur) * k;
        if (p.want - p.cur < 0.003) p.cur = p.want; else moving = true;
        if (p.cur >= 1) still(p.els); else p.paint(p.cur);
      }
      if (p.cur < 1) left++;
    }
    if (!left) done = true;
    else if (moving && !stopped) loop = requestAnimationFrame(run);
  };
  const off = register({
    last: NaN,
    measure: () => { stagger(rows, 0.05); stagger(cols, 0.07); },
    read: () => {
      if (done) return -1;
      const vh = window.innerHeight, r = body.getBoundingClientRect();
      if (!first && r.top > vh * 1.5) return 0;       // still far below: nothing to work out
      let sum = 0;
      for (const p of parts) {
        if (p.want < 1) p.want = Math.max(p.want, clamp01((vh * (p.from - p.lag) - p.top()) / (vh * p.over)));
        sum += p.want;
      }
      return sum;
    },
    draw: () => {
      if (first) {                                    // a page opened part-way down: what is already past is simply there
        first = false;
        for (const p of parts) { p.cur = p.want; if (p.cur >= 1) still(p.els); else p.paint(p.cur); }
        return;
      }
      if (!loop && !done) { prev = performance.now(); loop = requestAnimationFrame(run); }
    },
  });
  return () => {
    off();
    stopped = true;
    if (loop) cancelAnimationFrame(loop);
    parts.forEach((p) => still(p.els));
  };
}

// ── scene ───────────────────────────────────────────────────────────
/* `data-scene` on a project's track. Inside it: `.scene-stage`,
   `.scene-head` and the picture's frame with `data-live="<id>"` and
   `data-frames="<count>"`. */
function scene(track: HTMLElement, pinned: boolean): () => void {
  const stage = track.querySelector<HTMLElement>(".scene-stage");
  const head = track.querySelector<HTMLElement>(".scene-head");
  const media = track.querySelector<HTMLElement>(".scene-media");
  if (!stage || !head || !media) return () => {};
  const name = media.dataset.live, n = Number(media.dataset.frames);
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  const play = !!name && n > 1 && !conn?.saveData && typeof IntersectionObserver !== "undefined";

  // the recording: frames arrive a few at a time once the picture is within a screen of the window
  const canvas = document.createElement("canvas");
  const ctx = play ? canvas.getContext("2d") : null;
  const frames: (HTMLImageElement | null)[] = Array(play ? n : 0).fill(null);
  let next = 0, busy = 0, stopped = false, shownFrame = -1, cur = 0, target = 0, loop = 0;
  let io: IntersectionObserver | null = null;
  const show = (i: number) => {
    let best = -1;                                    // the nearest frame that has arrived
    for (let d = 0; d < n && best < 0; d++) { if (frames[i - d]) best = i - d; else if (frames[i + d]) best = i + d; }
    if (best < 0 || best === shownFrame || !ctx) return;
    const img = frames[best]!;
    if (canvas.width !== img.naturalWidth) { canvas.width = img.naturalWidth; canvas.height = img.naturalHeight; }
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    shownFrame = best;
    canvas.classList.add("on");
  };
  /* THE PLAYHEAD EASES toward the frame the scroll asks for, so a wheel
     that moves in steps still gives a picture that moves smoothly */
  const run = () => {
    loop = 0;
    cur += (target - cur) * 0.22;
    if (Math.abs(target - cur) < 0.05) cur = target;
    show(Math.round(cur));
    if (cur !== target && !stopped) loop = requestAnimationFrame(run);
  };
  const seek = (t: number) => { target = t; if (!loop && !stopped) loop = requestAnimationFrame(run); };
  if (ctx) {
    canvas.className = "live";
    canvas.setAttribute("aria-hidden", "true");
    media.appendChild(canvas);
    const size = media.clientWidth * Math.min(window.devicePixelRatio || 1, 2) > 900 ? "l" : "s";
    const pump = () => {
      while (!stopped && busy < 4 && next < n) {
        const i = next++, img = new Image();
        busy++;
        img.decoding = "async";
        img.onload = img.onerror = () => {
          busy--;
          if (img.naturalWidth) { frames[i] = img; if (shownFrame < 0 || Math.abs(i - cur) < Math.abs(shownFrame - cur)) show(Math.round(cur)); }
          pump();
        };
        img.src = `/work/live/${name}/${size}/${String(i).padStart(2, "0")}.webp`;
      }
    };
    io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io?.disconnect(); io = null; pump(); } }, { rootMargin: "100% 0px 100% 0px" });
    io.observe(stage);
  }

  /* A SCENE WITH NO RECORDING carries a live block with a switch (Trivela's
     own first screen: its competitions). The scroll picks from the switch,
     in order, by pressing the block's own keys: All, then the first
     competition, then the second. The block animates the change itself.
     The first press also ends the block's own five-second cycle, so the
     scroll and a timer never pull against each other. */
  const keys = play ? [] : all('[role="tab"]', media).slice(0, 3);
  /* or a live picture that takes its moment from the scroll (the asteroid
     simulation): it is told how far through its scene the reader is */
  const sim = media.hasAttribute("data-sim");
  const tell = (t: number) => media.dispatchEvent(new CustomEvent("scene-progress", { detail: t }));
  let picked = -1;
  const pick = (i: number) => {
    if (!keys.length || i === picked) return;
    picked = i;
    keys[Math.min(i, keys.length - 1)].click();
  };

  /* THE NAME HAS A MINIMUM TIME ON SCREEN. It gives way by how far the
     reader has scrolled, but a fast scroll covers that distance in a
     moment, and the name (RaceTix's logo takes 1.25 s to draw itself)
     would never be seen. So the handover also waits: from the moment the
     stage arrives from below, the name stays for `dwell`, and only then
     may go, over 450 ms. A reader scrolling at an ordinary pace never
     meets the wait. It applies only to a scene the reader comes down
     into: one entered from its end (scrolling back up) or opened part-way
     is as the scroll says at once. */
  const own = head.querySelector<HTMLElement>("[data-play]");
  const dwell = own ? Number(own.dataset.dwell) || 1900 : 1000;   // an entrance may say how long it takes (data-dwell, in ms)
  const LONG_AGO = -1e9;                            // an arrival that never waits (a page's own clock starts near zero)
  let side = 0 /* 1 the scene is still ahead, 2 it has gone by */, here = false, since = 0 /* when it arrived; 0: not yet */, lastP = 0, waitLoop = 0, focused = false;
  /* A FAST SCROLL HURRIES THE ENTRANCE; IT NEVER SKIPS IT. A flick of the
     thumb, a hard spin of a wheel or a long swipe carries the page a screen
     or two on its own. With only the clock to go by, the name stayed over
     the project for the whole of it; cut short by the scroll, the entrance
     was thrown away half drawn. So the entrance keeps its own clock
     (`played`, in ms), and that clock runs faster while the scroll is
     ahead of it: by how far the reader has come towards LEAVE_BY of the
     hold, against how much of the entrance has played. At most MAX_RATE
     times its own speed, so it is always seen whole, and the name then
     goes as quickly. A reader at an ordinary pace is never ahead, and
     sees it at its own speed. The entrance's own animation (CSS or its
     own drawing) is told the rate through `data-rate`. */
  const MAX_RATE = 4, LEAVE_BY = 0.28, FADE = 450;
  let played = 0, ticked = 0;
  const setRate = (r: number) => {
    if (!own) return;
    const v = r.toFixed(2);
    if (own.dataset.rate === v) return;
    own.dataset.rate = v;
    own.getAnimations({ subtree: true }).forEach((an) => { an.playbackRate = r; });
  };
  const rateNow = () => {
    const ahead = clamp01(lastP / LEAVE_BY) - clamp01(played / (dwell + FADE));
    return lerp(1, MAX_RATE, clamp01(ahead / 0.08));
  };
  const advance = () => {
    const now = performance.now();
    if (since && since !== LONG_AGO) { const r = rateNow(); played += (now - (ticked || now)) * r; setRate(r); }
    ticked = now;
  };
  const restart = () => { played = 0; ticked = 0; setRate(1); };
  const gate = () => (!since ? 0 : since === LONG_AGO ? 1 : easeInOut(clamp01((played - dwell) / FADE)));
  /* a name that carries something over into the picture (the asteroid's rock, which flies to its place in the
     simulation) is told how far gone it is and sees to its own leaving: `data-carry`, and --out on the head */
  const carry = !!own?.hasAttribute("data-carry");
  const hand = (p: number) => {
    const g = gate();
    const out = easeInOut(span(p, 0.05, 0.2)) * g;  // the name gives way…
    if (carry) head.style.setProperty("--out", out.toFixed(3));
    else {
      head.style.opacity = (1 - out).toFixed(3);
      head.style.transform = `translate3d(0,${(-32 * out).toFixed(1)}px,0)`;
    }
    const lit = easeInOut(span(p, 0.03, 0.22)) * g; // …as the picture comes up to full
    media.style.opacity = lerp(carry ? 0.17 : 0.3, 1, lit).toFixed(3);   // dimmer still behind a name that is drawn in light of its own: the simulation's bright arc runs right behind the asteroid's
    media.style.transform = `scale(${lerp(1.06, 1, lit).toFixed(4)})`;
    media.style.filter = lit >= 1 ? "" : `blur(${(10 * (1 - lit)).toFixed(1)}px)`;   // soft behind the name, sharp when it plays
  };
  const wait = () => {
    waitLoop = 0;
    advance();
    hand(lastP);
    if (gate() < 1 && here && !stopped) waitLoop = requestAnimationFrame(wait);
  };
  /* every change of state is painted, whether or not the scroll progress itself changed */
  const kick = () => { if (!waitLoop && !stopped) waitLoop = requestAnimationFrame(wait); };

  let travel = 1;
  const off = register({
    last: NaN,
    measure: () => { travel = Math.max(1, track.offsetHeight - stage.offsetHeight); },
    read: () => {
      if (pinned) {
        const r = track.getBoundingClientRect();
        if (r.top > BAR + window.innerHeight * 0.1) {                                     // still on its way up: the name waits
          side = 1;
          if (here) { here = false; since = 0; focused = false; kick(); }
        } else if (r.bottom <= BAR) {                                                     // gone by: left as finished
          side = 2;
          if (here) { here = false; since = LONG_AGO; focused = false; kick(); }
        } else if (!here) {                                                               // arrived
          here = true;
          since = side === 1 && !focused ? performance.now() : LONG_AGO;
          restart();
          kick();
        }
        return clamp01((BAR - r.top) / travel);
      }
      if (sim) {                                      // a live picture: from its foot reaching the screen's foot to its top reaching the bar
        /* THE PICTURE IS THE CANVAS. Where the words sit under it (under 700 wide) the block is taller than the picture,
           and on a small phone on its side taller than the screen: measured by the block, the run played only after
           the picture had gone under the top bar. The picture is what runs, so it is what is measured. */
        const r = (media.querySelector("canvas.sim") ?? media).getBoundingClientRect(), from = window.innerHeight - r.height, room = from - BAR;
        /* A PICTURE THAT ABOUT FILLS THE SCREEN (a phone on its side) has no such travel: it is whole on screen at one
           place only, and the run used to play in the 120 px after it, with the picture's top already under the bar
           and its last stage half gone. There the run plays as the picture comes up and ENDS where it rests whole,
           so the place a reader stops at shows the result. */
        /* A little TALLER than the space (Safari with its tab bar showing): it ends with the picture's foot on the
           screen's foot, where its count and note are. */
        if (room > -120 && room < 120) {                                 // it starts once a third of the picture is on screen
          const rest = room >= 0 ? BAR + room / 2 : from, travel = Math.max(120, window.innerHeight - r.height * 0.35 - rest);
          /* and it is finished 24 px BEFORE the resting place: nobody stops on the exact pixel, and the run's last
             steps (the chart's own name) used to be missing for a reader who stopped a finger's width short */
          return clamp01((rest + travel - r.top) / (travel - 24));
        }
        return clamp01((from - r.top) / Math.max(120, room));
      }
      if (keys.length) {                              // a live block: as its switch travels from 72% down the screen to 22%
        const vh = window.innerHeight;
        return clamp01((vh * 0.72 - keys[0].getBoundingClientRect().top) / (vh * 0.5));
      }
      // from the picture being whole on screen (its foot at the screen's foot) to its top reaching the bar
      const r = media.getBoundingClientRect(), from = window.innerHeight - r.height;
      return clamp01((from - r.top) / Math.max(120, from - BAR));
    },
    draw: (p) => {
      if (pinned) {
        lastP = p;
        hand(p);
        if (play) seek(span(p, 0.14, 0.97) * (n - 1));
        else if (sim) tell(span(p, 0.14, 0.97));
        else pick(p < 0.44 ? 0 : p < 0.72 ? 1 : 2);
      } else if (play) {
        seek(p * (n - 1));
      } else if (sim) {
        tell(p);
      } else {
        pick(p < 0.34 ? 0 : p < 0.67 ? 1 : 2);
      }
    },
  });
  /* a keyboard reader who tabs into a live block while the name is still
     over it is taken to where the block is lit: focus never sits on
     something dimmed */
  const onFocus = () => {
    if (!pinned) return;
    focused = true;                                 // focus does not wait for the name, now or when the stage arrives
    if (since && since !== LONG_AGO) { since = LONG_AGO; hand(lastP); }
    if (track.getBoundingClientRect().top < BAR - travel * 0.24) return;
    window.scrollTo({ top: window.scrollY + track.getBoundingClientRect().top - BAR + travel * 0.3, behavior: "instant" });
  };
  media.addEventListener("focusin", onFocus);
  return () => {
    off();
    media.removeEventListener("focusin", onFocus);
    stopped = true;
    io?.disconnect();
    if (loop) cancelAnimationFrame(loop);
    if (waitLoop) cancelAnimationFrame(waitLoop);
    canvas.remove();
    head.style.opacity = ""; head.style.transform = ""; head.style.removeProperty("--out");
    media.style.opacity = ""; media.style.transform = ""; media.style.filter = "";
  };
}

// ── play ────────────────────────────────────────────────────────────
/* `data-play` on something with its own entrance (RaceTix's logo). It
   waits, unseen, until the reader has arrived: its middle within the
   upper 62% of the screen, which on a held stage is the moment the stage
   parks. Then the class `play` runs the entrance. Once it has left the
   screen it waits again, so it plays on the next visit too. */
function playOnArrival(): () => void {
  const offs = all("[data-play]").map((el) => {
    el.classList.add("armed");
    let on = 0;
    const armedAt = performance.now();
    return register({
      last: NaN,
      measure: () => {},
      read: () => {
        const r = el.getBoundingClientRect(), vh = window.innerHeight;
        /* A PHONE ON ITS SIDE has a screen some 300 px tall and no hold. There the usual line (the name's middle
           above 62% of the screen) left a name hidden while it stood in full view: opened at a project's link,
           the reader met its number and year over an empty gap. On a short screen without the hold the name
           arrives as soon as its middle is on screen with a little to spare. */
        /* `data-play="early"` (the speedup chart): a thing that reads as broken while it waits arrives as soon as
           most of it is on screen. */
        const line = el.dataset.play === "early" || (vh < 560 && document.documentElement.dataset.pin !== "on") ? 0.9 : 0.62;
        if (r.bottom <= 0 || r.top >= vh) on = 0;                    // gone: wait again
        else if (r.top + r.height / 2 <= vh * line && r.top >= 0) on = 1;   // arrived
        /* STANDING ACROSS THE TOP EDGE (its top above the screen, the rest in view). Two ways to be there without
           ever having arrived from below. The reader LANDED part-way down it: a reload, Back, a link, a turned
           phone; for a moment after arming (long enough for the return to place in startScrollEffects) that counts
           as arrived, or a chart stood with its grid drawn and no bars for good (iPhone Safari, 12-23). Or the
           reader came BACK UP to it from below: a chart then shows once a quarter of it is in view, where a
           name still waits for its top, so its entrance is seen whole. */
        else if (r.top < 0 && (performance.now() - armedAt < 1200 || (el.dataset.play === "early" && r.bottom >= r.height * 0.25))) on = 1;
        return on;
      },
      draw: (v) => el.classList.toggle("play", v === 1),
    });
  });
  return () => { offs.forEach((f) => f()); all("[data-play]").forEach((el) => el.classList.remove("armed", "play")); };
}

// ── start ───────────────────────────────────────────────────────────
/* SWITCHING THE HOLD ON makes each project a screen and a half taller.
   Whatever the reader is looking at stays where it is. */
function hold(on: boolean) {
  const root = document.documentElement;
  if ((root.dataset.pin === "on") === on) return;
  const at = document.elementFromPoint(window.innerWidth / 2, BAR + 8)?.closest<HTMLElement>("section, footer, header");
  const before = at ? at.getBoundingClientRect().top : 0;
  root.style.overflowAnchor = "none";
  if (on) root.dataset.pin = "on"; else delete root.dataset.pin;
  if (at && window.scrollY > 0) {
    const delta = at.getBoundingClientRect().top - before;
    if (delta) window.scrollTo({ top: window.scrollY + delta, behavior: "instant" });
  }
  root.style.overflowAnchor = "";
}

/* WHILE THE PAGE IS BEING PRINTED (or saved as a PDF) nothing moves and nothing waits for the scroll: every
   effect stops and its elements go to rest, as under reduced motion. Paper has no scroll to bring a heading in,
   so a page printed from its top came out with most of its words still hidden. */
let printing = false;

function setup(): () => void {
  if (printing || window.matchMedia(RM).matches) return () => {};
  const tracks = all("[data-scene]");
  const pinned = tracks.length > 0 && window.matchMedia(PIN).matches;
  hold(pinned);                                       // first: it changes the page's height
  /* a track marked data-flow never holds the screen (the RaceTix scene: the site itself, with nothing for the scroll to play through) */
  const offs = [...tracks.map((t) => scene(t, pinned && !t.hasAttribute("data-flow"))), ...all("[data-info]").map(info), reveal(), playOnArrival()];
  return () => { offs.forEach((f) => f()); hold(false); };
}

let firstStart = true;   // the document's first start: see COMING BACK TO THE PAGE below
/* When the reader last pressed Back or Forward (a move through the history, as against following a link), for the
   same note. Following anything by pointer or key ends it, so a link taken just after a Back is a fresh move. */
let lastPop = -1e9;
if (typeof window !== "undefined") {
  window.addEventListener("popstate", () => { lastPop = performance.now(); });
  const fresh = () => { lastPop = -1e9; };
  window.addEventListener("pointerdown", fresh, true);
  window.addEventListener("keydown", fresh, true);
}

/** Start every effect on this page; returns the function that stops them
 *  and puts every element back to rest. */
export function startScrollEffects(): () => void {
  const stopTone = tone();
  let stop = setup();
  /* A PAGE OPENED AT A LINK TO A PROJECT (/#racetix). The browser sets off
     for it at once, with a smooth scroll whose end point is fixed at the
     start. Two things can move the project after that: the held stages
     make the page taller, and the text font arriving re-wraps a line
     above. So, until the reader touches the page, check again once the
     scroll has ended and send it to the project if it stopped short. */
  let touched = false;
  const mark = () => { touched = true; };
  const inputs = ["wheel", "touchstart", "keydown", "pointerdown"] as const;
  inputs.forEach((ev) => window.addEventListener(ev, mark, { once: true, passive: true }));
  let placed = false;   // the reader was put back where they had been (COMING BACK TO THE PAGE, below): the #link is then old news
  const settle = () => {
    if (touched || placed || location.hash.length < 2) return;
    let target: HTMLElement | null = null;
    try { target = document.getElementById(decodeURIComponent(location.hash.slice(1))); } catch { /* a malformed address */ }
    if (target && Math.abs(target.getBoundingClientRect().top - BAR) > 1) target.scrollIntoView();
  };
  if (document.documentElement.dataset.pin === "on") requestAnimationFrame(settle);
  window.addEventListener("scrollend", settle, { once: true });
  const later = window.setTimeout(settle, 1600);
  /* COMING BACK TO THE PAGE (Back, Forward, a reload mid-page). The browser puts the reader where they were, but
     it does so while the page is still its short self, before the held stages make it a few screens taller; the
     place it finds is then moved by hold() above, and the reader landed up to a screen and a half from the link
     they had left (measured 12-23). So the page keeps its own note of where the reader was when they left, and
     on such a load puts them back once the stages are set up. Only on the document's first start, or on a start
     that follows the reader's own Back or Forward within the site (a start after a link is a page opened afresh),
     only at the same width and the same hold, and never once the reader has touched the page. A fresh visit to an address with a #link is not this: it has no
     kept place, and settle() above takes it to the link's target. */
  const root = document.documentElement;
  const KEY = `place:${location.pathname}`;
  /* THE LINK LEFT BY KEYBOARD. A reader who pressed Enter on a link and comes Back has the page where it was but
     the focus on nothing: their next Tab went to the first link after the address's #link (the page leaving their
     place by 2,500 px) or to the top bar (the walk starting again), measured 12-23. So that link is noted with the
     place, and the focus goes back to it on the return. Not for a pointer: a clicked link should not come back
     wearing a focus ring. */
  let leftBy: { href: string; i: number } | null = null;
  const keep = () => {
    try { sessionStorage.setItem(KEY, JSON.stringify({ y: Math.round(window.scrollY), pin: root.dataset.pin === "on", w: window.innerWidth, f: leftBy })); } catch { /* storage off: the browser's own guess stands */ }
  };
  const sameHref = (href: string) => all(`a[href="${href.replace(/["\\]/g, "\\$&")}"]`);
  const hidden = () => { if (document.visibilityState === "hidden") keep(); };
  window.addEventListener("pagehide", keep);
  /* and just before any link is followed: a move to another page of this site unloads nothing, so pagehide never comes */
  const enter = (e: KeyboardEvent) => {
    if (e.key !== "Enter") return;
    const a = document.activeElement?.closest<HTMLElement>("a[href]"), href = a?.getAttribute("href");
    leftBy = a && href ? { href, i: sameHref(href).indexOf(a) } : null;
    keep();
  };
  const byPointer = () => { leftBy = null; keep(); };
  window.addEventListener("pointerdown", byPointer, true);
  window.addEventListener("keydown", enter, true);
  document.addEventListener("visibilitychange", hidden);
  const kind = (performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined)?.type;
  const back: number[] = [];
  let endGrown = () => {};
  /* the document came back (Back, Forward, a reload), or the reader pressed Back or Forward to this page from another
     page of the site, which starts these effects afresh without a load */
  const returning = firstStart ? kind === "back_forward" || kind === "reload" : performance.now() - lastPop < 1500;
  if (returning) {
    let was: { y: number; pin: boolean; w: number; f?: { href: string; i: number } | null } | null = null;
    try { was = JSON.parse(sessionStorage.getItem(KEY) ?? "null"); } catch { /* not ours, or storage off */ }
    if (was && was.y >= 0 && was.w === window.innerWidth && was.pin === (root.dataset.pin === "on")) {   // the top counts: with a #link in the address, "at the top" is a place to come back to as well
      const y = was.y;
      /* A #link in the address does not stop this: once the reader has used the top bar's "Projects" the address
         ends #work for the rest of the visit, and a reload then threw them back up to that section, seven
         thousand pixels from where they were reading (measured 12-23). The kept place is the later word. */
      placed = true;
      const f = was.f;
      const put = () => {
        if (touched) return;
        if (Math.abs(window.scrollY - y) > 2) window.scrollTo({ top: y, behavior: "instant" });
        /* the focus too, each time, while it is on nothing: Chromium drops it once more after the first try */
        if (f && (document.activeElement === document.body || !document.activeElement)) sameHref(f.href)[f.i]?.focus({ preventScroll: true });
      };
      put();
      requestAnimationFrame(put);
      back.push(window.setTimeout(put, 250), window.setTimeout(put, 900));   // again once late pictures and type have settled the lines
      /* and whenever the page changes height in its first four seconds: a page can be too short to reach the place
         until something late has taken its room (the 3D demo's frame on /asteroid grows when its page has loaded;
         a reader who left 500 px below it came back 450 px short, measured 12-23) */
      if (typeof ResizeObserver !== "undefined") {
        const grown = new ResizeObserver(put);
        grown.observe(document.body);
        endGrown = () => grown.disconnect();
        back.push(window.setTimeout(endGrown, 4000));
      }
    }
  }
  firstStart = false;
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
  const paper = window.matchMedia("print");
  const setPrint = (v: boolean) => { if (v === printing) return; printing = v; again(); };
  const toPrint = () => setPrint(true), fromPrint = () => setPrint(paper.matches), onPaper = () => setPrint(paper.matches);
  window.addEventListener("beforeprint", toPrint);
  window.addEventListener("afterprint", fromPrint);
  paper.addEventListener("change", onPaper);
  window.addEventListener("resize", resized, { passive: true });
  return () => {
    mq.removeEventListener("change", again);
    window.removeEventListener("beforeprint", toPrint);
    window.removeEventListener("afterprint", fromPrint);
    paper.removeEventListener("change", onPaper);
    printing = false;
    window.removeEventListener("resize", resized);
    window.removeEventListener("scrollend", settle);
    inputs.forEach((ev) => window.removeEventListener(ev, mark));
    window.clearTimeout(later);
    back.forEach((t) => window.clearTimeout(t));
    endGrown();
    window.removeEventListener("pagehide", keep);
    window.removeEventListener("pointerdown", byPointer, true);
    window.removeEventListener("keydown", enter, true);
    document.removeEventListener("visibilitychange", hidden);
    stop();
    stopTone();
  };
}
