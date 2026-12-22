"use client";

import { useEffect } from "react";
import { startScrollEffects } from "./scroll";

/* Mounts the page's scroll effects (app/scroll.ts). It draws nothing
   itself: the effects find their blocks by the data attributes in the
   markup (data-scene, data-info, data-reveal, data-play). */
export default function ScrollEffects() {
  useEffect(() => {
    return startScrollEffects();
  }, []);
  return null;
}
