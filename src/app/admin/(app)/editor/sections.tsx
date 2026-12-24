"use client";

import type { SiteContent } from "@/lib/content/schema";
import { CoverField, GalleryField } from "./images";
import { CustomFields, ItemList, LList, LText, Pick, Tags, Text, newId } from "./fields";
import { IconField } from "./icon-field";

const E = () => ({ en: "", ja: "" });
export type Edit = (fn: (d: SiteContent) => void) => void;
type P = { c: SiteContent; edit: Edit };

export function HeroEditor({ c, edit }: P) {
  const h = c.hero;
  return (
    <div className="space-y-8">
      <LText label="Welcome screen" value={h.welcome} onChange={(v) => edit((d) => void (d.hero.welcome = v))} max={120} />
      <LText label="Greeting" value={h.greeting} onChange={(v) => edit((d) => void (d.hero.greeting = v))} max={80} />
      <LText label="Role" value={h.role} onChange={(v) => edit((d) => void (d.hero.role = v))} max={300} multiline />
      <ItemList
        title="Tool chips around the avatar"
        items={h.tools}
        max={12}
        onChange={(v) => edit((d) => void (d.hero.tools = v))}
        create={() => ({ id: newId("tool"), label: "", icon: "github" })}
        name={(t) => t.label}
        render={(t, set) => (
          <div className="grid gap-4 sm:grid-cols-2">
            <Text label="Label" value={t.label} onChange={(label) => set({ ...t, label })} max={40} />
            <IconField value={t.icon} onChange={(icon) => icon && set({ ...t, icon })} />
          </div>
        )}
      />
      <ItemList
        title="Lines under the buttons (place, languages, availability)"
        items={h.meta}
        max={4}
        onChange={(v) => edit((d) => void (d.hero.meta = v))}
        create={E}
        name={(m) => m.en}
        render={(m, set) => <LText label="Text" value={m} onChange={set} max={60} />}
      />
      <section className="space-y-4">
        <h3 className="text-sm font-medium text-subtle">“Now building” link</h3>
        <div className="grid gap-4 sm:grid-cols-[1fr_16rem]">
          <LText label="Link text" value={h.now.text} onChange={(v) => edit((d) => void (d.hero.now.text = v))} max={60} />
          <Pick
            label="Project it opens"
            value={h.now.slug || HIDDEN}
            options={[HIDDEN, ...c.projects.items.map((p) => p.slug)]}
            onChange={(v) => edit((d) => void (d.hero.now.slug = v === HIDDEN ? "" : v))}
          />
        </div>
      </section>
      <section className="space-y-4">
        <h3 className="text-sm font-medium text-subtle">Example session card (no steps hides it)</h3>
        <Text label="Prompt" value={h.session.prompt} onChange={(v) => edit((d) => void (d.hero.session.prompt = v))} max={80} />
        <ItemList
          title="Steps"
          items={h.session.steps}
          max={6}
          onChange={(v) => edit((d) => void (d.hero.session.steps = v))}
          create={() => ({ id: newId("step"), verb: "", detail: "" })}
          name={(st) => `${st.verb} ${st.detail}`}
          render={(st, set) => (
            <div className="grid gap-4 sm:grid-cols-[8rem_1fr]">
              <Text label="Verb" value={st.verb} onChange={(verb) => set({ ...st, verb })} max={8} />
              <Text label="Detail" value={st.detail} onChange={(detail) => set({ ...st, detail })} max={48} />
            </div>
          )}
        />
      </section>
      <CustomFields value={h.custom} onChange={(v) => edit((d) => void (d.hero.custom = v))} />
    </div>
  );
}

const HIDDEN = "(hidden)";

const ABOUT = [
  ["lead", "Lead", 200],
  ["body", "Body", 1200],
  ["based", "Based in", 80],
  ["languages", "Languages", 160],
  ["degree", "Degree", 160],
  ["focus", "Focus", 160],
] as const;

export function AboutEditor({ c, edit }: P) {
  return (
    <div className="space-y-8">
      {ABOUT.map(([k, label, max]) => (
        <LText key={k} label={label} value={c.about[k]} onChange={(v) => edit((d) => void (d.about[k] = v))} max={max} multiline={max >= 200} />
      ))}
      <ItemList
        title="How I work (steps under About; the last one gets the red dot)"
        items={c.about.loop}
        max={4}
        onChange={(v) => edit((d) => void (d.about.loop = v))}
        create={() => ({ id: newId("loop"), title: E(), text: E() })}
        name={(st) => st.title.en}
        render={(st, set) => (
          <div className="grid gap-4 sm:grid-cols-[12rem_1fr]">
            <LText label="Step" value={st.title} onChange={(title) => set({ ...st, title })} max={24} />
            <LText label="What happens" value={st.text} onChange={(text) => set({ ...st, text })} max={80} />
          </div>
        )}
      />
      <CustomFields value={c.about.custom} onChange={(v) => edit((d) => void (d.about.custom = v))} />
    </div>
  );
}

