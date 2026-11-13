import { describe, expect, it } from "vitest";
import { POST } from "@/app/api/contact/route";

const post = (body: BodyInit | null, headers: Record<string, string> = { "content-type": "application/json" }) =>
  POST(new Request("http://localhost:3000/api/contact", { method: "POST", body, headers }));

describe("POST /api/contact (transport rules)", () => {
  it("415 without a JSON content type", async () => expect((await post("x", { "content-type": "text/plain" })).status).toBe(415));
  it("413 when Content-Length is over the cap", async () =>
    expect((await post("{}", { "content-type": "application/json", "content-length": "99999" })).status).toBe(413));
  it("413 when the streamed body is over the cap", async () => expect((await post(JSON.stringify({ a: "x".repeat(20_000) }))).status).toBe(413));
  it("400 on malformed JSON", async () => expect((await post("{not json")).status).toBe(400));
  it("503 (not memory) when no database is configured outside dev", async () => {
    const res = await post(JSON.stringify({ name: "A", email: "a@b.co", message: "long enough message", locale: "en", hp: "" }));
    expect(res.status).toBe(503);
    expect(res.headers.get("cache-control")).toBe("no-store");
  });
});
