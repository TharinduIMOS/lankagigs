import Link from "next/link";
import { db } from "@/lib/db";
import { requireSeller } from "@/lib/auth";
import { lkr, mediaUrl } from "@/lib/format";
import { getSettings } from "@/lib/settings";
import { deleteGigAction, toggleGigPauseAction } from "@/app/actions/gigs";
import { StatusBadge } from "@/components/StatusBadge";

export const metadata = { title: "My gigs" };

export default async function MyGigs({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  const user = await requireSeller();
  const [gigs, settings, sp] = await Promise.all([
    db.gig.findMany({ where: { sellerId: user.id }, orderBy: { createdAt: "desc" }, include: { packages: true } }),
    getSettings(),
    searchParams,
  ]);
  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-2xl font-bold">My gigs</h1>
        <Link href="/dashboard/gigs/new" className="btn-primary">+ New gig</Link>
      </div>
      {sp.saved && (
        <p className="mb-4 rounded-lg bg-brand-50 p-3 text-sm text-brand-700">
          Gig saved.{settings.requireGigApproval && " It will be visible after a quick review by our team."}
        </p>
      )}
      {gigs.length === 0 ? (
        <div className="card p-8 text-center text-sm text-stone-500">You don&apos;t have any gigs yet.</div>
      ) : (
        <ul className="space-y-3">
          {gigs.map((g) => (
            <li key={g.id} className="card flex flex-wrap items-center gap-4 p-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {g.coverKey && <img src={mediaUrl(g.coverKey)!} alt="" className="h-16 w-24 rounded-lg object-cover" />}
              <div className="min-w-0 flex-1">
                <Link href={`/gigs/${g.id}`} className="font-medium hover:text-brand-700">{g.title}</Link>
                <p className="text-xs text-stone-500">From {lkr(Math.min(...g.packages.map((p) => p.priceLkr)))} · {g.ordersCount} orders</p>
                {g.status === "REJECTED" && g.adminNote && <p className="text-xs text-red-600">Admin: {g.adminNote}</p>}
              </div>
              <StatusBadge status={g.status} />
              <div className="flex gap-2">
                <Link href={`/dashboard/gigs/${g.id}/edit`} className="btn-secondary">Edit</Link>
                {(g.status === "ACTIVE" || g.status === "PAUSED") && (
                  <form action={toggleGigPauseAction}><input type="hidden" name="id" value={g.id} /><button className="btn-secondary">{g.status === "ACTIVE" ? "Pause" : "Activate"}</button></form>
                )}
                <form action={deleteGigAction}><input type="hidden" name="id" value={g.id} /><button className="btn-secondary text-red-600">Delete</button></form>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
