import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { lkr, mediaUrl, timeAgo } from "@/lib/format";
import { getSettings } from "@/lib/settings";
import { MAX_FILE_MB } from "@/lib/constants";
import { checkoutHash, formatAmount, payhereCheckoutUrl, payhereConfigured } from "@/lib/payhere";
import {
  acceptDeliveryAction, addOrderNoteAction, cancelOrderAction, deliverAction, leaveReviewAction,
  openDisputeAction, replyToReviewAction, requestRevisionAction, respondToBookingAction, uploadBankSlipAction,
} from "@/app/actions/orders";
import { ActionForm } from "@/components/ActionForm";
import { SubmitButton } from "@/components/SubmitButton";
import { StatusBadge } from "@/components/StatusBadge";
import { Avatar } from "@/components/Avatar";

export const metadata = { title: "Order" };

const EVENT_LABELS: Record<string, string> = {
  CREATED: "placed the order", PAID: "Payment confirmed", SLIP_UPLOADED: "uploaded a payment slip", SLIP_REJECTED: "Payment slip rejected",
  ACCEPTED: "accepted the order", DECLINED: "declined the order", DELIVERED: "delivered the order", REVISION: "requested a revision",
  COMPLETED: "Order completed", CANCELLED: "cancelled the order", DISPUTE: "opened a dispute", REFUNDED: "Order refunded", NOTE: "",
};

