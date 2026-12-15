"use client";

import { useIntl } from "react-intl";
import { chapters, type ChapterId } from "@/data/chapters";
import styles from "./chapter-nav.module.scss";

type Props = {
  activeId: ChapterId;
  onNavigate: (id: ChapterId) => void;
  visible?: boolean;
};

export function ChapterNav({ activeId, onNavigate, visible = true }: Props) {
  const intl = useIntl();

  if (!visible) {
    return null;
  }

  return (
    <nav
      className={styles.host}
      aria-label={intl.formatMessage({ id: "nav.chapters.ariaLabel" })}
    >
      <ul className={styles.list}>
        {chapters.map((chapter) => {
          const isActive = chapter.id === activeId;
          return (
            <li key={chapter.id} className={styles.item}>
              <button
                type="button"
                className={`${styles.button} ${isActive ? styles.buttonActive : ""}`}
                aria-current={isActive ? "true" : undefined}
                onClick={() => onNavigate(chapter.id)}
              >
                <span className={styles.label}>
                  {intl.formatMessage({ id: chapter.navLabelKey })}
                </span>
                <span className={styles.dot} aria-hidden />
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
