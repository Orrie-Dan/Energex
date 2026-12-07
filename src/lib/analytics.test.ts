import { describe, expect, it } from "vitest";
import { contactMethod, initAnalytics, isValidMeasurementId, trackEvent } from "./analytics";

describe("analytics", () => {
  it("accepts only GA4 measurement IDs", () => {
    expect(isValidMeasurementId("G-ABC123XYZ")).toBe(true);
    expect(isValidMeasurementId(" G-ABC123XYZ ")).toBe(true);
    expect(isValidMeasurementId(undefined)).toBe(false);
    expect(isValidMeasurementId("")).toBe(false);
    expect(isValidMeasurementId("UA-12345-1")).toBe(false);
    expect(isValidMeasurementId("G-<script>")).toBe(false);
  });

  it("classifies contact links", () => {
    expect(contactMethod("mailto:info@example.com")).toBe("email");
    expect(contactMethod("tel:+85212345678")).toBe("phone");
    expect(contactMethod("https://wa.me/85212345678")).toBe("whatsapp");
    expect(contactMethod("https://api.whatsapp.com/send?phone=1")).toBe("whatsapp");
    expect(contactMethod("https://example.com/wa.me/")).toBeNull();
    expect(contactMethod("/en/contact")).toBeNull();
  });

  it("is inert outside the browser and without consent", () => {
    expect(() => initAnalytics({ measurementId: "G-ABC123XYZ" })).not.toThrow();
    expect(() => trackEvent("generate_lead")).not.toThrow();
  });
});
