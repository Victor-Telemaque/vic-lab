"use client";

import { useIntl } from "react-intl";
import { useAppLocale } from "@/components/i18n/intl-provider";
import { chapters, type ChapterId } from "@/data/chapters";
import { resolveMorphFrame } from "@/lib/chapter-progress";
import styles from "./cinema-chrome.module.scss";

type Props = {
  activeId: ChapterId;
  /** Continuous reel progress (0 … chapters-1). */
  progress?: number;
  visible?: boolean;
  onSelectChapter?: (index: number) => void;
};

/**
 * Locale controls + cinematic channel tuner.
 * Hairline ticks + continuous caret — not a bullet list.
 */
export function CinemaChrome({
  activeId,
  progress = 0,
  visible = true,
  onSelectChapter,
}: Props) {
  const intl = useIntl();
  const { locale, setLocale } = useAppLocale();

  if (!visible) {
    return null;
  }

  const max = Math.max(1, chapters.length - 1);
  const frame = resolveMorphFrame(progress, chapters.length);
  const needlePct = (Math.min(max, Math.max(0, progress)) / max) * 100;
  const seeking = !frame.isSettled;
  const fromLabel = intl.formatMessage({
    id: chapters[frame.from]?.navLabelKey ?? "nav.chapters.signal",
  });
  const toLabel = intl.formatMessage({
    id: chapters[frame.to]?.navLabelKey ?? "nav.chapters.signal",
  });

  return (
    <>
      <div className={styles.chrome}>
        <button
          type="button"
          className={`${styles.button} ${locale === "fr" ? styles.buttonActive : ""}`}
          onClick={() => setLocale("fr")}
          aria-pressed={locale === "fr"}
        >
          {intl.formatMessage({ id: "language.fr" })}
        </button>
        <button
          type="button"
          className={`${styles.button} ${locale === "en" ? styles.buttonActive : ""}`}
          onClick={() => setLocale("en")}
          aria-pressed={locale === "en"}
        >
          {intl.formatMessage({ id: "language.en" })}
        </button>
      </div>

      <nav
        className={styles.tuner}
        aria-label={intl.formatMessage({ id: "chapters.tunerAria" })}
        data-seeking={seeking ? "true" : "false"}
      >
        <ul className={styles.channels}>
          {chapters.map((chapter, index) => {
            const isActive = chapter.id === activeId;
            const isEndpoint = index === frame.from || index === frame.to;
            const top = (index / max) * 100;
            const label = intl.formatMessage({ id: chapter.navLabelKey });

            return (
              <li
                key={chapter.id}
                className={styles.channel}
                style={{ top: `${top}%` }}
                data-active={isActive ? "true" : "false"}
                data-endpoint={isEndpoint ? "true" : "false"}
              >
                <button
                  type="button"
                  className={styles.channelBtn}
                  aria-current={isActive ? "true" : undefined}
                  aria-label={label}
                  onClick={() => onSelectChapter?.(index)}
                >
                  <span className={styles.channelLabel}>{label}</span>
                  <span className={styles.tick} aria-hidden />
                </button>
              </li>
            );
          })}
        </ul>

        <div className={styles.track} aria-hidden>
          <span className={styles.rail} />
          <span
            className={styles.progress}
            style={{ height: `${needlePct}%` }}
          />
          <span
            className={styles.caret}
            style={{ top: `${needlePct}%` }}
          />
        </div>

        <p
          className={styles.seeking}
          data-show={seeking ? "true" : "false"}
          aria-live="polite"
        >
          <span className={styles.seekingMeta}>
            {intl.formatMessage({ id: "chapters.seeking" })}
          </span>
          <span className={styles.seekingRoute}>
            {fromLabel}
            <span aria-hidden> → </span>
            {toLabel}
          </span>
          <span className={styles.seekingMeter} aria-hidden>
            <span
              className={styles.seekingFill}
              style={{ transform: `scaleX(${frame.morph})` }}
            />
          </span>
        </p>
      </nav>
    </>
  );
}
