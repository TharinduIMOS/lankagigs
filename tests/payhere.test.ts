import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { checkoutHash, verifyNotify } from "@/lib/payhere";

const md5 = (s: string) => createHash("md5").update(s).digest("hex").toUpperCase();

describe("payhere", () => {
  it("builds the checkout hash as documented", () => {
    const expected = md5("1211149" + "ord1" + "1000.00" + "LKR" + md5("secret"));
    expect(checkoutHash("ord1", 1000, "LKR", "secret", "1211149")).toBe(expected);
  });

  it("verifies a valid notification and rejects tampering", () => {
    const p = { merchant_id: "1211149", order_id: "ord1", payhere_amount: "1000.00", payhere_currency: "LKR", status_code: "2", md5sig: "" };
    p.md5sig = md5(p.merchant_id + p.order_id + p.payhere_amount + p.payhere_currency + p.status_code + md5("secret"));
    expect(verifyNotify(p, "secret", "1211149")).toBe(true);
    expect(verifyNotify({ ...p, payhere_amount: "1.00" }, "secret", "1211149")).toBe(false);
    expect(verifyNotify({ ...p, merchant_id: "999" }, "secret", "1211149")).toBe(false);
    expect(verifyNotify(p, "", "1211149")).toBe(false);
  });
});
