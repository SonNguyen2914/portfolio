"use client";

import { useEffect } from "react";
import { effectsReport, startScrollEffects } from "./scroll";

/* Mounts the page's scroll effects (app/scroll.ts). It draws nothing
   itself: the effects find their blocks by the data attributes in the
   markup (data-scene, data-info, data-reveal, data-play).

   With ?check on the address it also shows one line at the foot of the
   screen saying what the effects found on this device, for sorting out a
   phone on which they do not run. */
export default function ScrollEffects() {
  useEffect(() => {
    const stop = startScrollEffects();
    if (!new URLSearchParams(window.location.search).has("check")) return stop;
    const line = document.createElement("p");
    line.className = "fx-check";
    const say = () => { line.textContent = effectsReport(); };
    say();
    document.body.appendChild(line);
    window.addEventListener("resize", say, { passive: true });
    const again = window.setInterval(say, 1000);
    return () => { stop(); window.removeEventListener("resize", say); window.clearInterval(again); line.remove(); };
  }, []);
  return null;
}
