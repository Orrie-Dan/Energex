import { describe, expect, it, vi } from "vitest";
import { needsTurnstile, readPublicInquiryConfig } from "./public-config";
import { formspreeReference, submitInquiry } from "./submit";
import { validEquipment, validProject } from "./test-fixtures";

const ENDPOINT = "https://formspree.io/f/abc123";
const FORMSPREE = { enabled: true as const, delivery: "formspree" as const, formspreeEndpoint: ENDPOINT };
const ATTEMPT = { turnstileToken: "", idempotencyKey: "3f2b8c1e-4d5a-4b6c-8d7e-9f0a1b2c3d4e", honeypot: "" };

describe("Formspree delivery config", () => {
  it("prefers a valid Formspree endpoint and needs no Turnstile", () => {
    const config = readPublicInquiryConfig("true", "site-key", ENDPOINT);
    expect(config).toEqual(FORMSPREE);
    expect(needsTurnstile(config)).toBe(false);
  });

  it("ignores invalid endpoints and keeps the server route", () => {
    expect(readPublicInquiryConfig("true", "site-key", "https://evil.example/f/abc")).toEqual({ enabled: true, turnstileSiteKey: "site-key" });
    expect(needsTurnstile(readPublicInquiryConfig("true", "site-key", ""))).toBe(true);
    expect(readPublicInquiryConfig(undefined, undefined, undefined)).toEqual({ enabled: false });
  });
});

describe("submitInquiry via Formspree", () => {
  it("posts the fields with type, reference, reply-to and honeypot, and reports acceptance", async () => {
    const fetchImpl = vi.fn(async () => new Response("{}", { status: 200 }));
    const result = await submitInquiry({ mode: "project", fields: validProject }, ATTEMPT, { config: FORMSPREE, fetchImpl });
    const reference = formspreeReference(ATTEMPT.idempotencyKey);
    expect(reference).toBe("ENX-3F2B8C1E4D");
    expect(result).toEqual({ status: "accepted", reference });
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(ENDPOINT);
    const body = JSON.parse(String(init.body));
    expect(body).toMatchObject({ inquiry_type: "Project inquiry", reference, _gotcha: "" });
    expect(body._subject).toContain(reference);
    expect(body._replyto).toBe(String((validProject as Record<string, unknown>).email).trim());
  });

  it("labels equipment inquiries", async () => {
    const fetchImpl = vi.fn(async () => new Response("{}", { status: 200 }));
    await submitInquiry({ mode: "equipment", fields: validEquipment }, ATTEMPT, { config: FORMSPREE, fetchImpl });
    expect(JSON.parse(String((fetchImpl.mock.calls[0] as unknown as [string, RequestInit])[1].body)).inquiry_type).toBe("Equipment inquiry");
  });

  it("never claims success on errors", async () => {
    const fail = (status: number) => vi.fn(async () => new Response("{}", { status }));
    expect(await submitInquiry({ mode: "project", fields: validProject }, ATTEMPT, { config: FORMSPREE, fetchImpl: fail(422) })).toEqual({ status: "failed" });
    expect(await submitInquiry({ mode: "project", fields: validProject }, ATTEMPT, { config: FORMSPREE, fetchImpl: fail(500) })).toEqual({ status: "failed" });
    expect(await submitInquiry({ mode: "project", fields: validProject }, ATTEMPT, { config: FORMSPREE, fetchImpl: fail(429) })).toEqual({ status: "rate_limited", retryAfterSeconds: 60 });
    const offline = vi.fn(async () => { throw new TypeError("offline"); });
    expect(await submitInquiry({ mode: "project", fields: validProject }, ATTEMPT, { config: FORMSPREE, fetchImpl: offline })).toEqual({ status: "failed" });
  });
});
