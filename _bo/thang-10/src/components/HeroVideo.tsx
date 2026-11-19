"use client";

import { useEffect, useRef, useState } from "react";
import { preload } from "react-dom";
import { Pause, Play } from "lucide-react";
import { useUi } from "@/i18n/client";

type Props = {
  mp4: string;
  webm?: string;
  mobileMp4?: string;
  poster: string;
};

/**
 * Muted, looping background video. Plays only while it is on screen (decoding a video nobody sees
 * costs scroll smoothness and battery), and a pause/play button in the corner stops it for good.
 *
 * The server renders the poster alone (it is the first big paint, so it is preloaded); the sources are
 * added after hydration, and not at all for visitors who prefer reduced motion or have data saver on,
 * who keep the poster and never download the clip.
 */
export function HeroVideo({ mp4, webm, mobileMp4, poster }: Props) {
  const ui = useUi().motion;
  const ref = useRef<HTMLVideoElement>(null);
  const [motion, setMotion] = useState(false); // sources attached
  const [paused, setPaused] = useState(false); // by the visitor
  preload(poster, { as: "image", fetchPriority: "high" });

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    const decide = () => setMotion(!mq.matches && !saveData);
    decide();
    mq.addEventListener("change", decide);
    return () => mq.removeEventListener("change", decide);
  }, []);

  useEffect(() => {
    const video = ref.current;
    if (!video || !motion) return;
    video.muted = true; // React does not render the muted attribute; browsers only autoplay muted video
    let visible = true;
    const apply = () => {
      if (paused || !visible) video.pause();
      else void video.play().catch(() => {});
    };
    const io = new IntersectionObserver(
      ([e]) => {
        visible = e.isIntersecting;
        apply();
      },
      { threshold: 0.05 },
    );
    io.observe(video);
    apply();
    return () => io.disconnect();
  }, [motion, paused]);

  return (
    <>
      <video ref={ref} className="hero-video-media" muted loop playsInline preload="auto" poster={poster} aria-hidden="true">
        {motion && (
          <>
            {mobileMp4 && <source src={mobileMp4} type="video/mp4" media="(max-width: 733px)" />}
            {webm && <source src={webm} type="video/webm" />}
            <source src={mp4} type="video/mp4" />
          </>
        )}
      </video>
      {motion && (
        <button
          type="button"
          className="media-toggle hero-video-toggle"
          aria-pressed={paused}
          aria-label={paused ? ui.playVideo : ui.pauseVideo}
          onClick={() => setPaused((v) => !v)}
        >
          {paused ? <Play size={16} fill="currentColor" aria-hidden="true" /> : <Pause size={16} fill="currentColor" aria-hidden="true" />}
        </button>
      )}
    </>
  );
}
