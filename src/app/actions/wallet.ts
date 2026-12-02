"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireSeller } from "@/lib/auth";
import { walletSummary } from "@/lib/orders";
import { firstError } from "@/lib/validation";
import { audit } from "@/lib/audit";
import type { FormState } from "./types";

const schema = z.object({
  amountLkr: z.coerce.number().int().min(1000, "Minimum withdrawal is Rs. 1,000."),
  bankName: z.string().trim().min(2, "Bank name is required.").max(60),
  branch: z.string().trim().min(2, "Branch is required.").max(60),
  accountName: z.string().trim().min(2, "Account name is required.").max(80),
  accountNumber: z.string().trim().regex(/^\d{6,20}$/, "Enter a valid account number (digits only)."),
});

export async function requestWithdrawalAction(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireSeller();
  const parsed = schema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: firstError(parsed.error) };
  if (user.verification !== "VERIFIED") return { error: "Verify your identity (NIC) before withdrawing." };

  // Serialise withdrawals per user with an advisory lock to avoid double-spending.
  const result = await db.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${user.id}))`;
    const { available } = await walletSummary(user.id);
    if (parsed.data.amountLkr > available) return "Amount is more than your available balance.";
    const w = await tx.withdrawal.create({ data: { userId: user.id, ...parsed.data } });
    await tx.walletTransaction.create({
      data: { userId: user.id, type: "WITHDRAWAL", amountLkr: -parsed.data.amountLkr, note: `Withdrawal ${w.id}` },
    });
    return null;
  });
  if (result) return { error: result };
  await audit(user.id, "wallet.withdraw_request", undefined, undefined, { amount: parsed.data.amountLkr });
  revalidatePath("/dashboard/wallet");
  return { ok: "Withdrawal requested. Payouts are processed within 3 working days." };
}
