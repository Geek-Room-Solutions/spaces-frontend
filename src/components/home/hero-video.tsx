"use client";

import { Pause, Play, Volume2, VolumeX } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { asset } from "@/lib/asset";

const controlClass =
  "grid size-10 place-items-center rounded-full border border-white/20 bg-black/45 text-white backdrop-blur-md transition-colors hover:bg-black/65 focus-visible:ring-4 focus-visible:ring-white/30 focus-visible:outline-none";

/**
 * The hero's Spaces film: plays muted on a loop (browsers only autoplay silent video), with
 * buttons to turn the sound on and to pause. Visitors who prefer reduced motion start paused.
 */
export function HeroVideo() {
  const video = useRef<HTMLVideoElement>(null);
  const [muted, setMuted] = useState(true);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const v = video.current;
    if (!v || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Autoplay can still be refused (e.g. data saver); the play button stays available.
    v.play().catch(() => {});
  }, []);

  const toggleSound = () => {
    const v = video.current;
    if (!v) return;
    v.muted = !v.muted;
    setMuted(v.muted);
    if (!v.muted && v.paused) v.play().catch(() => {});
  };
  const togglePlay = () => {
    const v = video.current;
    if (!v) return;
    if (v.paused) v.play().catch(() => {});
    else v.pause();
  };

  return (
    <div className="glass mx-auto max-w-[1080px] rounded-[36px] p-2 sm:p-3">
      <div className="relative overflow-hidden rounded-[28px] bg-[#0b0b0c]">
        <video
          ref={video}
          className="aspect-video w-full object-cover"
          src={asset("/videos/spaces.mp4")}
          poster={asset("/videos/spaces-poster.jpg")}
          muted
          loop
          playsInline
          preload="auto"
          aria-label="Spaces by Geek Room: how it started and where it's going"
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onVolumeChange={(e) => setMuted(e.currentTarget.muted)}
        />
        <div className="absolute right-3 bottom-3 flex gap-2 sm:right-5 sm:bottom-5">
          <button
            type="button"
            onClick={togglePlay}
            aria-label={playing ? "Pause video" : "Play video"}
            className={controlClass}
          >
            {playing ? <Pause className="size-4" /> : <Play className="size-4" />}
          </button>
          <button
            type="button"
            onClick={toggleSound}
            aria-label={muted ? "Turn sound on" : "Turn sound off"}
            aria-pressed={!muted}
            className={controlClass}
          >
            {muted ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}
          </button>
        </div>
      </div>
    </div>
  );
}
