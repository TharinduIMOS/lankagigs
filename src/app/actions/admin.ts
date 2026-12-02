"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { destroyAllSessions, requireAdmin } from "@/lib/auth";
import { addEvent, completeOrder, markOrderPaid } from "@/lib/orders";
import { saveSettings, type PaymentMode } from "@/lib/settings";
import { audit } from "@/lib/audit";

const id = (form: FormData, name = "id") => String(form.get(name) ?? "");
function decision<T extends string>(form: FormData, allowed: readonly T[]): T | null {
  const d = String(form.get("decision") ?? "");
  return (allowed as readonly string[]).includes(d) ? (d as T) : null;
}
const note = (form: FormData) => String(form.get("note") ?? "").trim().slice(0, 500) || null;

export async function setUserStatusAction(form: FormData) {
  const admin = await requireAdmin();
  const userId = id(form);
  const status = String(form.get("status"));
  if (!["ACTIVE", "SUSPENDED", "BANNED"].includes(status) || userId === admin.id) return;
  await db.user.update({ where: { id: userId }, data: { status: status as "ACTIVE" | "SUSPENDED" | "BANNED" } });
  if (status !== "ACTIVE") await destroyAllSessions(userId);
  await audit(admin.id, "admin.user_status", "user", userId, { status });
  revalidatePath("/admin/users");
}

export async function reviewVerificationAction(form: FormData) {
  const admin = await requireAdmin();
  const choice = decision(form, ["approve", "reject"] as const);
  if (!choice) return;
  const userId = id(form);
  const approve = choice === "approve";
  await db.user.update({
    where: { id: userId },
    data: { verification: approve ? "VERIFIED" : "REJECTED", verificationNote: approve ? null : note(form) },
  });
  await audit(admin.id, approve ? "admin.verify_approve" : "admin.verify_reject", "user", userId);
  revalidatePath("/admin/verifications");
}

export async function reviewGigAction(form: FormData) {
  const admin = await requireAdmin();
  const choice = decision(form, ["approve", "reject"] as const);
  if (!choice) return;
  const gigId = id(form);
  const approve = choice === "approve";
  await db.gig.update({ where: { id: gigId }, data: { status: approve ? "ACTIVE" : "REJECTED", adminNote: approve ? null : note(form) } });
  await audit(admin.id, approve ? "admin.gig_approve" : "admin.gig_reject", "gig", gigId);
  revalidatePath("/admin/gigs");
}

export async function verifySlipAction(form: FormData) {
  const admin = await requireAdmin();
  const choice = decision(form, ["approve", "reject"] as const);
  if (!choice) return;
  const orderId = id(form);
  if (choice === "approve") {
    await markOrderPaid(orderId, admin.id, "Bank transfer verified by LankaGigs. The seller can start work.");
  } else {
    await db.$transaction(async (tx) => {
      await tx.order.update({ where: { id: orderId }, data: { paymentStatus: "UNPAID" } });
      await addEvent(tx, orderId, admin.id, "SLIP_REJECTED", note(form) ?? "Payment slip could not be verified. Please upload a clear slip.");
    });
  }
  await audit(admin.id, "admin.slip_" + choice, "order", orderId);
  revalidatePath("/admin/orders");
}

export async function resolveDisputeAction(form: FormData) {
  const admin = await requireAdmin();
  const choice = decision(form, ["release", "refund"] as const);
  if (!choice) return;
  const orderId = id(form);
  const order = await db.order.findUnique({ where: { id: orderId } });
  if (!order || order.status !== "DISPUTED") return;
  const message = note(form) ?? "Resolved by LankaGigs support.";
  if (choice === "release") {
    await completeOrder(orderId, admin.id, `Dispute resolved in favour of the seller. ${message}`);
  } else {
    await db.$transaction(async (tx) => {
      await tx.order.update({
        where: { id: orderId },
        data: { status: "CANCELLED", paymentStatus: order.paymentStatus === "PAID" ? "REFUNDED" : order.paymentStatus },
      });
      await addEvent(tx, orderId, admin.id, "REFUNDED", `Dispute resolved in favour of the buyer. ${message}`);
    });
  }
  await audit(admin.id, "admin.dispute_" + choice, "order", orderId);
  revalidatePath("/admin/orders");
}

export async function processWithdrawalAction(form: FormData) {
  const admin = await requireAdmin();
  const choice = decision(form, ["paid", "reject"] as const);
  if (!choice) return;
  const w = await db.withdrawal.findUnique({ where: { id: id(form) } });
  if (!w || w.status !== "REQUESTED") return;
  if (choice === "paid") {
    await db.withdrawal.update({ where: { id: w.id }, data: { status: "PAID", processedAt: new Date(), adminNote: note(form) } });
  } else {
    await db.$transaction([
      db.withdrawal.update({ where: { id: w.id }, data: { status: "REJECTED", processedAt: new Date(), adminNote: note(form) } }),
      db.walletTransaction.create({ data: { userId: w.userId, type: "ADJUSTMENT", amountLkr: w.amountLkr, note: `Withdrawal ${w.id} rejected: refunded` } }),
    ]);
  }
  await audit(admin.id, "admin.withdrawal_" + choice, "withdrawal", w.id);
  revalidatePath("/admin/withdrawals");
}

export async function saveSettingsAction(form: FormData) {
  const admin = await requireAdmin();
  const mode = String(form.get("paymentMode"));
  const settings = {
    paymentMode: (["BOOKING", "ESCROW", "BOTH"].includes(mode) ? mode : "BOOKING") as PaymentMode,
    commissionPercent: Math.min(50, Math.max(0, Number(form.get("commissionPercent")) || 0)),
    clearanceDays: Math.min(60, Math.max(0, Number(form.get("clearanceDays")) || 0)),
    requireGigApproval: form.get("requireGigApproval") === "on",
    bankDetails: String(form.get("bankDetails") ?? "").slice(0, 500),
  };
  await saveSettings(settings);
  await audit(admin.id, "admin.settings", undefined, undefined, settings);
  revalidatePath("/admin/settings");
}

export async function resolveReportAction(form: FormData) {
  const admin = await requireAdmin();
  await db.report.update({ where: { id: id(form) }, data: { resolved: true } });
  await audit(admin.id, "admin.report_resolve", "report", id(form));
  revalidatePath("/admin");
}
