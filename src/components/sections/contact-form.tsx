"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { LIMITS } from "@/lib/contact-limits";

type Status = "idle" | "sending" | "folding" | "sent" | "error";

/** Fields press flat before the card prints its receipt (Figma 56:22, direction A). */
const FOLD_MS = 320;
type Field = "name" | "email" | "message";
type Sent = Record<Field, string>;

const field =
  "w-full rounded-[10px] border bg-card px-4 py-3.5 text-base text-foreground outline-none transition-[border-color,box-shadow] duration-150 placeholder:text-[var(--hero-3)] focus-visible:border-chart-1 focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-chart-1 aria-[invalid=true]:border-destructive aria-[invalid=true]:focus-visible:ring-destructive";

type FloatProps = {
  label: string;
  error?: string;
  /** fold order for the sent animation, counted from the bottom */
  fold: number;
  multiline?: boolean;
} & React.InputHTMLAttributes<HTMLInputElement> &
  React.TextareaHTMLAttributes<HTMLTextAreaElement>;

function FloatField({
  label,
  error,
  multiline,
  fold,
  className = "",
  ...rest
}: FloatProps) {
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
    <div
      data-fold
      style={{ "--i": fold } as React.CSSProperties}
      className="flex flex-col gap-2"
    >
      <label htmlFor={id} className="text-sm font-medium text-foreground">
        {label}
      </label>
      {multiline ? (
        <textarea
          {...(props as React.TextareaHTMLAttributes<HTMLTextAreaElement>)}
        />
      ) : (
        <input {...(props as React.InputHTMLAttributes<HTMLInputElement>)} />
      )}
      {error && <Err id={errId}>{error}</Err>}
    </div>
  );
}

export function ContactForm({
  t,
  locale,
}: {
  t: Dictionary["contact"];
  locale: Locale;
}) {
  const [status, setStatus] = useState<Status>("idle");
  const [bad, setBad] = useState<Field[]>([]);
  const [problem, setProblem] = useState<string | null>(null);
  const [hasMessage, setHasMessage] = useState(false); // Send stays off until something is written

  const height = useRef(0); // the form's height, so the receipt card holds the same size
  const sent = useRef<Sent>({ name: "", email: "", message: "" }); // echoed back on the receipt
  const fieldError: Record<Field, string> = {
    name: t.errName,
    email: t.errEmail,
    message: t.errMessage,
  };

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (status === "sending" || status === "folding") return;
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
      height.current = form.offsetHeight;
      sent.current = {
        name: String(data.get("name") ?? ""),
        email: String(data.get("email") ?? ""),
        message: String(data.get("message") ?? ""),
      };
      const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
      setStatus("folding");
      setTimeout(() => setStatus("sent"), reduce ? 0 : FOLD_MS);
      window.dispatchEvent(new Event("pet:happy")); // the pet cheers
    } catch (err) {
      setStatus("error");
      const res = axios.isAxiosError(err) ? err.response : undefined;
      const code = res?.status;
      if (code === 400) {
        const fields =
          (res?.data as { fields?: string[] } | undefined)?.fields ?? [];
        setBad(
          fields.filter(
            (f): f is Field => f === "name" || f === "email" || f === "message",
          ),
        );
        if (fields.length === 0) setProblem(t.errServer);
      } else if (code === 429) setProblem(t.errRate);
      else if (code === 403) setProblem(t.errOrigin);
      else setProblem(t.errServer);
    }
  }

  if (status === "sent")
    return (
      <Receipt
        t={t}
        locale={locale}
        sent={sent.current}
        minHeight={height.current}
        onAgain={() => {
          setHasMessage(false);
          setStatus("idle");
        }}
      />
    );

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      data-folding={status === "folding" || undefined}
      className="contact-form relative rounded-[20px] border bg-background p-6 md:p-8"
    >
      {/* honeypot: invisible to people, tempting to bots. Odd name so browser autofill leaves it alone */}
      <div
        aria-hidden
        className="absolute -left-[9999px] h-0 w-0 overflow-hidden"
      >
        <label>
          Leave this empty
          <input type="text" name="hp_field" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <div className="space-y-5">
        <FloatField
          fold={4}
          label={t.name}
          name="name"
          required
          maxLength={LIMITS.name}
          autoComplete="name"
          placeholder={t.namePlaceholder}
          error={bad.includes("name") ? fieldError.name : undefined}
        />
        <FloatField
          fold={3}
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
          fold={2}
          label={t.message}
          name="message"
          multiline
          required
          rows={6}
          maxLength={LIMITS.message}
          placeholder={t.messageHint}
          className="resize-y"
          onChange={(e) => setHasMessage(e.currentTarget.value.trim() !== "")}
          error={bad.includes("message") ? fieldError.message : undefined}
        />
      </div>

      <div
        data-fold
        style={{ "--i": 1 } as React.CSSProperties}
        className="mt-5"
      >
        <button
          type="submit"
          disabled={!hasMessage || status === "sending" || status === "folding"}
          data-cursor="Send"
          className="w-full rounded-[10px] bg-foreground px-6 py-3.5 text-base font-medium text-background transition-[transform,opacity] duration-150 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 disabled:active:scale-100"
        >
          {status === "sending" || status === "folding" ? t.sending : t.send}
        </button>
        <p
          role="alert"
          aria-live="assertive"
          className="mt-3 text-sm text-destructive empty:hidden"
        >
          {problem}
        </p>
      </div>
      <p
        data-fold
        style={{ "--i": 0 } as React.CSSProperties}
        className="mt-5 text-[13px] text-[var(--hero-3)]"
      >
        {t.privacy}
      </p>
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

