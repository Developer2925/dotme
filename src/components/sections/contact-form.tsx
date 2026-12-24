"use client";

import { useId, useState } from "react";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { LIMITS } from "@/lib/contact-limits";

type Status = "idle" | "sending" | "sent" | "error";
type Field = "name" | "email" | "message";

const field =
  "w-full rounded-[10px] border bg-card px-4 py-3.5 text-base text-foreground outline-none transition-[border-color,box-shadow] duration-150 placeholder:text-[var(--hero-3)] focus-visible:border-chart-1 focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-chart-1 aria-[invalid=true]:border-destructive aria-[invalid=true]:focus-visible:ring-destructive";

type FloatProps = {
  label: string;
  error?: string;
  multiline?: boolean;
} & React.InputHTMLAttributes<HTMLInputElement> &
  React.TextareaHTMLAttributes<HTMLTextAreaElement>;

function FloatField({ label, error, multiline, className = "", ...rest }: FloatProps) {
  const id = useId();
  const errId = `${id}-err`;
  const props = {
    id,
    "aria-invalid": !!error,
    "aria-describedby": error ? errId : undefined,
    className: `${field} ${className}`,
    ...rest,
  };
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-sm font-medium text-foreground">
        {label}
      </label>
      {multiline ? <textarea {...(props as React.TextareaHTMLAttributes<HTMLTextAreaElement>)} /> : <input {...(props as React.InputHTMLAttributes<HTMLInputElement>)} />}
      {error && <Err id={errId}>{error}</Err>}
    </div>
  );
}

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
      <div role="status" className="rounded-[20px] border bg-background p-6 md:p-8">
        <h3 className="font-display text-3xl font-semibold tracking-[-0.02em]">{t.sentTitle}</h3>
        <p className="mt-3 text-muted-foreground">{t.sentBody}</p>
        <button
          type="button"
          onClick={() => setStatus("idle")}
          className="mt-8 rounded-[10px] border px-5 py-2.5 text-sm font-medium transition-[transform,border-color] duration-150 active:scale-[0.97] hover-fine:border-foreground"
        >
          {t.again}
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="relative rounded-[20px] border bg-background p-6 md:p-8">
      {/* honeypot: invisible to people, tempting to bots. Odd name so browser autofill leaves it alone */}
      <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          Leave this empty
          <input type="text" name="hp_field" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <div className="space-y-5">
        <FloatField
          label={t.name}
          name="name"
          required
          maxLength={LIMITS.name}
          autoComplete="name"
          placeholder={t.namePlaceholder}
          error={bad.includes("name") ? fieldError.name : undefined}
        />
        <FloatField
          label={t.email}
          name="email"
          type="email"
          required
          maxLength={LIMITS.email}
          autoComplete="email"
          inputMode="email"
          placeholder={t.emailPlaceholder}
          error={bad.includes("email") ? fieldError.email : undefined}
        />
        <FloatField
          label={t.message}
          name="message"
          multiline
          required
          rows={6}
          maxLength={LIMITS.message}
          placeholder={t.messageHint}
          className="resize-y"
          error={bad.includes("message") ? fieldError.message : undefined}
        />
      </div>

      <div className="mt-5">
        <button
          type="submit"
          disabled={status === "sending"}
          data-cursor="Send"
          className="w-full rounded-[10px] bg-foreground px-6 py-3.5 text-base font-medium text-background transition-[transform,opacity] duration-150 active:scale-[0.98] disabled:opacity-60"
        >
          {status === "sending" ? t.sending : t.send}
        </button>
        <p role="alert" aria-live="assertive" className="mt-3 text-sm text-destructive empty:hidden">
          {problem}
        </p>
      </div>
      <p className="mt-5 text-[13px] text-[var(--hero-3)]">{t.privacy}</p>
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
