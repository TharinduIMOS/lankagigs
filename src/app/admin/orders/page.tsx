import Link from "next/link";
import { db } from "@/lib/db";
import { lkr, mediaUrl } from "@/lib/format";
import { resolveDisputeAction, verifySlipAction } from "@/app/actions/admin";
import { StatusBadge } from "@/components/StatusBadge";

export const metadata = { title: "Payments & disputes" };

export default async function AdminOrders() {
  const [slips, disputes, recent] = await Promise.all([
    db.order.findMany({ where: { paymentStatus: "PENDING_VERIFICATION" }, orderBy: { updatedAt: "asc" }, include: { buyer: true } }),
    db.order.findMany({ where: { status: "DISPUTED" }, orderBy: { updatedAt: "asc" }, include: { buyer: true, seller: true, events: { where: { type: "DISPUTE" }, orderBy: { createdAt: "desc" }, take: 1 } } }),
    db.order.findMany({ orderBy: { createdAt: "desc" }, take: 30, include: { buyer: true, seller: true } }),
  ]);
  return (
    <div className="space-y-10">
      <section>
        <h1 className="mb-4 text-2xl font-bold">Bank slips to verify</h1>
        {slips.length === 0 && <p className="text-sm text-stone-500">None.</p>}
        <div className="space-y-3">
          {slips.map((o) => (
            <div key={o.id} className="card flex flex-col gap-4 p-4 sm:flex-row">
              {o.bankSlipKey && (
                <a href={mediaUrl(o.bankSlipKey)!} target="_blank" rel="noopener">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={mediaUrl(o.bankSlipKey)!} alt="Bank slip" className="h-40 w-40 rounded-lg object-cover" />
                </a>
              )}
              <div className="text-sm">
                <p><Link href={`/orders/${o.id}`} className="font-semibold text-brand-700">Order #{o.number}</Link> · ref <b>LG{o.number}</b></p>
                <p>Amount: <b>{lkr(o.priceLkr)}</b> · Buyer: {o.buyer.name} ({o.buyer.phone})</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <form action={verifySlipAction}>
                    <input type="hidden" name="id" value={o.id} />
                    <input type="hidden" name="decision" value="approve" />
                    <button className="btn-primary">Payment received</button>
                  </form>
                  <form action={verifySlipAction} className="flex flex-wrap gap-2">
                    <input type="hidden" name="id" value={o.id} />
                    <input type="hidden" name="decision" value="reject" />
                    <input name="note" placeholder="Reason if rejecting" className="input max-w-xs" />
                    <button className="btn-secondary text-red-600">Reject</button>
                  </form>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2 className="mb-4 text-xl font-bold">Open disputes</h2>
        {disputes.length === 0 && <p className="text-sm text-stone-500">None.</p>}
        <div className="space-y-3">
          {disputes.map((o) => (
            <div key={o.id} className="card p-4 text-sm">
              <p><Link href={`/orders/${o.id}`} className="font-semibold text-brand-700">Order #{o.number}</Link> · {lkr(o.priceLkr)} · {o.buyer.name} ⇄ {o.seller.name} · {o.mode}</p>
              <p className="mt-1 text-stone-700">{o.events[0]?.message}</p>
              <form action={resolveDisputeAction} className="mt-3 flex flex-wrap gap-2">
                <input type="hidden" name="id" value={o.id} />
                <input name="note" placeholder="Decision note (shown to both)" className="input max-w-sm" />
                <select name="decision" required defaultValue="" className="input max-w-48" aria-label="Decision">
                  <option value="" disabled>Decision…</option>
                  <option value="release">Release to seller</option>
                  <option value="refund">Refund buyer</option>
                </select>
                <button className="btn-primary">Resolve</button>
              </form>
              {o.paymentStatus === "PAID" && <p className="mt-2 text-xs text-stone-500">Refunds: send the money back via PayHere merchant portal or bank transfer, then click &quot;Refund buyer&quot;.</p>}
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2 className="mb-4 text-xl font-bold">Recent orders</h2>
        <ul className="card divide-y divide-stone-100 text-sm">
          {recent.map((o) => (
            <li key={o.id} className="flex flex-wrap items-center gap-3 p-3">
              <Link href={`/orders/${o.id}`} className="text-brand-700">#{o.number}</Link>
              <span className="flex-1">{o.buyer.name} → {o.seller.name}</span>
              <span>{lkr(o.priceLkr)}</span>
              <StatusBadge status={o.status} />
              {o.mode === "ESCROW" && <StatusBadge status={o.paymentStatus} />}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
