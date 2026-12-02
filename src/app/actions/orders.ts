"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { Order } from "@prisma/client";
import { db } from "@/lib/db";
import { requireUser, type CurrentUser } from "@/lib/auth";
import { commissionFor, getSettings } from "@/lib/settings";
import { addEvent, completeOrder, recomputeGigRating, startBooking } from "@/lib/orders";
import { filesFrom, savePrivateFile, saveImage, UploadError } from "@/lib/storage";
import { filterContactInfo } from "@/lib/contact-filter";
import { rateLimit } from "@/lib/rate-limit";
import { audit } from "@/lib/audit";
import type { FormState } from "./types";

async function loadOrderFor(user: CurrentUser, orderId: string) {
  const order = await db.order.findUnique({ where: { id: orderId } });
  if (!order) return null;
  if (order.buyerId !== user.id && order.sellerId !== user.id) return null;
  return order;
}

async function saveAttachments(form: FormData, orderId: string) {
  const files = filesFrom(form, "files");
  if (files.length > 5) throw new UploadError("Up to 5 files at a time.");
  const keys: string[] = [];
  for (const f of files) keys.push(await savePrivateFile(f, `orders/${orderId}`));
  return keys;
}

function done(order: Order) {
  revalidatePath(`/orders/${order.id}`);
  revalidatePath("/dashboard/orders");
}

export async function placeOrderAction(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  if (!(await rateLimit(`order:${user.id}`, 20, 3600))) return { error: "Too many orders. Try again later." };

  const pkg = await db.gigPackage.findUnique({ where: { id: String(form.get("packageId")) }, include: { gig: true } });
  if (!pkg || pkg.gig.status !== "ACTIVE") return { error: "This gig is not available." };
  if (pkg.gig.sellerId === user.id) return { error: "You can't order your own gig." };

  const { text: requirements } = filterContactInfo(String(form.get("requirements") ?? "").trim().slice(0, 3000));
  if (requirements.length < 10) return { error: "Tell the seller what you need (at least 10 characters)." };

  const settings = await getSettings();
  const wanted = String(form.get("mode") ?? "");
  const mode =
    settings.paymentMode === "BOTH" ? (wanted === "ESCROW" ? "ESCROW" : "BOOKING") : settings.paymentMode;

  const order = await db.order.create({
    data: {
      gigId: pkg.gigId,
      packageId: pkg.id,
      buyerId: user.id,
      sellerId: pkg.gig.sellerId,
      mode,
      status: "PENDING",
      paymentStatus: mode === "ESCROW" ? "UNPAID" : "NOT_REQUIRED",
      priceLkr: pkg.priceLkr,
      commissionLkr: mode === "ESCROW" ? commissionFor(pkg.priceLkr, settings.commissionPercent) : 0,
      requirements,
      revisionsLeft: pkg.revisions,
      deliveryDays: pkg.deliveryDays,
    },
  });
  try {
    const keys = await saveAttachments(form, order.id);
    await addEvent(db, order.id, user.id, "CREATED", requirements, keys);
  } catch (e) {
    await db.order.delete({ where: { id: order.id } });
    return { error: e instanceof UploadError ? e.message : "Upload failed." };
  }
  redirect(`/orders/${order.id}`);
}

export async function uploadBankSlipAction(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const order = await loadOrderFor(user, String(form.get("orderId")));
  if (!order || order.buyerId !== user.id) return { error: "Order not found." };
  if (order.mode !== "ESCROW" || !["UNPAID", "PENDING_VERIFICATION"].includes(order.paymentStatus) || order.status !== "PENDING") {
    return { error: "This order doesn't need a payment slip." };
  }
  try {
    const key = await saveImage(form.get("slip") as File, { folder: `slips/${order.id}`, isPrivate: true, maxSize: 2400 });
    await db.order.update({ where: { id: order.id }, data: { bankSlipKey: key, paymentStatus: "PENDING_VERIFICATION" } });
    await addEvent(db, order.id, user.id, "SLIP_UPLOADED", "Bank transfer slip uploaded. Waiting for admin verification.");
  } catch (e) {
    return { error: e instanceof UploadError ? e.message : "Upload failed." };
  }
  done(order);
  return { ok: "Slip uploaded. We'll verify it shortly." };
}

export async function respondToBookingAction(form: FormData) {
  const user = await requireUser();
  const order = await loadOrderFor(user, String(form.get("orderId")));
  if (!order || order.sellerId !== user.id || order.mode !== "BOOKING" || order.status !== "PENDING") return;
  const choice = form.get("decision");
  if (choice !== "accept" && choice !== "decline") return;
  if (choice === "accept") {
    await db.$transaction(async (tx) => {
      await startBooking(tx, order.id, order.deliveryDays);
      await addEvent(tx, order.id, user.id, "ACCEPTED", "Seller accepted the order.");
    });
  } else {
    await db.$transaction(async (tx) => {
      await tx.order.update({ where: { id: order.id }, data: { status: "CANCELLED" } });
      await addEvent(tx, order.id, user.id, "DECLINED", "Seller declined the order.");
    });
  }
  done(order);
}

