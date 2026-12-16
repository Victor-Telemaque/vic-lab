"use client";

import { useCallback, useEffect, useState } from "react";
import { useIntl } from "react-intl";
import { useAppLocale } from "@/components/i18n/intl-provider";
import Image from "next/image";
import { TypewriterText } from "@/components/chapters/typewriter-text";
import { ImpactGrowthPeak } from "@/components/effects/impact-growth-peak";
import { CinemaContactForm } from "@/components/sections/cinema-contact-form";
import { CinemaProjectsReel } from "@/components/sections/cinema-projects-reel";
import { StoryPatchBoard } from "@/components/sections/story-patch-board";
import {
  partnerProjects,
  skillHighlights,
  stackLogos,
} from "@/data/portfolio-content";
import type { ChapterDefinition } from "@/data/chapters";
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
  const isHero = chapter.id === "signal";
  const isStory = chapter.id === "story";
  const isImpact = chapter.id === "impact";
  const isDelivery = chapter.id === "delivery";
  const isWide = chapter.id === "projects";
  /** Frosted TV panel — not on hero / editorial / open layouts. */
  const hasChromePanel =
    !isWide && !isHero && !isStory && !isImpact && !isDelivery;
  const typing = Boolean(isAccessible);
  const chromeOn = hasChromePanel && isAccessible;
  const [heroTitleDone, setHeroTitleDone] = useState(false);

  useEffect(() => {
    if (!typing || !isHero) {
      setHeroTitleDone(false);
    }
  }, [typing, isHero]);

  const handleHeroTitleComplete = useCallback(() => {
    setHeroTitleDone(true);
  }, []);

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

  const storyTitleDelay = 900;
  const storyTitleCharMs = 68;
  const storyCopyDelay = storyTitleDelay + title.length * storyTitleCharMs + 280;
  const impactTitleDelay = 720;
  const impactTitleCharMs = 62;
  const impactCopyDelay =
    impactTitleDelay + title.length * impactTitleCharMs + 280;
  const deliveryTitleDelay = 720;
  const deliveryTitleCharMs = 62;
  const deliveryCopyDelay =
    deliveryTitleDelay + title.length * deliveryTitleCharMs + 280;
  const impactPills = intl
    .formatMessage({ id: "why.short" })
    .split("·")
    .map((pill) => pill.trim())
    .filter(Boolean);
  const deliverySteps = intl
    .formatMessage({ id: "delivery.steps" })
    .split("·")
    .map((step) => step.trim())
    .filter(Boolean);

  return (
    <section
      ref={stageRef}
      id={chapter.id}
      className={`${styles.stage} ${isActive ? styles.stageActive : ""} ${isWide ? styles.stageWide : ""} ${isHero ? styles.stageHero : ""} ${isStory ? styles.stageStory : ""} ${isImpact ? styles.stageImpact : ""} ${isDelivery ? styles.stageDelivery : ""}`}
      aria-hidden={!isAccessible}
      data-chapter={chapter.id}
      data-reveal={revealKey}
      style={{
        ...style,
        opacity: isActive ? progressOpacity : 0,
      }}
    >
      <div
        className={`${styles.inner} ${isWide || isHero || isStory || isImpact || isDelivery ? styles.innerWide : ""} ${isWide || isHero || isStory || isImpact || isDelivery ? styles.innerOpen : ""} ${hasChromePanel ? styles.innerChrome : ""} ${isHero ? styles.innerHero : ""} ${isStory ? styles.innerStory : ""} ${isImpact || isDelivery ? styles.innerImpact : ""}`}
        data-chrome={chromeOn ? "true" : "false"}
      >
        {isHero ? (
          <>
            <TypewriterText
              as="p"
              className={styles.heroName}
              text={intl.formatMessage({ id: "hero.name" })}
              active={typing}
              charMs={72}
              delayMs={120}
            />
            <TypewriterText
              as="p"
              className={styles.heroKicker}
              text={label}
              active={typing}
              charMs={58}
              delayMs={980}
              showCaret={false}
            />
            <TypewriterText
              as="h1"
              className={styles.giantTitle}
              text={title}
              active={typing}
              charMs={64}
              delayMs={2200}
              onComplete={handleHeroTitleComplete}
            />
            {hook ? (
              <p
                className={`${styles.heroLead} ${styles.fadeLine}`}
                data-show={heroTitleDone ? "true" : "false"}
              >
                {hook}
              </p>
            ) : null}
          </>
        ) : isStory ? (
          <>
            <TypewriterText
              as="p"
              className={styles.editorialLabel}
              text={label}
              active={typing}
              charMs={62}
              delayMs={140}
              showCaret={false}
            />
            <TypewriterText
              as="h2"
              className={styles.editorialTitle}
              text={title}
              active={typing}
              charMs={storyTitleCharMs}
              delayMs={storyTitleDelay}
            />
            {hook ? (
              <p
                className={`${styles.editorialHook} ${styles.fadeLine}`}
                data-show={typing ? "true" : "false"}
                style={{ transitionDelay: `${storyCopyDelay}ms` }}
              >
                {hook}
              </p>
            ) : null}
            {body ? (
              <p
                className={`${styles.editorialBody} ${styles.fadeLine}`}
                data-show={typing ? "true" : "false"}
                style={{ transitionDelay: `${storyCopyDelay + 220}ms` }}
              >
                {body}
              </p>
            ) : null}
            {bodySecondary ? (
              <p
                className={`${styles.editorialBodySecondary} ${styles.fadeLine}`}
                data-show={typing ? "true" : "false"}
                style={{ transitionDelay: `${storyCopyDelay + 420}ms` }}
              >
                {bodySecondary}
              </p>
            ) : null}
            <ul
              className={`${styles.editorialSkills} ${styles.fadeLine}`}
              data-show={typing ? "true" : "false"}
              style={{ transitionDelay: `${storyCopyDelay + 620}ms` }}
            >
              {skillHighlights[locale].map((skill) => (
                <li key={skill}>{skill}</li>
              ))}
            </ul>
          </>
        ) : isImpact ? (
          <div className={styles.impactShell}>
            <div className={styles.impactCopyCol}>
              <TypewriterText
                as="p"
                className={styles.impactLabel}
                text={label}
                active={typing}
                charMs={58}
                delayMs={120}
                showCaret={false}
              />
              <TypewriterText
                as="h2"
                className={styles.impactTitle}
                text={title}
                active={typing}
                charMs={impactTitleCharMs}
                delayMs={impactTitleDelay}
              />
              {hook ? (
                <p
                  className={`${styles.impactHook} ${styles.fadeLine}`}
                  data-show={typing ? "true" : "false"}
                  style={{ transitionDelay: `${impactCopyDelay}ms` }}
                >
                  {hook}
                </p>
              ) : null}
              <div
                className={`${styles.impactCopyFlow} ${styles.fadeLine}`}
                data-show={typing ? "true" : "false"}
                style={{ transitionDelay: `${impactCopyDelay + 240}ms` }}
              >
                {body ? <p className={styles.impactBody}>{body}</p> : null}
                {bodySecondary ? (
                  <p className={styles.impactBodySecondary}>{bodySecondary}</p>
                ) : null}
              </div>
              <ul
                className={`${styles.impactKeywords} ${styles.fadeLine}`}
                data-show={typing ? "true" : "false"}
                style={{ transitionDelay: `${impactCopyDelay + 460}ms` }}
              >
                {impactPills.map((pill) => (
                  <li key={pill}>{pill}</li>
                ))}
              </ul>
              <div
                className={`${styles.impactStackStrip} ${styles.fadeLine}`}
                data-show={typing ? "true" : "false"}
                style={{ transitionDelay: `${impactCopyDelay + 640}ms` }}
              >
                <p className={styles.impactStackLabel}>
                  {intl.formatMessage({ id: "stack.label" })}
                </p>
                <ul className={styles.impactLogoRow}>
                  {stackLogos.slice(0, 6).map((logo) => (
                    <li key={logo.id} title={logo.name}>
                      <Image
                        src={logo.src}
                        alt={logo.name}
                        width={120}
                        height={48}
                        unoptimized
                        className={styles.impactLogo}
                      />
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            <div className={styles.impactChartCol}>
              <ImpactGrowthPeak active={typing} />
            </div>
          </div>
        ) : isDelivery ? (
          <div className={styles.deliveryShell}>
            <div className={styles.deliveryCopyCol}>
              <TypewriterText
                as="p"
                className={styles.impactLabel}
                text={label}
                active={typing}
                charMs={58}
                delayMs={120}
                showCaret={false}
              />
              <TypewriterText
                as="h2"
                className={styles.impactTitle}
                text={title}
                active={typing}
                charMs={deliveryTitleCharMs}
                delayMs={deliveryTitleDelay}
              />
              {hook ? (
                <p
                  className={`${styles.impactHook} ${styles.fadeLine}`}
                  data-show={typing ? "true" : "false"}
                  style={{ transitionDelay: `${deliveryCopyDelay}ms` }}
                >
                  {hook}
                </p>
              ) : null}
              <div
                className={`${styles.impactCopyFlow} ${styles.fadeLine}`}
                data-show={typing ? "true" : "false"}
                style={{ transitionDelay: `${deliveryCopyDelay + 240}ms` }}
              >
                {body ? <p className={styles.impactBody}>{body}</p> : null}
                {bodySecondary ? (
                  <p className={styles.impactBodySecondary}>{bodySecondary}</p>
                ) : null}
              </div>
            </div>
            <ol
              className={styles.deliveryRail}
              aria-label={intl.formatMessage({ id: "delivery.railLabel" })}
            >
              {deliverySteps.map((step, index) => (
                <li
                  key={step}
                  className={styles.deliveryStep}
                  style={{
                    transitionDelay: `${deliveryCopyDelay + 220 + index * 95}ms`,
                  }}
                  data-show={typing ? "true" : "false"}
                >
                  <span className={styles.deliveryStepIndex}>
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span className={styles.deliveryStepLabel}>{step}</span>
                </li>
              ))}
            </ol>
          </div>
        ) : (
          <>
            <TypewriterText
              as="p"
              className={styles.label}
              text={label}
              active={typing}
              charMs={42}
              delayMs={220}
            />

            <TypewriterText
              as="h2"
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
          </>
        )}

        {body &&
        chapter.id !== "impact" &&
        chapter.id !== "delivery" &&
        !isHero &&
        !isStory ? (
          <p
            className={`${styles.body} ${styles.fadeLine}`}
            data-show={typing ? "true" : "false"}
            style={{ transitionDelay: "1450ms" }}
          >
            {body}
          </p>
        ) : null}

        {bodySecondary &&
        chapter.id !== "impact" &&
        chapter.id !== "delivery" &&
        !isHero &&
        !isStory ? (
          <p
            className={`${styles.bodySecondary} ${styles.fadeLine}`}
            data-show={typing ? "true" : "false"}
            style={{ transitionDelay: "1750ms" }}
          >
            {bodySecondary}
          </p>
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

        {chapter.id === "contact" ? (
          <div
            className={`${styles.contactFormSlot} ${styles.fadeLine}`}
            data-show={typing ? "true" : "false"}
            style={{ transitionDelay: "1400ms" }}
          >
            <CinemaContactForm />
          </div>
        ) : null}
      </div>

      {isStory ? (
        <div
          className={`${styles.patchDock} ${styles.fadeLine}`}
          data-show={typing ? "true" : "false"}
          style={{ transitionDelay: `${storyCopyDelay + 780}ms` }}
        >
          <StoryPatchBoard active={isAccessible} />
        </div>
      ) : null}
    </section>
  );
}
