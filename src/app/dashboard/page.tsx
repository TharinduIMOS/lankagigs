import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { lkr } from "@/lib/format";
import { walletSummary } from "@/lib/orders";
import { StatusBadge } from "@/components/StatusBadge";

export const metadata = { title: "Dashboard" };

export default async function Dashboard() {
  const user = await requireUser();
  const [buying, selling, gigCount, portfolioCount, wallet] = await Promise.all([
    db.order.findMany({ where: { buyerId: user.id }, orderBy: { updatedAt: "desc" }, take: 5, include: { gig: { select: { title: true } } } }),
    db.order.findMany({ where: { sellerId: user.id, status: { in: ["PENDING", "IN_PROGRESS", "DELIVERED", "DISPUTED"] } }, orderBy: { dueAt: "asc" }, include: { gig: { select: { title: true } }, buyer: { select: { name: true } } } }),
    db.gig.count({ where: { sellerId: user.id } }),
    db.portfolioItem.count({ where: { userId: user.id } }),
    walletSummary(user.id),
  ]);

  const checklist = user.isSeller
    ? [
        [Boolean(user.avatarKey && user.bio && user.district), "Complete your profile (photo, bio, district)", "/dashboard/profile"],
        [portfolioCount >= 3, "Add at least 3 portfolio items", "/dashboard/portfolio"],
        [user.verification === "VERIFIED" || user.verification === "PENDING", "Verify your identity with your NIC", "/dashboard/verification"],
        [gigCount > 0, "Create your first gig", "/dashboard/gigs/new"],
      ] as const
    : [];
  const todo = checklist.filter(([doneItem]) => !doneItem);

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold">Hi {user.name.split(" ")[0]} 👋</h1>

      {todo.length > 0 && (
        <div className="card p-5">
          <h2 className="font-semibold">Get ready to sell</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {checklist.map(([ok, label, href]) => (
              <li key={href}>
                <Link href={href} className={ok ? "text-stone-400 line-through" : "text-brand-700"}>{ok ? "✔" : "○"} {label}</Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      {user.isSeller && (
        <div className="grid gap-4 sm:grid-cols-3">
          <Stat label="Active orders" value={String(selling.length)} />
          <Stat label="Available balance" value={lkr(wallet.available)} />
          <Stat label="Pending clearance" value={lkr(wallet.pending)} />
        </div>
      )}

      {user.isSeller && (
        <section>
          <h2 className="mb-3 font-semibold">Orders to work on</h2>
          <OrderList orders={selling.map((o) => ({ ...o, who: o.buyer.name }))} empty="No active orders right now." />
        </section>
      )}

      <section>
        <h2 className="mb-3 font-semibold">Your purchases</h2>
        <OrderList orders={buying.map((o) => ({ ...o, who: "" }))} empty="You haven't ordered anything yet." />
        <Link href="/search" className="mt-3 inline-block text-sm text-brand-700">Browse services →</Link>
      </section>

      {!user.isSeller && (
        <div className="card flex flex-col items-start gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm">Are you a designer, editor or photographer? Start selling on LankaGigs.</p>
          <Link href="/dashboard/profile?becomeSeller=1" className="btn-primary">Become a seller</Link>
        </div>
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="card p-4">
      <p className="text-xs text-stone-500">{label}</p>
      <p className="mt-1 text-xl font-bold">{value}</p>
    </div>
  );
}

function OrderList({ orders, empty }: { orders: { id: string; number: number; status: string; priceLkr: number; dueAt: Date | null; gig: { title: string }; who: string }[]; empty: string }) {
  if (!orders.length) return <p className="text-sm text-stone-500">{empty}</p>;
  return (
    <ul className="card divide-y divide-stone-100">
      {orders.map((o) => (
        <li key={o.id}>
          <Link href={`/orders/${o.id}`} className="flex flex-wrap items-center gap-3 p-3 text-sm hover:bg-stone-50">
            <span className="text-stone-400">#{o.number}</span>
            <span className="min-w-0 flex-1 truncate">{o.gig.title}{o.who && <span className="text-stone-500"> · {o.who}</span>}</span>
            {o.dueAt && o.status === "IN_PROGRESS" && <span className="text-xs text-stone-500">Due {o.dueAt.toLocaleDateString("en-LK")}</span>}
            <span className="font-medium">{lkr(o.priceLkr)}</span>
            <StatusBadge status={o.status} />
          </Link>
        </li>
      ))}
    </ul>
  );
}
