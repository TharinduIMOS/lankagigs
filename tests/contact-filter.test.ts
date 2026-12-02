import { describe, expect, it } from "vitest";
import { filterContactInfo } from "@/lib/contact-filter";

describe("filterContactInfo", () => {
  it.each([
    "call me 0771234567",
    "my no is 077 123 4567",
    "+94 77 123 4567",
    "94771234567",
    "email kasun@gmail.com",
    "kasun [at] gmail [dot] com",
    "wa.me/94771234567",
    "landline 011 234 5678",
  ])("hides contact details in %s", (input) => {
    const r = filterContactInfo(input);
    expect(r.flagged).toBe(true);
    expect(r.text).toContain("[hidden]");
  });

  it("flags whatsapp keyword without changing text", () => {
    expect(filterContactInfo("lets chat on whatsapp").flagged).toBe(true);
  });

  it("leaves normal messages alone", () => {
    const r = filterContactInfo("Can you deliver the logo in 3 days for Rs. 5000? Size 1080x1080.");
    expect(r).toEqual({ text: "Can you deliver the logo in 3 days for Rs. 5000? Size 1080x1080.", flagged: false });
  });
});
