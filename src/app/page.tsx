import Link from "next/link";
import { db } from "@/lib/db";
import { GigCard, gigCardSelect } from "@/components/GigCard";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [categories, topGigs, newGigs, sellerCount] = await Promise.all([
    db.category.findMany({ orderBy: { sortOrder: "asc" } }),
    db.gig.findMany({ where: { status: "ACTIVE" }, orderBy: [{ ratingAvg: "desc" }, { ordersCount: "desc" }], take: 8, select: gigCardSelect }),
    db.gig.findMany({ where: { status: "ACTIVE" }, orderBy: { createdAt: "desc" }, take: 4, select: gigCardSelect }),
    db.user.count({ where: { isSeller: true, status: "ACTIVE" } }),
  ]);

  return (
    <>
      <section className="bg-gradient-to-br from-brand-900 via-brand-700 to-brand-600 text-white">
        <div className="container-page py-16 sm:py-24">
          <p className="mb-3 text-sm font-medium text-accent-400">ශ්‍රී ලාංකීය නිර්මාණකරුවන් · இலங்கை படைப்பாளிகள்</p>
          <h1 className="max-w-2xl text-3xl font-extrabold leading-tight sm:text-5xl">
            Hire Sri Lanka&apos;s best creative freelancers.
          </h1>
          <p className="mt-4 max-w-xl text-brand-100">
            Logos, social media posts, wedding photography, video editing, retouching. Browse real portfolios, pay in rupees and get it done.
          </p>
          <form action="/search" className="mt-8 flex max-w-xl gap-2 rounded-xl bg-white p-1.5">
            <input name="q" placeholder="What do you need? e.g. wedding photographer Kandy" className="flex-1 rounded-lg px-3 text-stone-900 outline-none" aria-label="Search" />
            <button className="btn bg-accent-400 text-stone-900 hover:bg-accent-500">Search</button>
          </form>
          <p className="mt-4 text-sm text-brand-100">{sellerCount}+ creative sellers · Verified with NIC · Pay with card, eZ Cash or bank transfer</p>
        </div>
      </section>

      <section className="container-page mt-10">
        <h2 className="mb-4 text-xl font-bold">Browse by category</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {categories.map((c) => (
            <Link key={c.id} href={`/search?category=${c.slug}`} className="card flex items-center gap-3 p-4 transition hover:border-brand-500 hover:shadow-sm">
              <span className="text-2xl" aria-hidden>{c.icon}</span>
              <span>
                <span className="block text-sm font-semibold">{c.name}</span>
                <span className="block text-xs text-stone-500">{c.nameSi}</span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      {topGigs.length > 0 && (
        <section className="container-page mt-12">
          <div className="mb-4 flex items-end justify-between">
            <h2 className="text-xl font-bold">Top rated services</h2>
            <Link href="/search?sort=rating" className="text-sm text-brand-700">See all →</Link>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {topGigs.map((g) => <GigCard key={g.id} gig={g} />)}
          </div>
        </section>
      )}

      {newGigs.length > 0 && (
        <section className="container-page mt-12">
          <h2 className="mb-4 text-xl font-bold">New on LankaGigs</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {newGigs.map((g) => <GigCard key={g.id} gig={g} />)}
          </div>
        </section>
      )}

      <section className="container-page mt-14">
        <div className="grid gap-4 sm:grid-cols-3">
          {[
            ["1. Find a creator", "Browse portfolios and compare packages with clear prices in rupees."],
            ["2. Order safely", "Share your brief. Payments are held by LankaGigs until you approve the work."],
            ["3. Get it delivered", "Request revisions, approve, and leave a review for the community."],
          ].map(([t, d]) => (
            <div key={t} className="card p-5">
              <h3 className="font-semibold">{t}</h3>
              <p className="mt-1 text-sm text-stone-600">{d}</p>
            </div>
          ))}
        </div>
        <div className="mt-8 flex flex-col items-start justify-between gap-4 rounded-2xl bg-maroon-700 p-8 text-white sm:flex-row sm:items-center">
          <div>
            <h2 className="text-2xl font-bold">Are you a designer, editor or photographer?</h2>
            <p className="mt-1 text-white/80">Build your portfolio, get discovered and earn from clients across Sri Lanka.</p>
          </div>
          <Link href="/register?seller=1" className="btn bg-accent-400 text-stone-900 hover:bg-accent-500">Start selling</Link>
        </div>
      </section>
    </>
  );
}
