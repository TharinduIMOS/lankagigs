import { db } from "./db";

export type PaymentMode = "BOOKING" | "ESCROW" | "BOTH";

export type SiteSettings = {
  paymentMode: PaymentMode;
  commissionPercent: number;
  clearanceDays: number;
  requireGigApproval: boolean;
  bankDetails: string;
};

const DEFAULTS: SiteSettings = {
  paymentMode: "BOOKING",
  commissionPercent: 15,
  clearanceDays: 7,
  requireGigApproval: true,
  bankDetails: "Bank: ---\nBranch: ---\nAccount name: LankaGigs (Pvt) Ltd\nAccount no: ---",
};

export async function getSettings(): Promise<SiteSettings> {
  const rows = await db.setting.findMany();
  const map = Object.fromEntries(rows.map((r) => [r.key, r.value]));
  return {
    paymentMode: (["BOOKING", "ESCROW", "BOTH"].includes(map.paymentMode)
      ? map.paymentMode
      : DEFAULTS.paymentMode) as PaymentMode,
    commissionPercent: clampNum(map.commissionPercent, 0, 50, DEFAULTS.commissionPercent),
    clearanceDays: clampNum(map.clearanceDays, 0, 60, DEFAULTS.clearanceDays),
    requireGigApproval: map.requireGigApproval ? map.requireGigApproval === "true" : DEFAULTS.requireGigApproval,
    bankDetails: map.bankDetails ?? DEFAULTS.bankDetails,
  };
}

function clampNum(v: string | undefined, min: number, max: number, fallback: number) {
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
}

export async function saveSettings(s: SiteSettings) {
  await db.$transaction(
    Object.entries(s).map(([key, value]) =>
      db.setting.upsert({ where: { key }, create: { key, value: String(value) }, update: { value: String(value) } }),
    ),
  );
}

export function commissionFor(priceLkr: number, percent: number) {
  return Math.round((priceLkr * percent) / 100);
}
