import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { db } from "@/lib/db";
import { autoCompleteDeliveredOrders } from "@/lib/orders";

/** Call every hour from a scheduler: GET /api/cron with header "Authorization: Bearer $CRON_SECRET". */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET ?? "";
  const given = req.headers.get("authorization")?.replace(/^Bearer /, "") ?? "";
  if (!secret || given.length !== secret.length || !timingSafeEqual(Buffer.from(given), Buffer.from(secret))) {
    return new NextResponse("unauthorized", { status: 401 });
  }
  const completed = await autoCompleteDeliveredOrders();
  const sessions = await db.session.deleteMany({ where: { expiresAt: { lt: new Date() } } });
  const limits = await db.rateLimit.deleteMany({ where: { resetAt: { lt: new Date() } } });
  return NextResponse.json({ completed, expiredSessions: sessions.count, rateLimits: limits.count });
}
