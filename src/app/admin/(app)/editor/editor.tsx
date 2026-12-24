"use client";

import { Button } from "@heroui/react";
import { useEffect, useMemo, useState, useTransition } from "react";
import type { SiteContent } from "@/lib/content/schema";
import { publish, saveDraft, type Issue } from "../../actions";
import { Icon } from "../../icons";
import { PublishDialog } from "./publish-dialog";
import { AboutEditor, ContactEditor, EducationEditor, ExperienceEditor, HeroEditor, ProjectsEditor, SkillsEditor, type Edit } from "./sections";

const SECTIONS = [
  ["hero", "Hero", HeroEditor],
  ["about", "About", AboutEditor],
  ["projects", "Projects", ProjectsEditor],
  ["skills", "Skills", SkillsEditor],
  ["experience", "Experience", ExperienceEditor],
  ["education", "Education", EducationEditor],
  ["contact", "Contact", ContactEditor],
] as const;

const COUNT: Partial<Record<(typeof SECTIONS)[number][0], (c: SiteContent) => number>> = {
  projects: (c) => c.projects.items.length,
  skills: (c) => c.skills.groups.length,
  experience: (c) => c.experience.items.length,
  education: (c) => c.education.items.length,
  contact: (c) => c.contact.socials.length,
};

type Props = { initial: SiteContent; rev: number; published: SiteContent };

export function Editor({ initial, rev: initialRev, published: initialPublished }: Props) {
  const [draft, setDraft] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [published, setPublished] = useState(initialPublished);
  const [rev, setRev] = useState(initialRev);
  const [section, setSection] = useState<(typeof SECTIONS)[number][0]>("hero");
  const [status, setStatus] = useState("");
  const [issues, setIssues] = useState<Issue[]>([]);
  const [pending, start] = useTransition();
  const dirty = draft !== saved;
  // edits clone the whole draft, so compare by value per section
  const changed = useMemo(
    () => new Set(dirty ? SECTIONS.filter(([k]) => JSON.stringify(draft[k]) !== JSON.stringify(saved[k])).map(([k]) => k) : []),
    [draft, saved, dirty],
  );

  const edit: Edit = (fn) =>
    setDraft((prev) => {
      const next = structuredClone(prev);
      fn(next);
      return next;
    });

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const save = () =>
    start(async () => {
      const r = await saveDraft(draft, rev);
      setIssues(r.ok ? [] : (r.issues ?? []));
      setStatus(r.ok ? "Draft saved." : r.error);
      if (r.ok) {
        setRev(r.data.rev);
        setSaved(draft);
      }
    });

  const doPublish = async (note: string) => {
    const r = await publish(note);
    setIssues(r.ok ? [] : (r.issues ?? []));
    setStatus(r.ok ? "Published. The site updates within seconds." : r.error);
    if (r.ok) setPublished(saved);
  };

  const Current = SECTIONS.find(([k]) => k === section)![2];
  return (
    <div>
      <div className="sticky top-0 z-10 -mx-4 flex flex-wrap items-center gap-3 border-b border-separator bg-background/90 px-4 py-5 backdrop-blur md:-mx-12 md:px-12">
        <div className="mr-auto">
          <h1 className="text-2xl font-medium">Content</h1>
          <p aria-live="polite" className="mt-1 flex items-center gap-2 text-sm text-subtle">
            <span aria-hidden className={`size-1.5 rounded-full ${dirty ? "bg-kin" : "bg-muted"}`} />
            {status || (dirty ? "Unsaved changes" : "All changes saved")}
          </p>
        </div>
        <a
          href="/admin/preview?locale=en"
          target="_blank"
          rel="noopener"
          className="flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-medium transition-colors duration-150 hover:bg-surface"
        >
          <Icon name="eye" />
          Preview
        </a>
        <Button variant="secondary" isDisabled={!dirty || pending} onPress={save}>
          Save draft
        </Button>
        <PublishDialog draft={saved} published={published} onPublish={doPublish} disabled={dirty || pending} />
      </div>
      {issues.length > 0 && (
        <ul role="alert" className="mt-6 space-y-1 rounded-xl border border-danger p-4 text-sm">
          {issues.map((i, n) => (
            <li key={n}>
              <span className="font-mono text-xs">{i.path || "content"}</span>: {i.message}
            </li>
          ))}
        </ul>
      )}
      <div className="mt-8 grid gap-8 md:grid-cols-[11rem_minmax(0,48rem)] md:gap-12">
        <nav aria-label="Sections" className="md:sticky md:top-32 md:self-start">
          <p className="mb-2 hidden px-3 font-mono text-[11px] text-muted md:block">Sections</p>
          <ul className="flex gap-1 overflow-x-auto md:flex-col">
            {SECTIONS.map(([k, label]) => (
              <li key={k}>
                <button
                  type="button"
                  aria-pressed={k === section}
                  onClick={() => setSection(k)}
                  className={`flex h-9 w-full shrink-0 items-center rounded-lg px-3 text-left text-sm transition-colors duration-150 ${
                    k === section ? "bg-surface font-medium text-foreground" : "text-subtle hover:bg-surface hover:text-foreground"
                  }`}
                >
                  <span className="mr-auto">{label}</span>
                  {changed.has(k) && (
                    <span className="ml-2 size-1.5 rounded-full bg-kin" role="img" aria-label="unsaved changes" />
                  )}
                  {COUNT[k] && <span className="ml-2 font-mono text-[11px] text-muted">{COUNT[k](draft)}</span>}
                </button>
              </li>
            ))}
          </ul>
        </nav>
        <section aria-label={SECTIONS.find(([k]) => k === section)![1]} className="min-w-0">
          <h2 className="mb-6 text-lg font-medium">{SECTIONS.find(([k]) => k === section)![1]}</h2>
          <Current c={draft} edit={edit} />
        </section>
      </div>
    </div>
  );
}
