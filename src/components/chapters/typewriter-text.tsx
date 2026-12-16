"use client";

import { useEffect, useState } from "react";

type Props = {
  text: string;
  active: boolean;
  className?: string;
  as?: "p" | "h1" | "h2" | "span";
  /** ms per character */
  charMs?: number;
  /** delay before typing starts */
  delayMs?: number;
  showCaret?: boolean;
  onComplete?: () => void;
};

export function TypewriterText({
  text,
  active,
  className,
  as: Tag = "p",
  charMs = 22,
  delayMs = 120,
  showCaret = true,
  onComplete,
}: Props) {
  const [visibleCount, setVisibleCount] = useState(0);
  const [done, setDone] = useState(false);
  const [activeGate, setActiveGate] = useState(active);

  // Reset when `active` flips — adjust state during render (not in an effect).
  if (active !== activeGate) {
    setActiveGate(active);
    setVisibleCount(0);
    setDone(false);
  }

  useEffect(() => {
    if (!active) {
      return;
    }

    let cancelled = false;
    let intervalId = 0;
    const startId = window.setTimeout(() => {
      if (cancelled) {
        return;
      }
      let i = 0;
      intervalId = window.setInterval(() => {
        i += 1;
        setVisibleCount(i);
        if (i >= text.length) {
          window.clearInterval(intervalId);
          setDone(true);
          onComplete?.();
        }
      }, charMs);
    }, delayMs);

    return () => {
      cancelled = true;
      window.clearTimeout(startId);
      window.clearInterval(intervalId);
    };
  }, [active, text, charMs, delayMs, onComplete]);

  const shown = active ? text.slice(0, visibleCount) : "";

  return (
    <Tag className={className} aria-label={text}>
      <span aria-hidden>{shown}</span>
      {active && showCaret && !done ? (
        <span aria-hidden className="typewriterCaret">
          |
        </span>
      ) : null}
    </Tag>
  );
}
