"use client";

import { useState } from "react";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { LIMITS } from "@/lib/contact-limits";

type Status = "idle" | "sending" | "sent" | "error";
type Field = "name" | "email" | "message";

const field =
  "mt-2 w-full rounded-xl border bg-background px-4 py-3 text-base outline-none transition-colors duration-150 placeholder:text-muted-foreground/60 focus-visible:border-coral aria-[invalid=true]:border-destructive";

export function ContactForm({ t, locale }: { t: Dictionary["contact"]; locale: Locale }) {
  const [status, setStatus] = useState<Status>("idle");
  const [bad, setBad] = useState<Field[]>([]);
  const [problem, setProblem] = useState<string | null>(null);

  const fieldError: Record<Field, string> = { name: t.errName, email: t.errEmail, message: t.errMessage };

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (status === "sending") return;
    const form = e.currentTarget;
    const data = new FormData(form);
    setStatus("sending");
    setBad([]);
    setProblem(null);
    const axios = (await import("axios")).default; // only needed once the visitor submits
    try {
      await axios.post(
        "/api/contact",
        {
          name: String(data.get("name") ?? ""),
          email: String(data.get("email") ?? ""),
          message: String(data.get("message") ?? ""),
          locale,
          hp: String(data.get("hp_field") ?? ""),
        },
        { timeout: 10_000, headers: { "Content-Type": "application/json" } },
      );
      form.reset();
      setStatus("sent");
      window.dispatchEvent(new Event("pet:happy")); // the pet cheers
    } catch (err) {
      setStatus("error");
      const res = axios.isAxiosError(err) ? err.response : undefined;
      const code = res?.status;
      if (code === 400) {
        const fields = (res?.data as { fields?: string[] } | undefined)?.fields ?? [];
        setBad(fields.filter((f): f is Field => f === "name" || f === "email" || f === "message"));
        if (fields.length === 0) setProblem(t.errServer);
      } else if (code === 429) setProblem(t.errRate);
      else if (code === 403) setProblem(t.errOrigin);
      else setProblem(t.errServer);
    }
  }

  if (status === "sent") {
    return (
      <div role="status" className="rounded-3xl border bg-card p-8 md:p-10">
        <h3 className="font-serif text-3xl tracking-tight">{t.sentTitle}</h3>
        <p className="mt-3 text-muted-foreground">{t.sentBody}</p>
        <button
          type="button"
          onClick={() => setStatus("idle")}
          className="mt-8 rounded-full border px-5 py-2.5 text-sm transition-[transform,border-color] duration-150 active:scale-[0.97] hover-fine:border-foreground"
        >
          {t.again}
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="rounded-3xl border bg-card p-6 md:p-8">
      {/* honeypot: invisible to people, tempting to bots. Odd name so browser autofill leaves it alone */}
      <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          Leave this empty
          <input type="text" name="hp_field" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <label className="block">
        <span className="font-mono text-xs uppercase tracking-widest text-muted-foreground">{t.name}</span>
        <input
          name="name"
          required
          maxLength={LIMITS.name}
          autoComplete="name"
          aria-invalid={bad.includes("name")}
          aria-describedby={bad.includes("name") ? "err-name" : undefined}
          className={field}
        />
        {bad.includes("name") && <Err id="err-name">{fieldError.name}</Err>}
      </label>

      <label className="mt-5 block">
        <span className="font-mono text-xs uppercase tracking-widest text-muted-foreground">{t.email}</span>
        <input
          name="email"
          type="email"
          required
          maxLength={LIMITS.email}
          autoComplete="email"
          inputMode="email"
          aria-invalid={bad.includes("email")}
          aria-describedby={bad.includes("email") ? "err-email" : undefined}
          className={field}
        />
        {bad.includes("email") && <Err id="err-email">{fieldError.email}</Err>}
      </label>

      <label className="mt-5 block">
        <span className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
          {t.message} <span className="normal-case tracking-normal opacity-70">· {t.messageHint}</span>
        </span>
        <textarea
          name="message"
          required
          rows={6}
          maxLength={LIMITS.message}
          aria-invalid={bad.includes("message")}
          aria-describedby={bad.includes("message") ? "err-message" : undefined}
          className={`${field} resize-y`}
        />
        {bad.includes("message") && <Err id="err-message">{fieldError.message}</Err>}
      </label>

      <div className="mt-6 flex flex-wrap items-center gap-4">
        <button
          type="submit"
          disabled={status === "sending"}
          data-cursor="Send"
          className="rounded-full bg-foreground px-6 py-3 text-sm text-background transition-[transform,opacity] duration-150 active:scale-[0.97] disabled:opacity-60"
        >
          {status === "sending" ? t.sending : t.send}
        </button>
        <p role="alert" aria-live="assertive" className="text-sm text-destructive">
          {problem}
        </p>
      </div>
      <p className="mt-5 font-mono text-[11px] text-muted-foreground">{t.privacy}</p>
    </form>
  );
}

function Err({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <span id={id} className="mt-1.5 block text-sm text-destructive">
      {children}
    </span>
  );
}
