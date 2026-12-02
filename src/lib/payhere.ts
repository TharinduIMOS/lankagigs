import { createHash } from "node:crypto";

const md5 = (s: string) => createHash("md5").update(s).digest("hex").toUpperCase();

export function payhereConfigured() {
  return Boolean(process.env.PAYHERE_MERCHANT_ID && process.env.PAYHERE_MERCHANT_SECRET);
}

export function payhereCheckoutUrl() {
  return process.env.PAYHERE_SANDBOX === "false"
    ? "https://www.payhere.lk/pay/checkout"
    : "https://sandbox.payhere.lk/pay/checkout";
}

export function formatAmount(lkr: number) {
  return lkr.toFixed(2);
}

/** Hash sent with the checkout form (PayHere docs: Checkout API). */
export function checkoutHash(orderId: string, amountLkr: number, currency = "LKR", secret = process.env.PAYHERE_MERCHANT_SECRET!, merchantId = process.env.PAYHERE_MERCHANT_ID!) {
  return md5(merchantId + orderId + formatAmount(amountLkr) + currency + md5(secret));
}

/** Verifies the md5sig PayHere posts to notify_url. */
export function verifyNotify(
  p: { merchant_id: string; order_id: string; payhere_amount: string; payhere_currency: string; status_code: string; md5sig: string },
  secret = process.env.PAYHERE_MERCHANT_SECRET!,
  merchantId = process.env.PAYHERE_MERCHANT_ID!,
) {
  if (!secret || p.merchant_id !== merchantId) return false;
  const expected = md5(p.merchant_id + p.order_id + p.payhere_amount + p.payhere_currency + p.status_code + md5(secret));
  return expected === p.md5sig;
}
