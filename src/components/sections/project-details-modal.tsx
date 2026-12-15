"use client";

import Image from "next/image";
import { useReducedMotion } from "framer-motion";
import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { useIntl } from "react-intl";
import type { PartnerProject } from "@/data/portfolio-content";
import { ensureGsapPlugins, gsap } from "@/hooks/use-lenis-scrolltrigger";
import type { Locale } from "@/i18n/messages";
import styles from "./project-details-modal.module.scss";

type Props = {
  project: PartnerProject | null;
  locale: Locale;
  onClose: () => void;
};

export function ProjectDetailsModal({ project, locale, onClose }: Props) {
  const intl = useIntl();
  const shouldReduceMotion = useReducedMotion();
  const titleId = useId();
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const backdropRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const universeRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(false);
  const [visibleProject, setVisibleProject] = useState<PartnerProject | null>(
    null,
  );
  const [iframeBlocked, setIframeBlocked] = useState(false);
  /** Defer heavy iframe until shell entrance has painted */
  const [universeLive, setUniverseLive] = useState(false);
  const closingRef = useRef(false);
  const timelineRef = useRef<gsap.core.Timeline | null>(null);

  const active = visibleProject;
  const preview = active?.preview;
  const wantsUniverse =
    preview?.kind === "iframe" && !iframeBlocked && Boolean(preview.src);
  const hasUniverse = wantsUniverse && universeLive;
  const hasVideo = preview?.kind === "video";
  const reduce = Boolean(shouldReduceMotion);

  useEffect(() => {
    if (project) {
      closingRef.current = false;
      setIframeBlocked(false);
      setUniverseLive(false);
      setVisibleProject(project);
      setMounted(true);
    }
  }, [project]);

  const playExit = useCallback(() => {
    if (closingRef.current) return;
    closingRef.current = true;

    const finish = () => {
      timelineRef.current?.kill();
      timelineRef.current = null;
      setUniverseLive(false);
      setMounted(false);
      setVisibleProject(null);
      closingRef.current = false;
      onClose();
    };

    if (reduce || !dialogRef.current) {
      finish();
      return;
    }

    ensureGsapPlugins();
    timelineRef.current?.kill();
    const tl = gsap.timeline({ onComplete: finish });
    timelineRef.current = tl;

    tl.to(
      panelRef.current,
      { x: -20, opacity: 0, duration: 0.2, ease: "power2.in", force3D: true },
      0,
    );
    tl.to(
      universeRef.current,
      { opacity: 0, duration: 0.2, ease: "power1.in" },
      0,
    );
    tl.to(
      dialogRef.current,
      {
        scale: 0.96,
        opacity: 0,
        duration: 0.28,
        ease: "power2.in",
        force3D: true,
      },
      0.04,
    );
    tl.to(
      backdropRef.current,
      { opacity: 0, duration: 0.22, ease: "power1.in" },
      0.06,
    );
  }, [onClose, reduce]);

  useEffect(() => {
    if (!mounted || !active) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.dataset.modalOpen = "true";
    closeButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") playExit();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      delete document.documentElement.dataset.modalOpen;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [mounted, active, playExit]);

  useLayoutEffect(() => {
    if (!mounted || !active || !dialogRef.current) return;

    ensureGsapPlugins();
    timelineRef.current?.kill();

    const dialog = dialogRef.current;
    const backdrop = backdropRef.current;
    const panel = panelRef.current;

    if (reduce) {
      gsap.set([backdrop, dialog, panel], { clearProps: "all", opacity: 1 });
      if (wantsUniverse) setUniverseLive(true);
      return;
    }

    const tl = gsap.timeline();
    timelineRef.current = tl;

    // Transform + opacity only — avoids clip-path / filter jank
    gsap.set(backdrop, { opacity: 0 });
    gsap.set(dialog, {
      opacity: 0,
      scale: 0.94,
      y: 18,
      transformOrigin: "50% 50%",
      force3D: true,
    });
    if (panel) {
      gsap.set(panel, { opacity: 0, x: -28, force3D: true });
    }

    tl.to(backdrop, { opacity: 1, duration: 0.28, ease: "power2.out" }, 0);
    tl.to(
      dialog,
      {
        opacity: 1,
        scale: 1,
        y: 0,
        duration: 0.48,
        ease: "power3.out",
        force3D: true,
      },
      0.02,
    );
    if (panel) {
      tl.to(
        panel,
        {
          opacity: 1,
          x: 0,
          duration: 0.4,
          ease: "power3.out",
          force3D: true,
        },
        0.12,
      );
    }
    // Mount iframe after the shell is on-screen
    if (wantsUniverse) {
      tl.call(() => setUniverseLive(true), undefined, 0.32);
    }

    return () => {
      tl.kill();
    };
  }, [mounted, active?.id, reduce, wantsUniverse]);

  useLayoutEffect(() => {
    if (!hasUniverse || !universeRef.current || reduce) return;

    ensureGsapPlugins();
    const node = universeRef.current;
    gsap.fromTo(
      node,
      { opacity: 0 },
      { opacity: 1, duration: 0.45, ease: "power2.out" },
    );
  }, [hasUniverse, reduce, active?.id]);

  useEffect(() => {
    if (project === null && mounted && !closingRef.current) {
      playExit();
    }
  }, [project, mounted, playExit]);

  if (typeof document === "undefined" || !mounted || !active) {
    return null;
  }

  const details = active.details?.[locale];

  return createPortal(
    <div ref={rootRef} className={styles.root}>
      <button
        ref={backdropRef}
        type="button"
        className={styles.backdrop}
        aria-label={intl.formatMessage({ id: "projects.modal.close" })}
        onClick={playExit}
      />

      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={styles.dialog}
        data-universe={wantsUniverse ? "true" : "false"}
      >
        {hasUniverse && preview?.kind === "iframe" ? (
          <div ref={universeRef} className={styles.universe}>
            <iframe
              className={styles.universeFrame}
              src={preview.src}
              title={preview.title[locale]}
              loading="lazy"
              referrerPolicy="no-referrer"
              sandbox="allow-scripts allow-same-origin allow-popups allow-forms"
              onError={() => setIframeBlocked(true)}
            />
            <div className={styles.universeVeil} aria-hidden />
            <p className={styles.universeHint}>
              {intl.formatMessage({ id: "projects.modal.scrollHint" })}
            </p>
          </div>
        ) : null}

        <button
          ref={closeButtonRef}
          type="button"
          className={styles.closeButton}
          onClick={playExit}
          aria-label={intl.formatMessage({ id: "projects.modal.close" })}
        >
          <span aria-hidden>×</span>
        </button>

        <div ref={panelRef} className={styles.panel}>
          <header className={styles.header}>
            <div
              className={`${styles.logoPlate} ${
                active.logoVariant === "wide" ? styles.logoPlateWide : ""
              }`}
            >
              <Image
                src={active.logoSrc}
                alt=""
                width={220}
                height={72}
                unoptimized
                style={{ width: "auto", height: "auto" }}
                className={styles.logo}
              />
            </div>
            <div className={styles.headerCopy}>
              <p className={styles.role}>{active.role[locale]}</p>
              <h2 id={titleId} className={styles.title}>
                {active.name}
              </h2>
              {active.url ? (
                <a
                  className={styles.visitLink}
                  href={active.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {intl.formatMessage({ id: "projects.modal.visit" })}
                  <span aria-hidden> ↗</span>
                </a>
              ) : null}
            </div>
          </header>

          {hasVideo && preview?.kind === "video" ? (
            <div className={styles.preview}>
              <p className={styles.previewLabel}>{preview.title[locale]}</p>
              <div className={styles.previewFrame}>
                <video
                  className={styles.previewMedia}
                  src={preview.src}
                  poster={preview.poster}
                  controls
                  playsInline
                  preload="metadata"
                />
              </div>
            </div>
          ) : null}

          {preview?.kind === "iframe" && iframeBlocked ? (
            <a
              className={styles.previewFallback}
              href={preview.src}
              target="_blank"
              rel="noopener noreferrer"
            >
              {intl.formatMessage({ id: "projects.modal.previewFallback" })}
              <span aria-hidden> ↗</span>
            </a>
          ) : null}

          <p className={styles.summary}>{active.summary[locale]}</p>

          {details ? (
            <div className={styles.body}>
              {details.split("\n\n").map((paragraph, index) => (
                <p key={`${active.id}-detail-${index}`}>{paragraph}</p>
              ))}
            </div>
          ) : null}

          <ul className={styles.tags}>
            {active.tags.map((tag) => (
              <li key={tag}>{tag}</li>
            ))}
          </ul>
        </div>
      </div>
    </div>,
    document.body,
  );
}
