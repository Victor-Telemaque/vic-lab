"use client";

import { useReducedMotion } from "framer-motion";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useIntl } from "react-intl";
import { chapters } from "@/data/chapters";
import {
  SPLASH_DURATION_MS,
  bootMetricOrder,
  splashVideoSrc,
  type BootMetricId,
} from "@/data/splash";
import { prefetchVideos } from "@/lib/prefetch-videos";
import styles from "./boot-splash.module.scss";

type Props = {
  /** Fires when the exit animation starts — mount/warm the cinema underneath. */
  onExitStart?: () => void;
  onComplete: () => void;
};

type MetricView = {
  id: BootMetricId;
  value: string;
  warn?: boolean;
  on: boolean;
};

const METRIC_TONES = ["pink", "lime", "cyan", "yellow", "pink"] as const;

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n));
}

function formatTemp(t: number) {
  return `${t.toFixed(0)}°`;
}

function formatPressure(p: number) {
  return `${p.toFixed(1)}`;
}

function formatMw(v: number) {
  return `${v.toFixed(1)}`;
}

function formatDb(v: number) {
  return `${v.toFixed(0)}`;
}

export function BootSplash({ onExitStart, onComplete }: Props) {
  const intl = useIntl();
  const shouldReduceMotion = useReducedMotion();
  const [progress, setProgress] = useState(0);
  const [statusIndex, setStatusIndex] = useState(0);
  const [exiting, setExiting] = useState(false);
  const [metrics, setMetrics] = useState<MetricView[]>(() =>
    bootMetricOrder.map((id) => ({ id, value: "—", on: false })),
  );
  const completedRef = useRef(false);
  const exitTimerRef = useRef<number | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [videoReady, setVideoReady] = useState(false);

  const statusLines = useMemo(
    () => [
      intl.formatMessage({ id: "splash.status.0" }),
      intl.formatMessage({ id: "splash.status.1" }),
      intl.formatMessage({ id: "splash.status.2" }),
      intl.formatMessage({ id: "splash.status.3" }),
      intl.formatMessage({ id: "splash.status.4" }),
      intl.formatMessage({ id: "splash.status.5" }),
    ],
    [intl],
  );

  const finish = useCallback(() => {
    if (completedRef.current) {
      return;
    }
    completedRef.current = true;
    setExiting(true);
    setProgress(100);
    onExitStart?.();
    exitTimerRef.current = window.setTimeout(() => {
      onComplete();
    }, 1100);
  }, [onComplete, onExitStart]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !splashVideoSrc) {
      setVideoReady(true);
      return;
    }

    let revealed = false;
    const markReady = () => {
      if (revealed) return;
      revealed = true;
      setVideoReady(true);
    };

    // Reveal on first paintable frame (faster than waiting for canplay).
    if (typeof video.requestVideoFrameCallback === "function") {
      video.requestVideoFrameCallback(() => markReady());
    }
    video.addEventListener("loadeddata", markReady);
    video.addEventListener("playing", markReady);
    video.addEventListener("canplay", markReady);

    if (video.readyState >= 2) {
      markReady();
    }

    video.loop = true;
    video.preload = "auto";
    void video.load();
    void video.play().catch(() => undefined);

    return () => {
      video.removeEventListener("loadeddata", markReady);
      video.removeEventListener("playing", markReady);
      video.removeEventListener("canplay", markReady);
    };
  }, []);

  useEffect(() => {
    if (!exiting) return;
    prefetchVideos([
      chapters[0]?.videoSrc ?? "",
      chapters[1]?.videoSrc ?? "",
    ]);
  }, [exiting]);

  useEffect(() => {
    if (shouldReduceMotion) {
      finish();
      return;
    }

    document.documentElement.classList.add("cinema-lock");

    const started = performance.now();
    let raf = 0;

    const tick = (now: number) => {
      const elapsed = now - started;
      const t = clamp(elapsed / SPLASH_DURATION_MS, 0, 1);
      const pct = Math.floor(t * 100);
      setProgress(pct);

      const line = Math.min(
        statusLines.length - 1,
        Math.floor(t * statusLines.length),
      );
      setStatusIndex(line);

      const coreTemp = 18 + t * 64.7;
      const pressure = 98.2 + Math.sin(t * 12) * 1.4 + t * 3.1;
      const power = 2.1 + t * 18.4 + Math.sin(t * 9) * 0.6;
      const signal = -42 + t * 38 + Math.sin(t * 7) * 1.2;
      const navReady = t > 0.62;

      setMetrics([
        {
          id: "coreTemp",
          value: formatTemp(coreTemp),
          warn: coreTemp > 70,
          on: t > 0.06,
        },
        {
          id: "hullPressure",
          value: formatPressure(pressure),
          on: t > 0.14,
        },
        {
          id: "navLock",
          value: navReady
            ? intl.formatMessage({ id: "splash.nav.locked" })
            : intl.formatMessage({ id: "splash.nav.seeking" }),
          on: t > 0.22,
        },
        {
          id: "powerDraw",
          value: formatMw(power),
          on: t > 0.3,
        },
        {
          id: "signalGain",
          value: formatDb(signal),
          on: t > 0.4,
        },
      ]);

      if (t >= 1) {
        finish();
        return;
      }

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      if (exitTimerRef.current) {
        window.clearTimeout(exitTimerRef.current);
      }
    };
  }, [finish, intl, shouldReduceMotion, statusLines.length]);

  return (
    <div
      className={styles.splash}
      data-exiting={exiting ? "true" : "false"}
      role="dialog"
      aria-modal="true"
      aria-label={intl.formatMessage({ id: "splash.aria" })}
    >
      {splashVideoSrc ? (
        <video
          ref={videoRef}
          className={styles.video}
          data-ready={videoReady ? "true" : "false"}
          src={splashVideoSrc}
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          // @ts-expect-error fetchPriority is valid on video in modern browsers
          fetchPriority="high"
        />
      ) : null}

      <div className={styles.popLayer} aria-hidden>
        <div className={styles.halftone} />
        <div className={styles.blob} data-tone="pink" />
        <div className={styles.blob} data-tone="lime" />
        <div className={styles.blob} data-tone="cyan" />
        <div className={styles.burst} />
        <div className={styles.star} data-pos="a" />
        <div className={styles.star} data-pos="b" />
      </div>

      <div className={styles.frame}>
        <div className={styles.frameHalftone} aria-hidden />

        <header className={styles.brand}>
          <p className={styles.brandMark}>
            {intl.formatMessage({ id: "splash.brand" })}
          </p>
          <p className={styles.brandSub}>
            {intl.formatMessage({ id: "splash.subsystem" })}
          </p>
        </header>

        <div className={styles.statusBubble}>
          <p className={styles.status}>
            {statusLines[statusIndex]}
            <span className={styles.statusCaret} aria-hidden>
              !
            </span>
          </p>
        </div>

        <ul className={styles.metrics}>
          {metrics.map((metric, index) => (
            <li
              key={metric.id}
              className={`${styles.metric} ${metric.warn ? styles.metricWarn : ""}`}
              data-on={metric.on ? "true" : "false"}
              data-tone={METRIC_TONES[index % METRIC_TONES.length]}
              style={{ transitionDelay: `${index * 55}ms` }}
            >
              <span className={styles.metricLabel}>
                {intl.formatMessage({ id: `splash.metric.${metric.id}` })}
              </span>
              <span className={styles.metricValue}>{metric.value}</span>
            </li>
          ))}
        </ul>

        <div className={styles.progressBlock}>
          <div className={styles.progressTop}>
            <span>{intl.formatMessage({ id: "splash.progressLabel" })}</span>
            <span className={styles.progressPct}>{progress}%</span>
          </div>
          <div
            className={styles.track}
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progress}
          >
            <div className={styles.fill} style={{ width: `${progress}%` }} />
            <div className={styles.trackDots} aria-hidden />
          </div>
        </div>

        <button type="button" className={styles.skip} onClick={finish}>
          <span className={styles.skipHalftone} aria-hidden />
          <span className={styles.skipLabel}>
            {intl.formatMessage({ id: "splash.skip" })}
          </span>
        </button>
      </div>
    </div>
  );
}