export default async function OrderDetail({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const order = await db.order.findUnique({
    where: { id: (await params).id },
    include: {
      gig: { select: { id: true, title: true } },
      package: true,
      buyer: { select: { id: true, name: true, username: true, avatarKey: true, email: true, phone: true } },
      seller: { select: { id: true, name: true, username: true, avatarKey: true } },
      events: { orderBy: { createdAt: "asc" } },
      review: true,
    },
  });
  if (!order) notFound();
  const isBuyer = order.buyerId === user.id;
  const isSeller = order.sellerId === user.id;
  if (!isBuyer && !isSeller && user.role !== "ADMIN") notFound();

  const names: Record<string, string> = { [order.buyerId]: order.buyer.name, [order.sellerId]: order.seller.name };
  const settings = await getSettings();
  const needsPayment = isBuyer && order.mode === "ESCROW" && order.status === "PENDING" && order.paymentStatus !== "PAID";
  const appUrl = process.env.APP_URL ?? "http://localhost:3000";

  return (
    <div className="container-page grid gap-6 py-8 lg:grid-cols-[1fr_320px]">
      <div className="min-w-0 space-y-6">
        <div>
          <p className="text-sm text-stone-500">Order #{order.number}</p>
          <h1 className="text-2xl font-bold"><Link href={`/gigs/${order.gig.id}`}>{order.gig.title}</Link></h1>
          <div className="mt-2 flex flex-wrap gap-2"><StatusBadge status={order.status} />{order.mode === "ESCROW" && <StatusBadge status={order.paymentStatus} />}</div>
        </div>

        {needsPayment && (
          <section className="card space-y-4 border-brand-500 p-5">
            <h2 className="text-lg font-semibold">Complete your payment: {lkr(order.priceLkr)}</h2>
            {order.paymentStatus === "PENDING_VERIFICATION" ? (
              <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">We received your bank slip and are verifying it. The seller starts once it&apos;s confirmed.</p>
            ) : (
              <>
                {payhereConfigured() && (
                  <form method="post" action={payhereCheckoutUrl()}>
                    {Object.entries({
                      merchant_id: process.env.PAYHERE_MERCHANT_ID!,
                      return_url: `${appUrl}/orders/${order.id}`,
                      cancel_url: `${appUrl}/orders/${order.id}`,
                      notify_url: `${appUrl}/api/payhere/notify`,
                      order_id: order.id,
                      items: `LankaGigs order #${order.number}`,
                      currency: "LKR",
                      amount: formatAmount(order.priceLkr),
                      first_name: order.buyer.name.split(" ")[0],
                      last_name: order.buyer.name.split(" ").slice(1).join(" ") || "-",
                      email: order.buyer.email,
                      phone: order.buyer.phone ?? "",
                      address: "-",
                      city: "-",
                      country: "Sri Lanka",
                      hash: checkoutHash(order.id, order.priceLkr),
                    }).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
                    <button className="btn-primary w-full">Pay online with PayHere (Visa, Master, eZ Cash, Genie)</button>
                  </form>
                )}
                <details className="rounded-lg border border-stone-200 p-3" open={!payhereConfigured()}>
                  <summary className="cursor-pointer text-sm font-medium">Pay by bank transfer</summary>
                  <pre className="mt-3 whitespace-pre-wrap rounded-lg bg-stone-50 p-3 font-sans text-sm">{settings.bankDetails}</pre>
                  <p className="mt-2 text-xs text-stone-500">Use <b>LG{order.number}</b> as the reference, then upload a photo of the slip.</p>
                  <ActionForm action={uploadBankSlipAction} className="mt-3 space-y-2">
                    <input type="hidden" name="orderId" value={order.id} />
                    <input name="slip" type="file" accept="image/*" required className="text-sm" aria-label="Bank slip" />
                    <SubmitButton className="btn-secondary">Upload slip</SubmitButton>
                  </ActionForm>
                </details>
              </>
            )}
          </section>
        )}

        {isSeller && order.mode === "BOOKING" && order.status === "PENDING" && (
          <section className="card flex flex-wrap items-center justify-between gap-3 p-5">
            <p className="text-sm">New booking request. Accept to start the timer ({order.deliveryDays} days).</p>
            <div className="flex gap-2">
              {(["accept", "decline"] as const).map((d) => (
                <form key={d} action={respondToBookingAction}>
                  <input type="hidden" name="orderId" value={order.id} />
                  <input type="hidden" name="decision" value={d} />
                  <SubmitButton className={d === "accept" ? "btn-primary" : "btn-secondary"}>{d === "accept" ? "Accept" : "Decline"}</SubmitButton>
                </form>
              ))}
            </div>
          </section>
        )}
        {isSeller && order.mode === "ESCROW" && order.status === "PENDING" && (
          <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">Waiting for the buyer&apos;s payment. Don&apos;t start work until the payment is confirmed.</p>
        )}

        {isSeller && order.status === "IN_PROGRESS" && (
          <section className="card p-5">
            <h2 className="mb-3 font-semibold">Deliver your work</h2>
            <ActionForm action={deliverAction} className="space-y-3" resetOnSuccess>
              <input type="hidden" name="orderId" value={order.id} />
              <textarea name="message" required rows={3} className="input" placeholder="Message to the buyer" aria-label="Delivery message" />
              <input name="files" type="file" multiple className="text-sm" aria-label="Delivery files" />
              <p className="text-xs text-stone-500">Max {MAX_FILE_MB} MB per file. For large videos, share a Google Drive link in the message.</p>
              <SubmitButton>Deliver now</SubmitButton>
            </ActionForm>
          </section>
        )}

        {isBuyer && order.status === "DELIVERED" && (
          <section className="card space-y-4 p-5">
            <h2 className="font-semibold">Your delivery is ready 🎉</h2>
            <p className="text-sm text-stone-600">Approve it, or request changes ({order.revisionsLeft} revision{order.revisionsLeft === 1 ? "" : "s"} left). It auto-completes after 3 days.</p>
            <form action={acceptDeliveryAction}>
              <input type="hidden" name="orderId" value={order.id} />
              <SubmitButton>Approve &amp; complete</SubmitButton>
            </form>
            {order.revisionsLeft > 0 && (
              <ActionForm action={requestRevisionAction} className="space-y-2">
                <input type="hidden" name="orderId" value={order.id} />
                <textarea name="message" required rows={3} className="input" placeholder="What should be changed?" aria-label="Revision request" />
                <SubmitButton className="btn-secondary">Request revision</SubmitButton>
              </ActionForm>
            )}
          </section>
        )}

        {isBuyer && order.status === "COMPLETED" && !order.review && (
          <section className="card p-5">
            <h2 className="mb-3 font-semibold">Leave a review</h2>
            <ActionForm action={leaveReviewAction} className="space-y-3">
              <input type="hidden" name="orderId" value={order.id} />
              <select name="rating" required defaultValue="" className="input max-w-48" aria-label="Rating">
                <option value="" disabled>Rate the seller…</option>
                {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{"★".repeat(n)} ({n})</option>)}
              </select>
              <textarea name="comment" required rows={3} className="input" placeholder="How was your experience?" aria-label="Review" />
              <SubmitButton>Submit review</SubmitButton>
            </ActionForm>
          </section>
        )}
        {order.review && (
          <section className="card p-5 text-sm">
            <p><span className="text-accent-500">{"★".repeat(order.review.rating)}</span> {order.review.comment}</p>
            {order.review.reply && <p className="mt-2 border-l-2 border-brand-500 pl-3 text-stone-600">{order.review.reply}</p>}
            {isSeller && !order.review.reply && (
              <form action={replyToReviewAction} className="mt-3 flex gap-2">
                <input type="hidden" name="reviewId" value={order.review.id} />
                <input name="reply" required maxLength={600} className="input" placeholder="Reply publicly" aria-label="Reply" />
                <SubmitButton className="btn-secondary">Reply</SubmitButton>
              </form>
            )}
          </section>
        )}

        <section>
          <h2 className="mb-3 font-semibold">Activity</h2>
          <ol className="space-y-3">
            {order.events.map((e) => (
              <li key={e.id} className="card p-4 text-sm">
                <p className="text-stone-500">
                  <b className="text-stone-800">{e.actorId ? (names[e.actorId] ?? "LankaGigs") : "LankaGigs"}</b> {EVENT_LABELS[e.type] ?? e.type.toLowerCase()} · {timeAgo(e.createdAt)}
                </p>
                {e.message && <p className="mt-1 whitespace-pre-line">{e.message}</p>}
                {e.fileKeys.length > 0 && (
                  <ul className="mt-2 flex flex-wrap gap-2">
                    {e.fileKeys.map((k, i) => (
                      <li key={k}><a href={mediaUrl(k)!} target="_blank" rel="noopener" className="badge bg-stone-100 text-stone-700 hover:bg-stone-200">📎 File {i + 1} ({k.split(".").pop()})</a></li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ol>
          {(isBuyer || isSeller) && !["COMPLETED", "CANCELLED"].includes(order.status) && (
            <ActionForm action={addOrderNoteAction} className="card mt-4 space-y-2 p-4" resetOnSuccess>
              <input type="hidden" name="orderId" value={order.id} />
              <textarea name="message" rows={2} className="input" placeholder="Write a message about this order…" aria-label="Message" />
              <div className="flex items-center justify-between gap-2">
                <input name="files" type="file" multiple className="text-sm" aria-label="Attach files" />
                <SubmitButton className="btn-secondary">Send</SubmitButton>
              </div>
            </ActionForm>
          )}
        </section>
      </div>

      <aside className="space-y-4 lg:sticky lg:top-20 lg:self-start">
        <div className="card space-y-2 p-5 text-sm">
          <p className="flex justify-between"><span className="text-stone-500">Package</span><b>{order.package.name}</b></p>
          <p className="flex justify-between"><span className="text-stone-500">Price</span><b>{lkr(order.priceLkr)}</b></p>
          {isSeller && order.mode === "ESCROW" && <p className="flex justify-between"><span className="text-stone-500">You earn</span><b>{lkr(order.priceLkr - order.commissionLkr)}</b></p>}
          <p className="flex justify-between"><span className="text-stone-500">Delivery</span><span>{order.deliveryDays} days</span></p>
          {order.dueAt && order.status === "IN_PROGRESS" && <p className="flex justify-between"><span className="text-stone-500">Due</span><span>{order.dueAt.toLocaleString("en-LK")}</span></p>}
          <p className="flex justify-between"><span className="text-stone-500">Type</span><span>{order.mode === "ESCROW" ? "Secure payment" : "Booking"}</span></p>
        </div>
        <div className="card space-y-3 p-5 text-sm">
          {[["Buyer", order.buyer], ["Seller", order.seller]].map(([label, p]) => {
            const person = p as { name: string; username: string; avatarKey: string | null };
            return (
              <Link key={label as string} href={`/@${person.username}`} className="flex items-center gap-2">
                <Avatar name={person.name} avatarKey={person.avatarKey} size={28} />
                <span><span className="block text-xs text-stone-500">{label as string}</span>{person.name}</span>
              </Link>
            );
          })}
        </div>
        {isBuyer && order.status === "PENDING" && order.paymentStatus !== "PAID" && (
          <form action={cancelOrderAction}>
            <input type="hidden" name="orderId" value={order.id} />
            <button className="btn-secondary w-full text-red-600">Cancel order</button>
          </form>
        )}
        {(isBuyer || isSeller) && ["IN_PROGRESS", "DELIVERED"].includes(order.status) && (
          <details className="card p-4 text-sm">
            <summary className="cursor-pointer text-red-600">Problem with this order?</summary>
            <ActionForm action={openDisputeAction} className="mt-3 space-y-2">
              <input type="hidden" name="orderId" value={order.id} />
              <textarea name="reason" required minLength={20} rows={3} className="input" placeholder="Explain the problem. Try talking to the other party first." aria-label="Dispute reason" />
              <SubmitButton className="btn-danger">Open dispute</SubmitButton>
            </ActionForm>
          </details>
        )}
      </aside>
    </div>
  );
}
