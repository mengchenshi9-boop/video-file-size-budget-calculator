"use client";

import { useId, useState, type FormEvent } from "react";
import type { UiStrings } from "../../lib/ui-strings";

export function ContactForm({ t }: { t: UiStrings }) {
  const id = useId();
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "failed">("idle");
  const [problem, setProblem] = useState<"email" | "message" | "">("");

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const email = String(data.get("email") || "").trim();
    const message = String(data.get("message") || "").trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setProblem("email");
      setStatus("failed");
      return;
    }
    if (message.length < 10) {
      setProblem("message");
      setStatus("failed");
      return;
    }
    setProblem("");
    setStatus("sending");
    try {
      const res = await fetch("/api/_site/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: data.get("name"), email, message, page: window.location.pathname }),
      });
      const body = await res.json().catch(() => ({ ok: false }));
      if (res.ok && body?.ok === true && body.stored === true) {
        setStatus("sent");
        form.reset();
      } else {
        setStatus("failed");
      }
    } catch {
      setStatus("failed");
    }
  }

  const failed = status === "failed";
  return (
    <form className="contact-form" data-shipsite-contact noValidate onSubmit={submit}>
      <div className="bb-field">
        <label htmlFor={`${id}-name`}>{t.contactName}</label>
        <input id={`${id}-name`} name="name" type="text" autoComplete="name" />
      </div>
      <div className="bb-field">
        <label htmlFor={`${id}-email`}>{t.contactEmail}</label>
        <input id={`${id}-email`} name="email" type="email" autoComplete="email" required aria-invalid={problem === "email"} aria-describedby={problem === "email" ? `${id}-status` : undefined} />
      </div>
      <div className="bb-field">
        <label htmlFor={`${id}-message`}>{t.contactMessage}</label>
        <textarea id={`${id}-message`} name="message" rows={7} required minLength={10} aria-invalid={problem === "message"} aria-describedby={`${id}-status`} />
      </div>
      <div className="contact-actions">
        <button type="submit" className="ss-primary site-button" aria-busy={status === "sending"} disabled={status === "sending"}>
          {status === "sending" ? t.contactSending : t.contactSend}
        </button>
        <p className="contact-note">{t.contactRetention}</p>
      </div>
      <p className={`contact-status${status === "sent" ? " is-ok" : failed ? " is-error" : ""}`} data-shipsite-status role="status" aria-live="polite">
        {status === "sent" ? t.contactSent : status === "sending" ? t.contactSending : failed ? (problem === "email" ? t.contactEmailInvalid : problem === "message" ? t.contactMessageShort : t.contactFailed) : ""}
      </p>
    </form>
  );
}
