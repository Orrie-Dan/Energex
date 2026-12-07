"use client";

import { useEffect } from "react";
import { initAnalytics, type ConsentText } from "../../lib/analytics";

/**
 * Consent-gated GA4 (see src/lib/analytics.ts). Renders nothing; the banner is
 * appended to <body> after hydration. Dormant unless
 * NEXT_PUBLIC_GA_MEASUREMENT_ID is set at build time.
 */
export default function AnalyticsConsent({ text, privacyHref }: { text: ConsentText; privacyHref: string }) {
  useEffect(() => {
    initAnalytics({ measurementId: process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID, privacyHref, text });
  }, [privacyHref, text]);
  return null;
}
