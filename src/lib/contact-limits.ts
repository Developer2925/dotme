// Client-safe limits (contact.ts imports node:crypto and must stay server-side).
export const LIMITS = { name: 80, email: 254, message: 4000 } as const;
