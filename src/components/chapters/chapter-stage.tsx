"use client";

import { useIntl } from "react-intl";
import { useAppLocale } from "@/components/i18n/intl-provider";
import { TypewriterText } from "@/components/chapters/typewriter-text";
import { DeliveryGrowthChart } from "@/components/effects/delivery-growth-chart";
import { CinemaProjectsReel } from "@/components/sections/cinema-projects-reel";
import { StackCarousel } from "@/components/sections/stack-carousel";
import { StoryPatchBoard } from "@/components/sections/story-patch-board";
import {
  partnerProjects,
  skillHighlights,
  stackLogos,
} from "@/data/portfolio-content";
import type { ChapterDefinition } from "@/data/chapters";
import { useSiteNavigation } from "@/components/navigation/site-navigation-context";
import styles from "./chapter-stage.module.scss";

type Props = {
  chapter: ChapterDefinition;
  isActive: boolean;
  isAccessible?: boolean;
  progressOpacity?: number;
  style?: React.CSSProperties;
  stageRef?: React.Ref<HTMLElement>;
  revealKey?: string;
};

export function ChapterStage({
  chapter,
  isActive,
  isAccessible = isActive,
  progressOpacity = 1,
  style,
  stageRef,
  revealKey,
}: Props) {
  const intl = useIntl();
  const { locale } = useAppLocale();
  const { navigateToSection } = useSiteNavigation();
  const isWide = chapter.id === "projects" || chapter.id === "impact";
  const typing = Boolean(isAccessible);

  const title = intl.formatMessage({ id: chapter.titleKey });
  const label = intl.formatMessage({ id: chapter.labelKey });
  const hook = chapter.hookKey
    ? intl.formatMessage({ id: chapter.hookKey })
    : "";
  const body = chapter.bodyKey
    ? intl.formatMessage({ id: chapter.bodyKey })
    : "";
  const bodySecondary = chapter.bodySecondaryKey
    ? intl.formatMessage({ id: chapter.bodySecondaryKey })
    : "";

  return (
    <section
      ref={stageRef}
      id={chapter.id}
      className={`${styles.stage} ${isActive ? styles.stageActive : ""} ${isWide ? styles.stageWide : ""}`}
      aria-hidden={!isAccessible}
      data-chapter={chapter.id}
      data-reveal={revealKey}
      style={{
        ...style,
        opacity: isActive ? progressOpacity : 0,
      }}
    >
      <div
        className={`${styles.inner} ${isWide ? styles.innerWide : ""} ${isWide ? styles.innerOpen : ""}`}
      >
        {chapter.id === "signal" ? (
          <p
            className={`${styles.name} ${styles.fadeLine}`}
            data-show={typing ? "true" : "false"}
            style={{ transitionDelay: "0ms" }}
          >
            {intl.formatMessage({ id: "hero.name" })}
          </p>
        ) : null}

        <TypewriterText
          as="p"
          className={styles.label}
          text={label}
          active={typing}
          charMs={42}
          delayMs={220}
        />

        <TypewriterText
          as={chapter.id === "signal" ? "h1" : "h2"}
          className={styles.title}
          text={title}
          active={typing}
          charMs={32}
          delayMs={520}
        />

        {hook ? (
          <p
            className={`${styles.hook} ${styles.fadeLine}`}
            data-show={typing ? "true" : "false"}
            style={{ transitionDelay: "1100ms" }}
          >
            {hook}
          </p>
        ) : null}

        {body && chapter.id !== "impact" ? (
          <p
            className={`${styles.body} ${styles.fadeLine}`}
            data-show={typing ? "true" : "false"}
            style={{ transitionDelay: "1450ms" }}
          >
            {body}
          </p>
        ) : null}

        {bodySecondary && chapter.id !== "impact" ? (
          <p
            className={`${styles.bodySecondary} ${styles.fadeLine}`}
            data-show={typing ? "true" : "false"}
            style={{ transitionDelay: "1750ms" }}
          >
            {bodySecondary}
          </p>
        ) : null}

        {chapter.id === "story" ? (
          <ul
            className={`${styles.skills} ${styles.fadeLine}`}
            data-show={typing ? "true" : "false"}
            style={{ transitionDelay: "1950ms" }}
          >
            {skillHighlights[locale].map((skill) => (
              <li key={skill}>{skill}</li>
            ))}
          </ul>
        ) : null}

        {chapter.id === "signal" ? (
          <div
            className={`${styles.actions} ${styles.fadeLine}`}
            data-show={typing ? "true" : "false"}
            style={{ transitionDelay: "1600ms" }}
          >
            <button
              type="button"
              className={styles.primaryAction}
              onClick={() => navigateToSection("projects")}
            >
              {intl.formatMessage({ id: "hero.projectsCta" })}
            </button>
            <button
              type="button"
              className={styles.secondaryAction}
              onClick={() => navigateToSection("contact")}
            >
              {intl.formatMessage({ id: "hero.contactCta" })}
            </button>
          </div>
        ) : null}

        {chapter.id === "projects" ? (
          <div
            className={`${styles.slot} ${styles.fadeLine}`}
            data-show={typing ? "true" : "false"}
            style={{ transitionDelay: "1400ms" }}
          >
            <CinemaProjectsReel projects={partnerProjects} locale={locale} />
          </div>
        ) : null}

        {chapter.id === "impact" ? (
          <div
            className={`${styles.impactLayout} ${styles.fadeLine}`}
            data-show={typing ? "true" : "false"}
            style={{ transitionDelay: "1200ms" }}
          >
            <div className={styles.impactCopy}>
              {body ? <p className={styles.body}>{body}</p> : null}
              {bodySecondary ? (
                <p className={styles.bodySecondary}>{bodySecondary}</p>
              ) : null}
              <div className={styles.pills}>
                {intl
                  .formatMessage({ id: "why.short" })
                  .split("·")
                  .map((pill) => pill.trim())
                  .filter(Boolean)
                  .map((pill) => (
                    <span key={pill} className={styles.pill}>
                      {pill}
                    </span>
                  ))}
              </div>
            </div>
            <div className={styles.impactVisual}>
              <DeliveryGrowthChart />
            </div>
            <div className={styles.impactStack}>
              <p className={styles.impactStackLabel}>
                {intl.formatMessage({ id: "stack.label" })}
              </p>
              <StackCarousel logos={stackLogos} />
            </div>
          </div>
        ) : null}

        {chapter.id === "contact" ? (
          <div
            className={`${styles.actions} ${styles.fadeLine}`}
            data-show={typing ? "true" : "false"}
            style={{ transitionDelay: "1600ms" }}
          >
            <a className={styles.contactCta} href="mailto:foure.v@live.fr">
              foure.v@live.fr
            </a>
          </div>
        ) : null}
      </div>

      {chapter.id === "story" ? (
        <div
          className={`${styles.patchDock} ${styles.fadeLine}`}
          data-show={typing ? "true" : "false"}
          style={{ transitionDelay: "2100ms" }}
        >
          <StoryPatchBoard active={isAccessible} />
        </div>
      ) : null}
    </section>
  );
}
