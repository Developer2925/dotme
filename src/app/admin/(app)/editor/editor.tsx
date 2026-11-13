"use client";

import { Button } from "@heroui/react";
import { useEffect, useState, useTransition } from "react";
import type { IconKey } from "@/content/icon-keys";
import type { SiteContent } from "@/lib/content/schema";
import { publish, saveDraft, type Issue } from "../../actions";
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

type Props = { initial: SiteContent; rev: number; published: SiteContent; icons: readonly IconKey[] };

export function Editor({ initial, rev: initialRev, published: initialPublished, icons }: Props) {
  const [draft, setDraft] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [published, setPublished] = useState(initialPublished);
  const [rev, setRev] = useState(initialRev);
  const [section, setSection] = useState<(typeof SECTIONS)[number][0]>("hero");
  const [status, setStatus] = useState("");
  const [issues, setIssues] = useState<Issue[]>([]);
  const [pending, start] = useTransition();
  const dirty = draft !== saved;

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
    <div className="space-y-6">
      <div className="sticky top-0 z-10 -mx-4 flex flex-wrap items-center gap-3 border-b border-separator bg-background/90 px-4 py-3 backdrop-blur md:-mx-8 md:px-8">
        <p aria-live="polite" className="mr-auto text-sm text-muted">
          {status || (dirty ? "Unsaved changes" : "All changes saved")}
        </p>
        <Button variant="secondary" isDisabled={!dirty || pending} onPress={save}>
          Save draft
        </Button>
        <a href="/admin/preview?locale=en" target="_blank" rel="noopener" className="px-2 text-sm underline underline-offset-4">
          Preview
        </a>
        <PublishDialog draft={saved} published={published} onPublish={doPublish} disabled={dirty || pending} />
      </div>
      {issues.length > 0 && (
        <ul role="alert" className="space-y-1 rounded-xl border border-danger p-4 text-sm">
          {issues.map((i, n) => (
            <li key={n}>
              <span className="font-mono text-xs">{i.path || "content"}</span>: {i.message}
            </li>
          ))}
        </ul>
      )}
      <nav aria-label="Sections" className="flex flex-wrap gap-2">
        {SECTIONS.map(([k, label]) => (
          // native buttons with HeroUI's button classes: aria-pressed marks the open section
          <button
            key={k}
            type="button"
            aria-pressed={k === section}
            onClick={() => setSection(k)}
            className={`button button--sm ${k === section ? "button--primary" : "button--tertiary"}`}
          >
            {label}
          </button>
        ))}
      </nav>
      <section aria-label={SECTIONS.find(([k]) => k === section)![1]}>
        <Current c={draft} edit={edit} icons={icons} />
      </section>
    </div>
  );
}
