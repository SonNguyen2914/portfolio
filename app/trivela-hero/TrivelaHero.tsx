"use client";

import { useSyncExternalStore } from "react";
import { TRIVELA_URL } from "../site";
import FieldStage from "./FieldStage";
import s from "./landing.module.css";

/* TRIVELA'S OWN FIRST SCREEN, LIVE. This is the landing page's component
   (FieldStage, its "hero" rendering), its data and its styles, copied from
   the Trivela repo: the headline, the switch of the eleven competitions,
   both rating planes and the panel. On this page the scroll picks the
   view (app/scroll.ts presses the switch: All, the Premier League, La
   Liga); the reader can still press any of the eleven keys, and Play
   runs the same three on a timer. Under reduced motion it rests on All.

   `.tv` (globals.css) carries the colour and type tokens the component
   reads on Trivela's own pages, so nothing here depends on this site's
   palette. */
const RM = "(prefers-reduced-motion: reduce)";
const subscribe = (fn: () => void) => {
  const mq = window.matchMedia(RM);
  mq.addEventListener("change", fn);
  return () => mq.removeEventListener("change", fn);
};

export default function TrivelaHero() {
  const reduced = useSyncExternalStore(subscribe, () => window.matchMedia(RM).matches, () => false);
  return (
    <div className={`${s.root} tv`} data-motion="off">
      <FieldStage mode="hero" enabled={!reduced} heroAside={(
        <span className={s.heroAside}>
          <a href={`${TRIVELA_URL}/trivela/var`}>Now with Trivela VAR →</a>
        </span>
      )} />
    </div>
  );
}
