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
import { attachSeamlessLoop } from "@/lib/seamless-video-loop";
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

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n));
}

function formatTemp(t: number) {
  return `${t.toFixed(1)}°C`;
}

function formatPressure(p: number) {
  return `${p.toFixed(2)} kPa`;
}

function formatMw(v: number) {
  return `${v.toFixed(1)} MW`;
}

function formatDb(v: number) {
  return `${v.toFixed(1)} dB`;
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
  const [coords, setCoords] = useState({
    lat: "43.2965° N",
    lon: "005.3698° E",
    alt: "012.4 km",
    tick: "0x00F4",
  });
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
    // Network warm only — don't decode every chapter during splash.
    prefetchVideos([
      splashVideoSrc,
      chapters[0]?.videoSrc ?? "",
      chapters[1]?.videoSrc ?? "",
    ]);
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !splashVideoSrc) {
      setVideoReady(true);
      return;
    }

    const markReady = () => setVideoReady(true);
    if (video.readyState >= 2) {
      markReady();
    } else {
      video.addEventListener("loadeddata", markReady);
      video.addEventListener("canplay", markReady);
    }

    const detachLoop = attachSeamlessLoop(video, {
      endPadSec: 0.15,
      startPadSec: 0.05,
    });
    void video.play().catch(() => undefined);

    return () => {
      detachLoop();
      video.removeEventListener("loadeddata", markReady);
      video.removeEventListener("canplay", markReady);
    };
  }, []);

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

      if (Math.floor(elapsed / 180) !== Math.floor((elapsed - 16) / 180)) {
        const hex = Math.floor(0x00a0 + t * 0x1f40)
          .toString(16)
          .toUpperCase()
          .padStart(4, "0");
        setCoords({
          lat: `${(43.2 + Math.sin(t * 8) * 0.08).toFixed(4)}° N`,
          lon: `${(5.3 + Math.cos(t * 6) * 0.09).toFixed(4)}° E`,
          alt: `${(8 + t * 14.6).toFixed(1)} km`,
          tick: `0x${hex}`,
        });
      }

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
          playsInline
          preload="auto"
        />
      ) : null}
      <div className={styles.veil} aria-hidden />
      <div className={styles.scan} aria-hidden />

      <div className={styles.frame}>
        <header className={styles.brand}>
          <p className={styles.brandMark}>
            {intl.formatMessage({ id: "splash.brand" })}
          </p>
          <p className={styles.brandSub}>
            {intl.formatMessage({ id: "splash.subsystem" })}
          </p>
        </header>

        <p className={styles.status}>
          {statusLines[statusIndex]}
          <span className={styles.statusCaret} aria-hidden>
            _
          </span>
        </p>

        <ul className={styles.metrics}>
          {metrics.map((metric) => (
            <li
              key={metric.id}
              className={`${styles.metric} ${metric.warn ? styles.metricWarn : ""}`}
              data-on={metric.on ? "true" : "false"}
            >
              <span>{intl.formatMessage({ id: `splash.metric.${metric.id}` })}</span>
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
          </div>
        </div>

        <div className={styles.coords} aria-hidden>
          <span>LAT {coords.lat}</span>
          <span>LON {coords.lon}</span>
          <span>ALT {coords.alt}</span>
          <span>SEQ {coords.tick}</span>
        </div>

        <button type="button" className={styles.skip} onClick={finish}>
          {intl.formatMessage({ id: "splash.skip" })}
        </button>
      </div>
    </div>
  );
}
