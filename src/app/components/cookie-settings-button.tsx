"use client";

import { openConsentSettings } from "../../lib/analytics";

/** Footer control that reopens the analytics consent banner. */
export default function CookieSettingsButton({ label, className }: { label: string; className?: string }) {
  return (
    <button type="button" className={className} onClick={() => openConsentSettings()}>
      {label}
    </button>
  );
}
