"use client";

import { useIntl } from "react-intl";
import { useAppLocale } from "@/components/i18n/intl-provider";
import { chapters, type ChapterId } from "@/data/chapters";
import styles from "./cinema-chrome.module.scss";

type Props = {
  activeId: ChapterId;
  visible?: boolean;
};

/** Minimal cinematic chrome — locale only. */
export function CinemaChrome({ activeId, visible = true }: Props) {
  const intl = useIntl();
  const { locale, setLocale } = useAppLocale();

  if (!visible) {
    return null;
  }

  const activeIndex = chapters.findIndex((chapter) => chapter.id === activeId);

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

      <div className={styles.progress} aria-hidden>
        {chapters.map((chapter, index) => (
          <span
            key={chapter.id}
            className={`${styles.tick} ${index === activeIndex ? styles.tickActive : ""}`}
          />
        ))}
      </div>
    </>
  );
}
