"use client";

import { useEffect, useRef } from "react";

/* THE 3D DEMO IN ITS FRAME, AS TALL AS THE DEMO IS. The demo is a page of
   its own (public/asteroid/demo.html, the project's own file) and its
   height depends on its width: the view is square up to 600 px, and its
   buttons and figures wrap on a narrow screen. A frame of a fixed height
   either cut its foot off or left a band of nothing under it, and gave
   it a scroll bar of its own inside the page's. So the frame takes its
   height from the demo, and follows it. Without script the frame keeps
   the height the style sheet gives it. ?framed=1 tells the demo it sits
   in a longer page, so its wheel scrolls that page until the view is
   taken (the demo never looks outside its own window to find out).

   THE VIEW NEVER TALLER THAN THE SCREEN. The demo's view is up to 600 px
   tall; on a phone held sideways, or a short laptop window, that was
   more than the screen under the top bar, so the view you drag on could
   not be seen whole. The demo cannot know the screen's height from
   inside its frame, so this page tells it: it sets --view-max on the
   demo's document, which the demo reads as its view's cap. Set again
   when the window's width changes or its height changes by more than a
   phone's toolbars do (a toolbar sliding away mid-scroll must not
   resize the view under the finger). */
const VIEW_MAX = 600;   // the demo's own cap (public/asteroid/demo.html, #canvas-container)
const VIEW_MIN = 240;
export default function DemoFrame() {
  const frame = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    const f = frame.current;
    if (!f || typeof ResizeObserver === "undefined") return;
    let seen: ResizeObserver | null = null;
    let sized = [0, 0];
    const cap = (force: boolean) => {
      const [w, h] = [window.innerWidth, window.innerHeight];
      if (!force && w === sized[0] && Math.abs(h - sized[1]) < 120) return;
      const root = f.contentDocument?.documentElement;
      if (!root) return;
      sized = [w, h];
      const bar = document.querySelector<HTMLElement>("[data-top]")?.offsetHeight ?? 0;
      const room = Math.floor(h - bar - 16);
      if (room < VIEW_MAX) root.style.setProperty("--view-max", `${Math.max(VIEW_MIN, room)}px`);
      else root.style.removeProperty("--view-max");
    };
    const onSize = () => cap(false);
    const fit = () => {
      const body = f.contentDocument?.body;
      if (body && body.offsetHeight > 200) f.style.height = `${Math.ceil(body.offsetHeight)}px`;
    };
    const hook = () => {
      seen?.disconnect();
      const body = f.contentDocument?.body;
      if (!body || !f.contentWindow || f.contentWindow.location.href === "about:blank") return;
      cap(true);
      seen = new ResizeObserver(fit);
      seen.observe(body);
      fit();
    };
    f.addEventListener("load", hook);
    window.addEventListener("resize", onSize);
    hook();
    return () => { f.removeEventListener("load", hook); window.removeEventListener("resize", onSize); seen?.disconnect(); f.style.height = ""; };
  }, []);

  return <iframe ref={frame} src="/asteroid/demo.html?framed=1" title="Interactive 3D asteroid orbit demo" loading="lazy" />;
}
