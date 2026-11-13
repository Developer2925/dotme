/** Icons the manager can pick. Client-safe (no SVG data). Add a key here and in icons.ts together. */
export const ICON_KEYS = [
  "axios", "claude", "claude-code", "cloudinary", "docker", "expo", "express", "fastify", "figma", "github",
  "google-cloud", "heroui", "instagram", "javascript", "linkedin", "maplibre", "mcp", "mongodb", "motion",
  "mysql", "node", "postman", "react", "redis", "socketio", "tailwind", "typescript", "vite", "zod",
] as const;

export type IconKey = (typeof ICON_KEYS)[number];
