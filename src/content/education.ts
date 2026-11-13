import type { Localized } from "./types";

export type Step = { school: Localized; degree: Localized; period: string; note: Localized };

export const education: Step[] = [
  // most recent first
  {
    school: { en: "Kyoshin Language Academy (京進ランゲージアカデミー)", ja: "京進ランゲージアカデミー" },
    degree: { en: "Japanese Language Diploma", ja: "日本語ディプロマ" },
    period: "2025 – 2026",
    note: {
      en: "Intensive Japanese for work in Japan. NAT-TEST Q3; JLPT N2 in progress.",
      ja: "日本で働くための集中日本語課程。NAT-TEST Q3 取得、JLPT N2 に挑戦中。",
    },
  },
  {
    school: { en: "Anjuman College of Engineering & Technology", ja: "Anjuman College of Engineering & Technology" },
    degree: { en: "B.Tech, Electronics & Telecommunication", ja: "電子・通信工学 学士（B.Tech）" },
    period: "2020 – 2024",
    note: { en: "Grade 77.40%.", ja: "成績 77.40%。" },
  },
  {
    school: { en: "Hadas Junior College", ja: "Hadas Junior College" },
    degree: { en: "Higher Secondary Certificate, Science", ja: "高等教育修了証（HSC）理系" },
    period: "2019 – 2020",
    note: { en: "Science stream.", ja: "理系コース。" },
  },
  {
    school: { en: "Hadas High School", ja: "Hadas High School" },
    degree: { en: "Secondary School Certificate", ja: "中等教育修了証（SSC）" },
    period: "2017 – 2018",
    note: { en: "Grade 89%.", ja: "成績 89%。" },
  },
];
