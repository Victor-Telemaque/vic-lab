"use client";

import { useState, type CSSProperties } from "react";
import styles from "./delivery-pipeline-rail.module.scss";

type Props = {
  steps: string[];
  hints: string[];
  railLabel: string;
  active: boolean;
  enterDelayMs?: number;
};

export function DeliveryPipelineRail({
  steps,
  hints,
  railLabel,
  active,
  enterDelayMs = 0,
}: Props) {
  const [hotIndex, setHotIndex] = useState<number | null>(null);
  const fill =
    hotIndex === null ? 0 : ((hotIndex + 1) / Math.max(steps.length, 1)) * 100;

  return (
    <ol
      className={styles.rail}
      aria-label={railLabel}
      data-hot={hotIndex !== null ? "true" : "false"}
      style={{ "--rail-fill": `${fill}%` } as CSSProperties}
      onMouseLeave={() => setHotIndex(null)}
    >
      <span className={styles.spine} aria-hidden />
      <span className={styles.spineFill} aria-hidden />

      {steps.map((step, index) => {
        const hint = hints[index] ?? "";
        const isHot = hotIndex === index;
        const isDim = hotIndex !== null && !isHot;

        return (
          <li
            key={`${step}-${index}`}
            className={styles.step}
            data-show={active ? "true" : "false"}
            data-hot={isHot ? "true" : "false"}
            data-dim={isDim ? "true" : "false"}
            style={{
              transitionDelay: `${enterDelayMs + index * 95}ms`,
            }}
            onMouseEnter={() => setHotIndex(index)}
            onFocus={() => setHotIndex(index)}
            onBlur={() => setHotIndex(null)}
          >
            <button
              type="button"
              className={styles.hit}
              aria-expanded={isHot}
              aria-describedby={hint ? `delivery-hint-${index}` : undefined}
            >
              <span className={styles.index}>
                {String(index + 1).padStart(2, "0")}
              </span>
              <span className={styles.body}>
                <span className={styles.label}>{step}</span>
                {hint ? (
                  <span
                    className={styles.hint}
                    data-open={isHot ? "true" : "false"}
                  >
                    <span id={`delivery-hint-${index}`} className={styles.hintText}>
                      {hint}
                    </span>
                  </span>
                ) : null}
              </span>
              <span className={styles.node} aria-hidden />
            </button>
          </li>
        );
      })}
    </ol>
  );
}
