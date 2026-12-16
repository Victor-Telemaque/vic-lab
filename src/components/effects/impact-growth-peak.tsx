"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useIntl } from "react-intl";
import styles from "./impact-growth-peak.module.scss";

type Props = {
  active?: boolean;
};

const CURVE =
  "M28 268 C88 258 130 246 168 220 C220 182 250 150 292 108 C330 70 368 40 412 22";

function easeOutCubic(t: number) {
  return 1 - (1 - t) ** 3;
}

export function ImpactGrowthPeak({ active = false }: Props) {
  const intl = useIntl();
  const uid = useId().replace(/:/g, "");
  const fillId = `impactPeakFill-${uid}`;
  const strokeId = `impactPeakStroke-${uid}`;
  const lineRef = useRef<SVGPathElement>(null);
  const [drawn, setDrawn] = useState(false);

  useEffect(() => {
    const line = lineRef.current;
    if (!line) return;

    const length = line.getTotalLength();
    line.style.strokeDasharray = `${length}`;
    line.style.strokeDashoffset = `${length}`;
    setDrawn(false);

    if (!active) return;

    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    if (reduceMotion) {
      line.style.strokeDashoffset = "0";
      setDrawn(true);
      return;
    }

    // Wait for the container fade-in before drawing the curve
    const startDelay = 420;
    const duration = 2200;
    let frame = 0;
    let startAt = 0;

    const timeout = window.setTimeout(() => {
      startAt = performance.now();

      const tick = (now: number) => {
        const progress = easeOutCubic(Math.min(1, (now - startAt) / duration));
        line.style.strokeDashoffset = `${length * (1 - progress)}`;

        if (progress < 1) {
          frame = requestAnimationFrame(tick);
          return;
        }

        setDrawn(true);
      };

      frame = requestAnimationFrame(tick);
    }, startDelay);

    return () => {
      window.clearTimeout(timeout);
      cancelAnimationFrame(frame);
    };
  }, [active]);

  return (
    <aside
      className={styles.peak}
      data-active={active ? "true" : "false"}
      data-drawn={drawn ? "true" : "false"}
      aria-label={intl.formatMessage({ id: "why.chartAria" })}
    >
      <p className={styles.kicker}>
        {intl.formatMessage({ id: "why.chartKicker" })}
      </p>

      <svg
        className={styles.chart}
        viewBox="0 0 440 300"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden
      >
        <defs>
          <linearGradient id={fillId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#c8ff6a" stopOpacity="0.38" />
            <stop offset="100%" stopColor="#c8ff6a" stopOpacity="0" />
          </linearGradient>
          <linearGradient id={strokeId} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.32" />
            <stop offset="50%" stopColor="#c8ff6a" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#7dffb3" stopOpacity="1" />
          </linearGradient>
        </defs>

        <path
          className={styles.grid}
          d="M28 268 H412 M28 200 H412 M28 132 H412 M28 64 H412"
        />

        <path
          className={styles.area}
          d={`${CURVE} L412 268 L28 268 Z`}
          fill={`url(#${fillId})`}
        />
        <path
          ref={lineRef}
          className={styles.line}
          d={CURVE}
          stroke={`url(#${strokeId})`}
        />

        <g className={styles.marker}>
          <circle cx="412" cy="22" r="11" className={styles.markerGlow} />
          <circle cx="412" cy="22" r="4.5" className={styles.markerCore} />
        </g>
      </svg>

      <div className={styles.axis}>
        <span>{intl.formatMessage({ id: "why.chartBefore" })}</span>
        <span>{intl.formatMessage({ id: "why.chartAfter" })}</span>
      </div>
    </aside>
  );
}
