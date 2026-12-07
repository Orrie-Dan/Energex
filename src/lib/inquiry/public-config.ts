/**
 * Browser-visible inquiry settings. Only non-secret values belong here.
 * `process.env.NEXT_PUBLIC_*` must be referenced literally so Next.js can
 * inline it at build time.
 *
 * Two delivery routes:
 * - "formspree": NEXT_PUBLIC_FORMSPREE_ENDPOINT (https://formspree.io/f/<id>) is set.
 *   The browser posts to Formspree, which emails the inquiry; Formspree's own spam
 *   filtering applies and Turnstile is not used. Takes priority when set.
 * - "server": the original `/api/inquiry` route through Resend, shown only when the
 *   enabled flag and the Turnstile site key are both present. The server still
 *   decides independently (see `server/config.ts`); a mismatch falls back to the
 *   unavailable state.
 */

export type PublicInquiryConfig =
  | { enabled: true; delivery?: "server"; turnstileSiteKey: string }
  | { enabled: true; delivery: "formspree"; formspreeEndpoint: string }
  | { enabled: false };

const FORMSPREE_ENDPOINT = /^https:\/\/formspree\.io\/f\/[A-Za-z0-9]+$/;

export function readPublicInquiryConfig(
  enabledFlag: string | undefined,
  siteKey: string | undefined,
  formspreeEndpoint?: string | undefined,
): PublicInquiryConfig {
  const formspree = (formspreeEndpoint ?? "").trim();
  if (FORMSPREE_ENDPOINT.test(formspree)) {
    return { enabled: true, delivery: "formspree", formspreeEndpoint: formspree };
  }
  const key = (siteKey ?? "").trim();
  if (enabledFlag?.trim() === "true" && key) {
    return { enabled: true, turnstileSiteKey: key };
  }
  return { enabled: false };
}

/** True when the inquiry needs a Turnstile token (server route only). */
export function needsTurnstile(config: PublicInquiryConfig): config is { enabled: true; delivery?: "server"; turnstileSiteKey: string } {
  return config.enabled && config.delivery !== "formspree";
}

export const publicInquiryConfig: PublicInquiryConfig = readPublicInquiryConfig(
  process.env.NEXT_PUBLIC_INQUIRY_DELIVERY_ENABLED,
  process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY,
  process.env.NEXT_PUBLIC_FORMSPREE_ENDPOINT,
);
