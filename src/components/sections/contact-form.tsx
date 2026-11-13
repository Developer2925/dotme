"use client";

import { useId, useState } from "react";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { LIMITS } from "@/lib/contact-limits";

type Status = "idle" | "sending" | "sent" | "error";
type Field = "name" | "email" | "message";

const field =
  "peer w-full rounded-xl border bg-background px-4 py-3 text-base outline-none transition-[border-color,box-shadow] duration-150 placeholder:text-transparent placeholder:transition-[color] placeholder:duration-200 focus:placeholder:text-muted-foreground/60 focus:placeholder:delay-75 motion-reduce:placeholder:transition-none focus-visible:border-coral focus-visible:ring-2 focus-visible:ring-coral aria-[invalid=true]:border-destructive aria-[invalid=true]:focus-visible:ring-destructive";

// Label rests inside the empty field like a placeholder; on focus or once filled it moves onto the top border.
// Only transform animates. The two-tone background notches the border: card above the line, field below.
// class names are written out in full so Tailwind's scanner sees them
const floating = [
  "pointer-events-none absolute left-3 top-3 origin-left rounded px-1 leading-6 text-muted-foreground",
  // Tailwind v4 translate/scale utilities set the standalone `translate` and `scale` properties, not `transform`
  "transition-[translate,scale,color] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none",
  "peer-focus:-translate-y-6 peer-focus:scale-[0.8] peer-focus:text-coral",
  "peer-focus:bg-[linear-gradient(to_bottom,var(--color-card)_50%,var(--color-background)_50%)]",
  "peer-[:not(:placeholder-shown)]:-translate-y-6 peer-[:not(:placeholder-shown)]:scale-[0.8]",
  "peer-[:not(:placeholder-shown)]:bg-[linear-gradient(to_bottom,var(--color-card)_50%,var(--color-background)_50%)]",
  "peer-aria-[invalid=true]:text-destructive",
].join(" ");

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
    placeholder: rest.placeholder || " ", // :placeholder-shown needs a placeholder to exist
  };
  return (
    <div className="relative">
      {multiline ? <textarea {...(props as React.TextareaHTMLAttributes<HTMLTextAreaElement>)} /> : <input {...(props as React.InputHTMLAttributes<HTMLInputElement>)} />}
      <label htmlFor={id} className={floating}>
        {label}
      </label>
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

      <div className="space-y-6 pt-2">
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
