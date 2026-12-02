import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { formatAmount, verifyNotify } from "@/lib/payhere";
import { markOrderPaid } from "@/lib/orders";
import { audit } from "@/lib/audit";

/** PayHere server-to-server payment notification (notify_url). */
export async function POST(req: Request) {
  const form = await req.formData();
  const p = {
    merchant_id: String(form.get("merchant_id") ?? ""),
    order_id: String(form.get("order_id") ?? ""),
    payment_id: String(form.get("payment_id") ?? ""),
    payhere_amount: String(form.get("payhere_amount") ?? ""),
    payhere_currency: String(form.get("payhere_currency") ?? ""),
    status_code: String(form.get("status_code") ?? ""),
    md5sig: String(form.get("md5sig") ?? ""),
  };

  if (!verifyNotify(p)) {
    await audit(null, "payhere.bad_signature", "order", p.order_id.slice(0, 40));
    return new NextResponse("invalid", { status: 400 });
  }
  const order = await db.order.findUnique({ where: { id: p.order_id } });
  if (!order) return new NextResponse("unknown order", { status: 404 });

  // Never trust the amount from the client side: it must match what we charged.
  if (p.payhere_currency !== "LKR" || p.payhere_amount !== formatAmount(order.priceLkr)) {
    await audit(null, "payhere.amount_mismatch", "order", order.id, p);
    return new NextResponse("amount mismatch", { status: 400 });
  }
  if (p.status_code === "2") {
    await markOrderPaid(order.id, null, `Paid online via PayHere (payment ${p.payment_id}).`, p.payment_id);
  }
  await audit(null, "payhere.notify", "order", order.id, { status: p.status_code, payment: p.payment_id });
  return new NextResponse("ok");
}