export async function deliverAction(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const order = await loadOrderFor(user, String(form.get("orderId")));
  if (!order || order.sellerId !== user.id || order.status !== "IN_PROGRESS") return { error: "You can't deliver this order now." };
  const { text } = filterContactInfo(String(form.get("message") ?? "").trim().slice(0, 3000));
  if (text.length < 5) return { error: "Add a short delivery message." };
  try {
    const keys = await saveAttachments(form, order.id);
    await db.$transaction(async (tx) => {
      await tx.order.update({ where: { id: order.id }, data: { status: "DELIVERED", deliveredAt: new Date() } });
      await addEvent(tx, order.id, user.id, "DELIVERED", text, keys);
    });
  } catch (e) {
    return { error: e instanceof UploadError ? e.message : "Upload failed." };
  }
  done(order);
  return { ok: "Delivered! The buyer has 3 days to review it." };
}

export async function acceptDeliveryAction(form: FormData) {
  const user = await requireUser();
  const order = await loadOrderFor(user, String(form.get("orderId")));
  if (!order || order.buyerId !== user.id || order.status !== "DELIVERED") return;
  await completeOrder(order.id, user.id, "Buyer accepted the delivery.");
  done(order);
}

export async function requestRevisionAction(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const order = await loadOrderFor(user, String(form.get("orderId")));
  if (!order || order.buyerId !== user.id || order.status !== "DELIVERED") return { error: "Not possible now." };
  if (order.revisionsLeft <= 0) return { error: "No revisions left in this package. You can message the seller." };
  const { text } = filterContactInfo(String(form.get("message") ?? "").trim().slice(0, 2000));
  if (text.length < 5) return { error: "Explain what should change." };
  await db.$transaction(async (tx) => {
    await tx.order.update({
      where: { id: order.id },
      data: { status: "IN_PROGRESS", revisionsLeft: { decrement: 1 }, deliveredAt: null, dueAt: new Date(Date.now() + 2 * 86400_000) },
    });
    await addEvent(tx, order.id, user.id, "REVISION", text);
  });
  done(order);
  return { ok: "Revision requested." };
}

export async function cancelOrderAction(form: FormData) {
  const user = await requireUser();
  const order = await loadOrderFor(user, String(form.get("orderId")));
  if (!order || order.buyerId !== user.id || order.status !== "PENDING" || order.paymentStatus === "PAID") return;
  await db.$transaction(async (tx) => {
    await tx.order.update({ where: { id: order.id }, data: { status: "CANCELLED" } });
    await addEvent(tx, order.id, user.id, "CANCELLED", "Buyer cancelled the order.");
  });
  done(order);
}

export async function openDisputeAction(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const order = await loadOrderFor(user, String(form.get("orderId")));
  if (!order || !["IN_PROGRESS", "DELIVERED"].includes(order.status)) return { error: "You can't open a dispute on this order." };
  const reason = String(form.get("reason") ?? "").trim().slice(0, 2000);
  if (reason.length < 20) return { error: "Please explain the problem (at least 20 characters)." };
  await db.$transaction(async (tx) => {
    await tx.order.update({ where: { id: order.id }, data: { status: "DISPUTED" } });
    await addEvent(tx, order.id, user.id, "DISPUTE", reason);
  });
  await audit(user.id, "order.dispute", "order", order.id);
  done(order);
  return { ok: "Dispute opened. Our team will review it." };
}

export async function addOrderNoteAction(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const order = await loadOrderFor(user, String(form.get("orderId")));
  if (!order) return { error: "Order not found." };
  if (!(await rateLimit(`order-note:${user.id}`, 60, 3600))) return { error: "Slow down a little." };
  const { text } = filterContactInfo(String(form.get("message") ?? "").trim().slice(0, 2000));
  const files = filesFrom(form, "files");
  if (!text && !files.length) return { error: "Write a message or attach a file." };
  try {
    const keys = await saveAttachments(form, order.id);
    await addEvent(db, order.id, user.id, "NOTE", text, keys);
  } catch (e) {
    return { error: e instanceof UploadError ? e.message : "Upload failed." };
  }
  done(order);
  return { ok: "Sent." };
}

export async function leaveReviewAction(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const order = await db.order.findUnique({ where: { id: String(form.get("orderId")) }, include: { review: true } });
  if (!order || order.buyerId !== user.id || order.status !== "COMPLETED") return { error: "You can review completed orders only." };
  if (order.review) return { error: "Already reviewed." };
  const rating = Number(form.get("rating"));
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return { error: "Pick 1–5 stars." };
  const { text: comment } = filterContactInfo(String(form.get("comment") ?? "").trim().slice(0, 1000));
  if (comment.length < 5) return { error: "Write a short review." };
  await db.$transaction(async (tx) => {
    await tx.review.create({
      data: { orderId: order.id, gigId: order.gigId, sellerId: order.sellerId, buyerId: user.id, rating, comment },
    });
    await recomputeGigRating(tx, order.gigId);
  });
  done(order);
  return { ok: "Thanks for your review!" };
}

export async function replyToReviewAction(form: FormData) {
  const user = await requireUser();
  const review = await db.review.findUnique({ where: { id: String(form.get("reviewId")) } });
  if (!review || review.sellerId !== user.id || review.reply) return;
  const { text } = filterContactInfo(String(form.get("reply") ?? "").trim().slice(0, 600));
  if (!text) return;
  await db.review.update({ where: { id: review.id }, data: { reply: text } });
  revalidatePath(`/orders/${review.orderId}`);
}