const KINDS = ["professional", "personal"] as const;

export function ProjectsEditor({ c, edit }: P) {
  return (
    <div className="space-y-8">
      <ItemList
        title="Projects"
        items={c.projects.items}
        max={30}
        onChange={(v) => edit((d) => void (d.projects.items = v))}
        create={() => ({
          slug: newId("project").toLowerCase().replaceAll("_", "-"),
          title: "",
          lines: ["", ""] as [string, string],
          kind: "personal" as const,
          year: String(new Date().getFullYear()),
          summary: E(),
          description: E(),
          stack: [],
          cover: null,
          gallery: [],
          custom: [],
        })}
        name={(p) => p.title}
        meta={(p) => `${p.slug} · ${p.year} · ${p.stack.length} tags · ${p.cover ? "cover set" : "no cover"}`}
        render={(p, set) => (
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Text label="Title" value={p.title} onChange={(title) => set({ ...p, title })} max={80} />
              <Text label="URL slug (a-z, 0-9, -)" value={p.slug} onChange={(slug) => set({ ...p, slug })} max={48} />
              <Text label="Carousel line 1" value={p.lines[0]} onChange={(l) => set({ ...p, lines: [l, p.lines[1]] })} max={24} />
              <Text label="Carousel line 2" value={p.lines[1]} onChange={(l) => set({ ...p, lines: [p.lines[0], l] })} max={24} />
              <Text label="Year" value={p.year} onChange={(year) => set({ ...p, year })} max={4} />
              <Pick label="Kind" value={p.kind} options={KINDS} onChange={(kind) => set({ ...p, kind })} />
            </div>
            <LText label="Summary" value={p.summary} onChange={(summary) => set({ ...p, summary })} max={200} />
            <LText label="Description" value={p.description} onChange={(description) => set({ ...p, description })} max={2000} multiline />
            <Tags label="Stack" value={p.stack} onChange={(stack) => set({ ...p, stack })} />
            <CoverField value={p.cover} onChange={(cover) => set({ ...p, cover })} />
            <GalleryField value={p.gallery} onChange={(gallery) => set({ ...p, gallery })} />
            <CustomFields value={p.custom} onChange={(custom) => set({ ...p, custom })} />
          </div>
        )}
      />
      <CustomFields value={c.projects.custom} onChange={(v) => edit((d) => void (d.projects.custom = v))} />
    </div>
  );
}

export function SkillsEditor({ c, edit }: P) {
  return (
    <div className="space-y-8">
      <ItemList
        title="Skill groups"
        items={c.skills.groups}
        max={8}
        onChange={(v) => edit((d) => void (d.skills.groups = v))}
        create={() => ({ id: newId("group"), title: E(), skills: [], custom: [] })}
        name={(g) => g.title.en}
        render={(g, set) => (
          <div className="space-y-4">
            <LText label="Group title" value={g.title} onChange={(title) => set({ ...g, title })} max={60} />
            <ItemList
              title="Skills"
              items={g.skills}
              max={30}
              onChange={(skills) => set({ ...g, skills })}
              create={() => ({ id: newId("skill"), label: "", icon: null, level: 50, match: [], custom: [] })}
              name={(s) => s.label}
              render={(s, setS) => (
                <div className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-3">
                    <Text label="Label" value={s.label} onChange={(label) => setS({ ...s, label })} max={40} />
                    <Text
                      label="Level 0–100"
                      type="number"
                      value={String(s.level)}
                      onChange={(v) => setS({ ...s, level: Math.max(0, Math.min(100, Math.round(Number(v) || 0))) })}
                      max={3}
                    />
                    <IconField value={s.icon} allowNone onChange={(icon) => setS({ ...s, icon })} />
                  </div>
                  <Tags label="Counts as (project stack names)" value={s.match} onChange={(match) => setS({ ...s, match })} />
                  <CustomFields value={s.custom} onChange={(custom) => setS({ ...s, custom })} />
                </div>
              )}
            />
            <CustomFields value={g.custom} onChange={(custom) => set({ ...g, custom })} />
          </div>
        )}
      />
      <ItemList
        title="Evidence for skills outside project stacks"
        items={c.skills.evidence}
        max={40}
        onChange={(v) => edit((d) => void (d.skills.evidence = v))}
        create={() => ({ name: "", source: "" })}
        name={(e) => e.name}
        render={(e, set) => (
          <div className="grid gap-4 sm:grid-cols-2">
            <Text label="Skill name" value={e.name} onChange={(name) => set({ ...e, name })} max={60} />
            <Text label="Source" value={e.source} onChange={(source) => set({ ...e, source })} max={160} />
          </div>
        )}
      />
      <CustomFields value={c.skills.custom} onChange={(v) => edit((d) => void (d.skills.custom = v))} />
    </div>
  );
}

