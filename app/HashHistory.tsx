"use client";

import { useEffect } from "react";

/* BACK, AFTER A #LINK. A plain link to a place on the same page (the top
   bar's "Projects", "See all projects", the list of projects, "Back to the
   top") makes a history entry that carries no state. Next's router keeps
   its own note in each entry's state and ignores a Back that lands on an
   entry without one. So a reader who used any of those links, went on to
   another page of the site and pressed Back saw the address change and
   the other page stay where it was: Back did nothing (measured 12-23, in
   Chromium and Firefox).

   The browser still does the move itself (the scroll, the focus, :target);
   this only gives the new entry the note the entry before it had, which is
   the right one, since both are the same page. It reads and writes the
   state whole and never looks inside it. Draws nothing. */
export default function HashHistory() {
  useEffect(() => {
    let last: unknown = window.history.state;
    const note = () => { if (window.history.state) last = window.history.state; };
    const mend = () => {
      if (window.history.state == null && last) window.history.replaceState(last, "");
      else note();
    };
    // the state as it stands just before a link is followed, by pointer or by key
    window.addEventListener("click", note, true);
    window.addEventListener("keydown", note, true);
    window.addEventListener("hashchange", mend);
    return () => {
      window.removeEventListener("click", note, true);
      window.removeEventListener("keydown", note, true);
      window.removeEventListener("hashchange", mend);
    };
  }, []);
  return null;
}
