export const SECTIONS = ["home", "about", "projects", "skills", "experience", "education", "contact"] as const;
export type SectionId = (typeof SECTIONS)[number];
