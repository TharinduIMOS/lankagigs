import "server-only";
import { Prisma } from "@prisma/client";
import { db } from "./db";
import { AUTO_COMPLETE_DAYS } from "./constants";
import { getSettings } from "./settings";

type Tx = Prisma.TransactionClient;

export async function addEvent(tx: Tx, orderId: string, actorId: string | null, type: string, message?: string, fileKeys: string[] = []) {
  await tx.orderEvent.create({ data: { orderId, actorId, type, message, fileKeys } });
}

/** Payment confirmed (PayHere webhook or admin verified a bank slip). Idempotent. */
export async function markOrderPaid(orderId: string, actorId: string | null, note: string, payherePaymentId?: string) {
  return db.$transaction(async (tx) => {
    const order = await tx.order.findUnique({ where: { id: orderId } });
    if (!order || order.mode !== "ESCROW" || order.paymentStatus === "PAID") return false;
    if (order.status !== "PENDING") return false;
    await tx.order.update({
      where: { id: orderId },
      data: {
        paymentStatus: "PAID",
        status: "IN_PROGRESS",
        payherePaymentId,
        dueAt: new Date(Date.now() + order.deliveryDays * 86400_000),
      },
    });
    await addEvent(tx, orderId, actorId, "PAID", note);
    return true;
  });
}

/** Seller accepts a booking-mode request. */
export async function startBooking(tx: Tx, orderId: string, deliveryDays: number) {
  await tx.order.update({
    where: { id: orderId },
    data: { status: "IN_PROGRESS", dueAt: new Date(Date.now() + deliveryDays * 86400_000) },
  });
}

/** Completes an order and, for paid escrow orders, credits the seller's wallet (after clearance). */
export async function completeOrder(orderId: string, actorId: string | null, note: string) {
  const { clearanceDays } = await getSettings();
  return db.$transaction(async (tx) => {
    const order = await tx.order.findUnique({ where: { id: orderId } });
    if (!order || !["DELIVERED", "DISPUTED", "IN_PROGRESS"].includes(order.status)) return false;
    await tx.order.update({ where: { id: orderId }, data: { status: "COMPLETED", completedAt: new Date() } });
    await tx.gig.update({ where: { id: order.gigId }, data: { ordersCount: { increment: 1 } } });
    if (order.mode === "ESCROW" && order.paymentStatus === "PAID") {
      await tx.walletTransaction.create({
        data: {
          userId: order.sellerId,
          type: "ORDER_EARNING",
          amountLkr: order.priceLkr - order.commissionLkr,
          orderId,
          note: `Order #${order.number}`,
          availableAt: new Date(Date.now() + clearanceDays * 86400_000),
        },
      });
    }
    await addEvent(tx, orderId, actorId, "COMPLETED", note);
    return true;
  });
}

/** Orders delivered more than N days ago with no buyer response are completed automatically. */
export async function autoCompleteDeliveredOrders() {
  const cutoff = new Date(Date.now() - AUTO_COMPLETE_DAYS * 86400_000);
  const due = await db.order.findMany({ where: { status: "DELIVERED", deliveredAt: { lt: cutoff } }, select: { id: true } });
  for (const o of due) await completeOrder(o.id, null, `Auto-completed after ${AUTO_COMPLETE_DAYS} days without a response.`);
  return due.length;
}

export async function walletSummary(userId: string) {
  const now = new Date();
  const [available, pending] = await Promise.all([
    db.walletTransaction.aggregate({ where: { userId, availableAt: { lte: now } }, _sum: { amountLkr: true } }),
    db.walletTransaction.aggregate({ where: { userId, availableAt: { gt: now } }, _sum: { amountLkr: true } }),
  ]);
  return { available: available._sum.amountLkr ?? 0, pending: pending._sum.amountLkr ?? 0 };
}

export async function recomputeGigRating(tx: Tx, gigId: string) {
  const agg = await tx.review.aggregate({ where: { gigId }, _avg: { rating: true }, _count: true });
  await tx.gig.update({ where: { id: gigId }, data: { ratingAvg: agg._avg.rating ?? 0, ratingCount: agg._count } });
}
