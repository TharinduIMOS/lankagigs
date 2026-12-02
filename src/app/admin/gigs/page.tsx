import Link from "next/link";
import { db } from "@/lib/db";
import { lkr, mediaUrl } from "@/lib/format";
import { reviewGigAction } from "@/app/actions/admin";

export const metadata = { title: "Gig approval" };

export default async function AdminGigs() {
  const gigs = await db.gig.findMany({ where: { status: "PENDING" }, orderBy: { updatedAt: "asc" }, include: { seller: true, category: true, packages: true } });
  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold">Gigs waiting for approval</h1>
      {gigs.length === 0 && <p className="text-sm text-stone-500">Nothing to review.</p>}
      <div className="space-y-4">
        {gigs.map((g) => (
          <div key={g.id} className="card flex flex-col gap-4 p-4 sm:flex-row">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {g.coverKey && <img src={mediaUrl(g.coverKey)!} alt="" className="h-32 w-48 rounded-lg object-cover" />}
            <div className="flex-1 text-sm">
              <Link href={`/gigs/${g.id}`} className="font-semibold text-brand-700">{g.title}</Link>
              <p className="text-stone-500">{g.category.name} · by @{g.seller.username} · {g.packages.map((p) => lkr(p.priceLkr)).join(" / ")}</p>
              <p className="mt-2 line-clamp-3 text-stone-700">{g.description}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <form action={reviewGigAction}>
                  <input type="hidden" name="id" value={g.id} />
                  <input type="hidden" name="decision" value="approve" />
                  <button className="btn-primary">Approve</button>
                </form>
                <form action={reviewGigAction} className="flex flex-wrap gap-2">
                  <input type="hidden" name="id" value={g.id} />
                  <input type="hidden" name="decision" value="reject" />
                  <input name="note" placeholder="Reason if rejecting" className="input max-w-xs" />
                  <button className="btn-secondary text-red-600">Reject</button>
                </form>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
