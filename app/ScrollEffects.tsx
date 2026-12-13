"use client";

import { useEffect } from "react";
import { startScrollEffects } from "./scroll";

/* Mounts the page's scroll effects (app/scroll.ts). It draws nothing
   itself: the effects find their blocks by the data attributes in the
   markup (data-rise-group, data-rise, data-unfold) and the main project
   by its id. */
export default function ScrollEffects() {
  useEffect(() => startScrollEffects(), []);
  return null;
}