/** The receipt: the form presses flat and a 受付票 slip prints out of the card, echoing what was sent. Motion lives in globals.css (.contact-sent). */
function Receipt({
  t,
  locale,
  sent,
  minHeight,
  onAgain,
}: {
  t: Dictionary["contact"];
  locale: Locale;
  sent: Sent;
  minHeight: number;
  onAgain: () => void;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  const [at] = useState(() =>
    new Intl.DateTimeFormat(locale, {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "Asia/Tokyo",
    }).format(new Date()),
  );
  useEffect(() => heading.current?.focus(), []);
  const [before, after = ""] = t.sentBody.split("{email}");
  const row = (r: number) => ({ "--r": r }) as React.CSSProperties;
  const label = "font-geist-mono text-[11px] text-background/55";
  return (
    <div
      role="status"
      style={{ minHeight: minHeight || undefined }}
      className="contact-sent relative flex flex-col rounded-[20px] border bg-background p-6 md:p-8"
    >
      <span
        aria-hidden
        className="contact-slot absolute inset-x-6 top-5 z-10 h-1.5 rounded-full bg-border md:inset-x-8"
      />
      <div className="-mt-1.5 overflow-hidden px-1.5 md:px-4">
        <div className="contact-paper relative rounded-b-[4px] bg-foreground px-4 pb-4 pt-3.5 text-background">
          <div
            className="contact-row flex items-baseline justify-between gap-4"
            style={row(0)}
          >
            <span
              lang="ja"
              className="shrink-0 font-mincho text-[15px] font-semibold"
            >
              受付票
            </span>
            <span className={`${label} text-right`}>
              {t.received} · {at} JST
            </span>
          </div>
          <hr className="my-2.5 border-0 border-t border-dashed border-background/35" />
          <dl className="grid gap-2 text-sm">
            <div className="contact-row" style={row(1)}>
              <dt className={label}>{t.name}</dt>
              <dd className="break-words">{sent.name}</dd>
            </div>
            <div className="contact-row" style={row(2)}>
              <dt className={label}>{t.replyTo}</dt>
              <dd className="break-all">{sent.email}</dd>
            </div>
            <div className="contact-row pr-20" style={row(3)}>
              <dt className={label}>{t.message}</dt>
              <dd className="line-clamp-2 break-words">{sent.message}</dd>
            </div>
          </dl>
          <span
            aria-hidden
            lang="ja"
            className="contact-hanko absolute bottom-3 right-4 grid size-[60px] place-items-center rounded-xl bg-chart-1 font-mincho text-xl font-semibold text-[#f2ede3]"
          >
            受付
          </span>
        </div>
      </div>
      <h3
        ref={heading}
        tabIndex={-1}
        className="contact-rise mt-8 font-display text-[26px] font-semibold tracking-[-0.01em] outline-none [--d:0ms]"
      >
        {t.sentTitle}
      </h3>
      <p className="contact-rise mt-2 max-w-[44ch] text-muted-foreground [--d:80ms]">
        {before}
        <span className="break-all text-foreground">{sent.email}</span>
        {after}
      </p>
      <button
        type="button"
        onClick={onAgain}
        className="contact-rise mt-auto self-start pt-8 text-sm font-medium text-foreground underline underline-offset-4 transition-colors duration-150 [--d:160ms] hover-fine:text-chart-1 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-chart-1"
      >
        {t.again}
      </button>
    </div>
  );
}
