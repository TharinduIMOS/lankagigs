import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { DISTRICTS } from "@/lib/constants";
import { GigCard, gigCardSelect } from "@/components/GigCard";

export const metadata = { title: "Browse services" };

type Params = { q?: string; category?: string; district?: string; min?: string; max?: string; sort?: string; verified?: string; page?: string };
const PAGE_SIZE = 24;

export default async function SearchPage({ searchParams }: { searchParams: Promise<Params> }) {
  const p = await searchParams;
  const q = (p.q ?? "").trim().slice(0, 100);
  const page = Math.max(1, Number(p.page) || 1);
  const min = Number(p.min) || undefined;
  const max = Number(p.max) || undefined;

  const where: Prisma.GigWhereInput = {
    status: "ACTIVE",
    seller: { status: "ACTIVE", ...(p.verified === "1" ? { verification: "VERIFIED" } : {}) },
    ...(p.category ? { category: { slug: p.category } } : {}),
    ...(p.district ? { OR: [{ serviceArea: { has: p.district } }, { seller: { district: p.district } }] } : {}),
    ...(min || max ? { packages: { some: { tier: "BASIC", priceLkr: { gte: min, lte: max } } } } : {}),
    ...(q
      ? {
          AND: [
            {
              OR: [
                { title: { contains: q, mode: "insensitive" } },
                { description: { contains: q, mode: "insensitive" } },
                { tags: { hasSome: q.toLowerCase().split(/\s+/) } },
                { seller: { name: { contains: q, mode: "insensitive" } } },
              ],
            },
          ],
        }
      : {}),
  };
  const orderBy: Prisma.GigOrderByWithRelationInput[] =
    p.sort === "new" ? [{ createdAt: "desc" }] : p.sort === "rating" ? [{ ratingAvg: "desc" }, { ratingCount: "desc" }] : [{ ordersCount: "desc" }, { ratingAvg: "desc" }];

  const [categories, gigs, total] = await Promise.all([
    db.category.findMany({ orderBy: { sortOrder: "asc" } }),
    db.gig.findMany({ where, orderBy, take: PAGE_SIZE, skip: (page - 1) * PAGE_SIZE, select: gigCardSelect }),
    db.gig.count({ where }),
  ]);
  const pages = Math.ceil(total / PAGE_SIZE);
  const qs = (over: Partial<Params>) => "/search?" + new URLSearchParams(Object.entries({ ...p, ...over }).filter(([, v]) => v) as [string, string][]).toString();

  return (
    <div className="container-page py-8">
      <form className="card mb-6 grid gap-3 p-4 sm:grid-cols-6">
        <input name="q" defaultValue={q} placeholder="Search…" className="input sm:col-span-2" aria-label="Search" />
        <select name="category" defaultValue={p.category ?? ""} className="input" aria-label="Category">
          <option value="">All categories</option>
          {categories.map((c) => <option key={c.id} value={c.slug}>{c.name}</option>)}
        </select>
        <select name="district" defaultValue={p.district ?? ""} className="input" aria-label="District">
          <option value="">All districts</option>
          {DISTRICTS.map((d) => <option key={d}>{d}</option>)}
        </select>
        <div className="flex gap-2">
          <input name="min" type="number" min={0} placeholder="Min Rs." defaultValue={p.min} className="input" aria-label="Minimum price" />
          <input name="max" type="number" min={0} placeholder="Max Rs." defaultValue={p.max} className="input" aria-label="Maximum price" />
        </div>
        <select name="sort" defaultValue={p.sort ?? ""} className="input" aria-label="Sort">
          <option value="">Most popular</option>
          <option value="rating">Highest rated</option>
          <option value="new">Newest</option>
        </select>
        <label className="flex items-center gap-2 text-sm sm:col-span-4">
          <input type="checkbox" name="verified" value="1" defaultChecked={p.verified === "1"} /> Verified sellers only
        </label>
        <button className="btn-primary sm:col-span-2">Apply filters</button>
      </form>

      <p className="mb-4 text-sm text-stone-500">{total} service{total === 1 ? "" : "s"} found</p>
      {gigs.length ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {gigs.map((g) => <GigCard key={g.id} gig={g} />)}
        </div>
      ) : (
        <div className="card p-10 text-center text-stone-500">No services match your search yet. Try another keyword or district.</div>
      )}
      {pages > 1 && (
        <nav className="mt-8 flex justify-center gap-2">
          {page > 1 && <Link className="btn-secondary" href={qs({ page: String(page - 1) })}>← Prev</Link>}
          <span className="px-3 py-2 text-sm">Page {page} of {pages}</span>
          {page < pages && <Link className="btn-secondary" href={qs({ page: String(page + 1) })}>Next →</Link>}
        </nav>
      )}
    </div>
  );
}
