import { db } from "@/lib/db";
import { lkr, timeAgo } from "@/lib/format";
import { resolveReportAction } from "@/app/actions/admin";

export const metadata = { title: "Admin" };

export default async function AdminHome() {
  const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  const [users, sellers, activeGigs, pendingGigs, pendingVerif, slips, disputes, payouts, revenue, gmv, reports, logs] = await Promise.all([
    db.user.count(), db.user.count({ where: { isSeller: true } }), db.gig.count({ where: { status: "ACTIVE" } }),
    db.gig.count({ where: { status: "PENDING" } }), db.user.count({ where: { verification: "PENDING" } }),
    db.order.count({ where: { paymentStatus: "PENDING_VERIFICATION" } }), db.order.count({ where: { status: "DISPUTED" } }),
    db.withdrawal.count({ where: { status: "REQUESTED" } }),
    db.order.aggregate({ where: { status: "COMPLETED", mode: "ESCROW", completedAt: { gte: monthStart } }, _sum: { commissionLkr: true } }),
    db.order.aggregate({ where: { status: "COMPLETED", completedAt: { gte: monthStart } }, _sum: { priceLkr: true } }),
    db.report.findMany({ where: { resolved: false }, orderBy: { createdAt: "desc" }, take: 20, include: { reporter: { select: { name: true } } } }),
    db.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 15 }),
  ]);
  const stats = [
    ["Users", users], ["Sellers", sellers], ["Active gigs", activeGigs], ["Gigs to review", pendingGigs],
    ["NIC to verify", pendingVerif], ["Slips to verify", slips], ["Open disputes", disputes], ["Payouts pending", payouts],
    ["Order value (month)", lkr(gmv._sum.priceLkr ?? 0)], ["Commission (month)", lkr(revenue._sum.commissionLkr ?? 0)],
  ];
  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold">Admin overview</h1>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {stats.map(([l, v]) => <div key={l as string} className="card p-4"><p className="text-xs text-stone-500">{l}</p><p className="text-xl font-bold">{v}</p></div>)}
      </div>
      <section>
        <h2 className="mb-3 font-semibold">Open reports</h2>
        {reports.length === 0 ? <p className="text-sm text-stone-500">No open reports.</p> : (
          <ul className="card divide-y divide-stone-100 text-sm">
            {reports.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center gap-3 p-3">
                <span className="badge bg-red-50 text-red-700">{r.targetType}</span>
                <a className="text-brand-700" href={r.targetType === "gig" ? `/gigs/${r.targetId}` : `/admin/users?id=${r.targetId}`}>{r.targetId.slice(0, 10)}…</a>
                <span className="flex-1">{r.reason} <span className="text-stone-400">by {r.reporter.name} · {timeAgo(r.createdAt)}</span></span>
                <form action={resolveReportAction}><input type="hidden" name="id" value={r.id} /><button className="btn-secondary">Mark resolved</button></form>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section>
        <h2 className="mb-3 font-semibold">Recent activity (audit log)</h2>
        <ul className="card divide-y divide-stone-100 font-mono text-xs">
          {logs.map((l) => <li key={l.id} className="p-2">{l.createdAt.toISOString().slice(0, 16)} · {l.action} {l.targetType && `· ${l.targetType}:${l.targetId?.slice(0, 10)}`}</li>)}
        </ul>
      </section>
    </div>
  );
}