export function ExperienceEditor({ c, edit }: P) {
  return (
    <div className="space-y-8">
      <ItemList
        title="Roles"
        items={c.experience.items}
        max={20}
        onChange={(v) => edit((d) => void (d.experience.items = v))}
        create={() => ({ id: newId("role"), company: E(), title: E(), period: E(), place: E(), points: [], custom: [] })}
        name={(r) => r.company.en}
        meta={(r) => [r.title.en, r.period.en].filter(Boolean).join(" · ")}
        render={(r, set) => (
          <div className="space-y-4">
            <LText label="Company" value={r.company} onChange={(company) => set({ ...r, company })} max={120} />
            <LText label="Title" value={r.title} onChange={(title) => set({ ...r, title })} max={120} />
            <LText label="Period" value={r.period} onChange={(period) => set({ ...r, period })} max={60} />
            <LText label="Place" value={r.place} onChange={(place) => set({ ...r, place })} max={80} />
            <LList label="Points" value={r.points} onChange={(points) => set({ ...r, points })} max={10} />
            <CustomFields value={r.custom} onChange={(custom) => set({ ...r, custom })} />
          </div>
        )}
      />
      <CustomFields value={c.experience.custom} onChange={(v) => edit((d) => void (d.experience.custom = v))} />
    </div>
  );
}

export function EducationEditor({ c, edit }: P) {
  return (
    <div className="space-y-8">
      <ItemList
        title="Steps (most recent first)"
        items={c.education.items}
        max={20}
        onChange={(v) => edit((d) => void (d.education.items = v))}
        create={() => ({ id: newId("step"), school: E(), degree: E(), period: "", note: E(), custom: [] })}
        name={(s) => s.school.en}
        meta={(s) => [s.degree.en, s.period].filter(Boolean).join(" · ")}
        render={(s, set) => (
          <div className="space-y-4">
            <LText label="School" value={s.school} onChange={(school) => set({ ...s, school })} max={160} />
            <LText label="Degree" value={s.degree} onChange={(degree) => set({ ...s, degree })} max={160} />
            <Text label="Period" value={s.period} onChange={(period) => set({ ...s, period })} max={40} />
            <LText label="Note" value={s.note} onChange={(note) => set({ ...s, note })} max={400} multiline />
            <CustomFields value={s.custom} onChange={(custom) => set({ ...s, custom })} />
          </div>
        )}
      />
      <CustomFields value={c.education.custom} onChange={(v) => edit((d) => void (d.education.custom = v))} />
    </div>
  );
}

export function ContactEditor({ c, edit }: P) {
  return (
    <div className="space-y-8">
      <Text label="Email" type="email" value={c.contact.email} onChange={(v) => edit((d) => void (d.contact.email = v))} max={120} />
      <ItemList
        title="Social links"
        items={c.contact.socials}
        max={8}
        onChange={(v) => edit((d) => void (d.contact.socials = v))}
        create={() => ({ id: newId("social"), label: "", handle: "", href: "https://", icon: null })}
        name={(s) => s.label}
        render={(s, set) => (
          <div className="grid gap-4 sm:grid-cols-2">
            <Text label="Label" value={s.label} onChange={(label) => set({ ...s, label })} max={30} />
            <Text label="Handle" value={s.handle} onChange={(handle) => set({ ...s, handle })} max={60} />
            <Text label="URL (https://)" value={s.href} onChange={(href) => set({ ...s, href })} max={300} />
            <IconField value={s.icon} allowNone onChange={(icon) => set({ ...s, icon })} />
          </div>
        )}
      />
      <CustomFields value={c.contact.custom} onChange={(v) => edit((d) => void (d.contact.custom = v))} />
    </div>
  );
}
