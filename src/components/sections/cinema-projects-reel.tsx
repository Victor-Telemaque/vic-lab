"use client";

import Image from "next/image";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  type Variants,
} from "framer-motion";
import { useCallback, useRef, useState } from "react";
import { FiChevronLeft, FiChevronRight } from "react-icons/fi";
import { useIntl } from "react-intl";
import type { PartnerProject } from "@/data/portfolio-content";
import type { Locale } from "@/i18n/messages";
import { ProjectDetailsModal } from "@/components/sections/project-details-modal";
import styles from "./cinema-projects-reel.module.scss";

type Props = {
  projects: PartnerProject[];
  locale: Locale;
};

const slideVariants: Variants = {
  enter: (direction: number) => ({
    x: direction >= 0 ? 72 : -72,
    opacity: 0,
    filter: "blur(10px)",
    scale: 0.98,
  }),
  center: {
    x: 0,
    opacity: 1,
    filter: "blur(0px)",
    scale: 1,
  },
  exit: (direction: number) => ({
    x: direction >= 0 ? -56 : 56,
    opacity: 0,
    filter: "blur(8px)",
    scale: 0.985,
  }),
};

export function CinemaProjectsReel({ projects, locale }: Props) {
  const intl = useIntl();
  const shouldReduceMotion = useReducedMotion();
  const [[index, direction], setStep] = useState([0, 0]);
  const [modalProject, setModalProject] = useState<PartnerProject | null>(null);
  const hoverTimerRef = useRef<number | null>(null);

  const project = projects[index];
  const hasDetails = Boolean(project?.details?.[locale]);

  const go = useCallback(
    (next: number) => {
      const clamped = Math.min(projects.length - 1, Math.max(0, next));
      if (clamped === index) return;
      setStep([clamped, clamped > index ? 1 : -1]);
    },
    [index, projects.length],
  );

  const openModal = useCallback(() => {
    if (!project?.details?.[locale]) return;
    setModalProject(project);
  }, [locale, project]);

  const clearHoverTimer = useCallback(() => {
    if (hoverTimerRef.current != null) {
      window.clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = null;
    }
  }, []);

  const handleReadMoreEnter = useCallback(() => {
    clearHoverTimer();
    hoverTimerRef.current = window.setTimeout(() => {
      openModal();
    }, 140);
  }, [clearHoverTimer, openModal]);

  if (!project) {
    return null;
  }

  const indexLabel = String(index + 1).padStart(2, "0");

  return (
    <div className={styles.reel}>
      <div className={styles.stage}>
        <div className={styles.viewport}>
          <AnimatePresence mode="wait" custom={direction}>
            <motion.article
              key={project.id}
              className={styles.slide}
              custom={direction}
              variants={shouldReduceMotion ? undefined : slideVariants}
              initial={shouldReduceMotion ? false : "enter"}
              animate="center"
              exit={shouldReduceMotion ? undefined : "exit"}
              transition={
                shouldReduceMotion
                  ? { duration: 0 }
                  : { duration: 0.55, ease: [0.22, 1, 0.36, 1] }
              }
            >
              <div className={styles.meta}>
                <motion.p
                  className={styles.index}
                  aria-hidden
                  initial={shouldReduceMotion ? false : { opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.08, duration: 0.45 }}
                >
                  {indexLabel}
                </motion.p>
                <motion.div
                  className={styles.logoPlate}
                  initial={shouldReduceMotion ? false : { opacity: 0, scale: 0.92 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.12, duration: 0.4 }}
                >
                  <Image
                    src={project.logoSrc}
                    alt=""
                    width={200}
                    height={72}
                    unoptimized
                    style={{ width: "auto", height: "auto" }}
                    className={styles.logo}
                  />
                </motion.div>
              </div>

              <motion.p
                className={styles.role}
                initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.14, duration: 0.4 }}
              >
                {project.role[locale]}
              </motion.p>
              <motion.h3
                className={styles.name}
                initial={shouldReduceMotion ? false : { opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.18, duration: 0.45 }}
              >
                {project.name}
              </motion.h3>
              <motion.p
                className={styles.summary}
                initial={shouldReduceMotion ? false : { opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.24, duration: 0.45 }}
              >
                {project.summary[locale]}
              </motion.p>

              <motion.ul
                className={styles.tags}
                initial={shouldReduceMotion ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.3, duration: 0.4 }}
              >
                {project.tags.map((tag) => (
                  <li key={tag}>{tag}</li>
                ))}
              </motion.ul>
            </motion.article>
          </AnimatePresence>
        </div>

        <div className={styles.footer}>
          {hasDetails ? (
            <button
              type="button"
              className={styles.open}
              onMouseEnter={handleReadMoreEnter}
              onMouseLeave={clearHoverTimer}
              onFocus={handleReadMoreEnter}
              onClick={openModal}
            >
              <span className={styles.openLabel}>
                {intl.formatMessage({ id: "projects.readMore" })}
              </span>
              <span className={styles.openLine} aria-hidden />
            </button>
          ) : (
            <span />
          )}

          <div className={styles.nav}>
            <div className={styles.progress} aria-hidden>
              {projects.map((entry, i) => (
                <button
                  key={entry.id}
                  type="button"
                  className={`${styles.tick} ${i === index ? styles.tickActive : ""}`}
                  onClick={() => go(i)}
                  aria-label={entry.name}
                />
              ))}
            </div>
            <button
              type="button"
              className={styles.navButton}
              onClick={() => go(index - 1)}
              disabled={index === 0}
              aria-label={intl.formatMessage({ id: "projects.carousel.prev" })}
            >
              <FiChevronLeft />
            </button>
            <button
              type="button"
              className={styles.navButton}
              onClick={() => go(index + 1)}
              disabled={index >= projects.length - 1}
              aria-label={intl.formatMessage({ id: "projects.carousel.next" })}
            >
              <FiChevronRight />
            </button>
          </div>
        </div>
      </div>

      <ProjectDetailsModal
        project={modalProject}
        locale={locale}
        onClose={() => setModalProject(null)}
      />
    </div>
  );
}
