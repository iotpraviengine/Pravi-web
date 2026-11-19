"use client";

import { useState } from "react";
import { Pause, Play } from "lucide-react";
import { useUi } from "@/i18n/client";

/** Pause/play for the logo strip it sits in: marks the surrounding .marquee, and CSS holds the track still. */
export function MarqueeToggle() {
  const ui = useUi().motion;
  const [paused, setPaused] = useState(false);

  return (
    <button
      type="button"
      className="media-toggle marquee-toggle"
      aria-pressed={paused}
      aria-label={paused ? ui.playLogos : ui.pauseLogos}
      onClick={(e) => {
        const next = !paused;
        e.currentTarget.closest(".marquee")?.toggleAttribute("data-paused", next);
        setPaused(next);
      }}
    >
      {paused ? <Play size={16} fill="currentColor" aria-hidden="true" /> : <Pause size={16} fill="currentColor" aria-hidden="true" />}
    </button>
  );
}
