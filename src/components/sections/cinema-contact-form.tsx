"use client";

import { useReducedMotion } from "framer-motion";
import { useState, type FormEvent } from "react";
import { useIntl } from "react-intl";
import { siteConfig } from "@/lib/site-config";
import styles from "./cinema-contact-form.module.scss";

type Status = "idle" | "sending" | "success" | "error";

function openMailto(name: string, email: string, message: string) {
  const subject = `Vic Lab — message de ${name}`;
  const body = `Nom: ${name}\nEmail: ${email}\n\n${message}`;
  window.location.href = `mailto:${siteConfig.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export function CinemaContactForm() {
  const intl = useIntl();
  const shouldReduceMotion = useReducedMotion();
  const [status, setStatus] = useState<Status>("idle");
  const [errorKey, setErrorKey] = useState<string | null>(null);

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (status === "sending") return;

    const form = event.currentTarget;
    const data = new FormData(form);
    const payload = {
      name: String(data.get("name") ?? "").trim(),
      email: String(data.get("email") ?? "").trim(),
      message: String(data.get("message") ?? "").trim(),
      company: String(data.get("company") ?? ""),
    };

    if (payload.name.length < 2) {
      setErrorKey("invalid_name");
      setStatus("error");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email)) {
      setErrorKey("invalid_email");
      setStatus("error");
      return;
    }
    if (payload.message.length < 10) {
      setErrorKey("invalid_message");
      setStatus("error");
      return;
    }

    setStatus("sending");
    setErrorKey(null);

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(5000),
      });

      const result = (await response.json()) as {
        ok?: boolean;
        error?: string;
        mailto?: string;
      };

      if (result.mailto) {
        window.location.href = result.mailto;
        form.reset();
        setStatus("success");
        return;
      }

      if (response.ok && result.ok) {
        form.reset();
        setStatus("success");
        return;
      }

      setErrorKey(result.error ?? "send_failed");
      setStatus("error");
    } catch {
      openMailto(payload.name, payload.email, payload.message);
      form.reset();
      setStatus("success");
    }
  };

  return (
    <form
      className={styles.form}
      onSubmit={onSubmit}
      onWheel={(event) => event.stopPropagation()}
      data-reduced={shouldReduceMotion ? "true" : "false"}
      noValidate
    >
      <div className={styles.grid}>
        <label className={styles.field}>
          <span className={styles.label}>
            {intl.formatMessage({ id: "contact.form.name" })}
          </span>
          <input
            className={styles.input}
            name="name"
            type="text"
            autoComplete="name"
            required
            minLength={2}
            maxLength={80}
            placeholder={intl.formatMessage({ id: "contact.form.namePlaceholder" })}
          />
        </label>

        <label className={styles.field}>
          <span className={styles.label}>
            {intl.formatMessage({ id: "contact.form.email" })}
          </span>
          <input
            className={styles.input}
            name="email"
            type="email"
            autoComplete="email"
            required
            maxLength={120}
            placeholder={intl.formatMessage({ id: "contact.form.emailPlaceholder" })}
          />
        </label>
      </div>

      <label className={styles.field}>
        <span className={styles.label}>
          {intl.formatMessage({ id: "contact.form.message" })}
        </span>
        <textarea
          className={styles.textarea}
          name="message"
          required
          minLength={10}
          maxLength={4000}
          rows={5}
          placeholder={intl.formatMessage({
            id: "contact.form.messagePlaceholder",
          })}
        />
      </label>

      <label className={styles.honey} aria-hidden="true">
        <span>Company</span>
        <input name="company" type="text" tabIndex={-1} autoComplete="off" />
      </label>

      <div className={styles.footer}>
        <a className={styles.mailLink} href={`mailto:${siteConfig.email}`}>
          {siteConfig.email}
        </a>

        <button
          type="submit"
          className={styles.submit}
          disabled={status === "sending"}
        >
          <span className={styles.submitGlow} aria-hidden />
          {status === "sending"
            ? intl.formatMessage({ id: "contact.form.sending" })
            : intl.formatMessage({ id: "contact.form.send" })}
        </button>
      </div>

      <p
        className={styles.status}
        data-tone={status === "success" ? "ok" : status === "error" ? "err" : "idle"}
        role="status"
        aria-live="polite"
      >
        {status === "success"
          ? intl.formatMessage({ id: "contact.form.success" })
          : status === "error"
            ? intl.formatMessage({
                id: `contact.form.error.${errorKey ?? "send_failed"}`,
                defaultMessage: intl.formatMessage({
                  id: "contact.form.error.send_failed",
                }),
              })
            : intl.formatMessage({ id: "contact.form.hint" })}
      </p>

      <p className={styles.copyright}>
        {intl.formatMessage(
          { id: "footer.copyright" },
          { year: new Date().getFullYear() },
        )}
      </p>
    </form>
  );
}
