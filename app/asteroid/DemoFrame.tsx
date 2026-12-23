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
   taken (the demo never looks outside its own window to find out). */
export default function DemoFrame() {
  const frame = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    const f = frame.current;
    if (!f || typeof ResizeObserver === "undefined") return;
    let seen: ResizeObserver | null = null;
    const fit = () => {
      const body = f.contentDocument?.body;
      if (body && body.offsetHeight > 200) f.style.height = `${Math.ceil(body.offsetHeight)}px`;
    };
    const hook = () => {
      seen?.disconnect();
      const body = f.contentDocument?.body;
      if (!body || !f.contentWindow || f.contentWindow.location.href === "about:blank") return;
      seen = new ResizeObserver(fit);
      seen.observe(body);
      fit();
    };
    f.addEventListener("load", hook);
    hook();
    return () => { f.removeEventListener("load", hook); seen?.disconnect(); f.style.height = ""; };
  }, []);

  return <iframe ref={frame} src="/asteroid/demo.html?framed=1" title="Interactive 3D asteroid orbit demo" loading="lazy" />;
}
