import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { lkr } from "@/lib/format";
import { StatusBadge } from "@/components/StatusBadge";

export const metadata = { title: "Orders" };

export default async function OrdersPage({ searchParams }: { searchParams: Promise<{ as?: string }> }) {
  const user = await requireUser();
  const as = (await searchParams).as === "seller" && user.isSeller ? "seller" : "buyer";
  const orders = await db.order.findMany({
    where: as === "seller" ? { sellerId: user.id } : { buyerId: user.id },
    orderBy: { updatedAt: "desc" },
    take: 100,
    include: { gig: { select: { title: true } }, buyer: { select: { name: true } }, seller: { select: { name: true } } },
  });
  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold">Orders</h1>
      {user.isSeller && (
        <div className="mb-4 flex gap-2">
          <Link href="/dashboard/orders" className={as === "buyer" ? "btn-primary" : "btn-secondary"}>Buying</Link>
          <Link href="/dashboard/orders?as=seller" className={as === "seller" ? "btn-primary" : "btn-secondary"}>Selling</Link>
        </div>
      )}
      {orders.length === 0 ? (
        <p className="text-sm text-stone-500">No orders yet.</p>
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-stone-50 text-xs uppercase text-stone-500">
              <tr><th className="p-3">#</th><th className="p-3">Service</th><th className="p-3">{as === "seller" ? "Buyer" : "Seller"}</th><th className="p-3">Price</th><th className="p-3">Status</th><th className="p-3">Payment</th></tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {orders.map((o) => (
                <tr key={o.id} className="hover:bg-stone-50">
                  <td className="p-3"><Link href={`/orders/${o.id}`} className="text-brand-700">#{o.number}</Link></td>
                  <td className="max-w-xs truncate p-3"><Link href={`/orders/${o.id}`}>{o.gig.title}</Link></td>
                  <td className="p-3">{as === "seller" ? o.buyer.name : o.seller.name}</td>
                  <td className="p-3">{lkr(o.priceLkr)}</td>
                  <td className="p-3"><StatusBadge status={o.status} /></td>
                  <td className="p-3">{o.mode === "BOOKING" ? <span className="text-xs text-stone-500">Booking</span> : <StatusBadge status={o.paymentStatus} />}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
