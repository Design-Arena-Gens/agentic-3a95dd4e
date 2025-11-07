"use client";

import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import type { VideoFrame } from "@/types/generation";
import styles from "./frame-player.module.css";

interface FramePlayerProps {
  frames: VideoFrame[];
  fps: number;
}

export function FramePlayer({ frames, fps }: FramePlayerProps) {
  const safeFps = useMemo(() => Math.min(Math.max(fps, 2), 12), [fps]);
  const [index, setIndex] = useState(0);
  const duration = useMemo(() => 1000 / safeFps, [safeFps]);

  useEffect(() => {
    if (frames.length < 2) {
      return;
    }
    const timer = setInterval(() => {
      setIndex((current) => (current + 1) % frames.length);
    }, duration);

    return () => clearInterval(timer);
  }, [frames.length, duration]);

  const active = frames[index] ?? frames[0];
  if (!active) {
    return null;
  }

  return (
    <div className={styles.player}>
      <div className={styles.viewer}>
        <Image
          src={active.imageUrl}
          alt={active.description || active.title}
          fill
          priority
          sizes="(max-width: 768px) 100vw, 480px"
        />
        <span className={styles.badge}>{safeFps} fps</span>
      </div>
      <div className={styles.timeline}>
        {frames.map((frame, frameIndex) => (
          <button
            key={frame.title + frameIndex}
            type="button"
            className={`${styles.marker} ${
              frameIndex === index ? styles.active : ""
            }`}
            onClick={() => setIndex(frameIndex)}
            aria-label={`Show frame ${frameIndex + 1}: ${frame.title}`}
          />
        ))}
      </div>
      <div className={styles.meta}>
        <div className={styles.counter}>
          {index + 1} / {frames.length}
        </div>
        <div className={styles.metaText}>
          <h4>{active.title}</h4>
          <p>{active.description}</p>
        </div>
      </div>
    </div>
  );
}
