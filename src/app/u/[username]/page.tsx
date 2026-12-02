import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { mediaUrl, timeAgo } from "@/lib/format";
import { startConversationAction } from "@/app/actions/messages";
import { Avatar } from "@/components/Avatar";
import { GigCard, gigCardSelect } from "@/components/GigCard";
import { PortfolioGrid } from "@/components/PortfolioGrid";
import { VerifiedBadge } from "@/components/VerifiedBadge";
import { ReportButton } from "@/components/ReportButton";
import Link from "next/link";

async function load(username: string) {
  return db.user.findUnique({
    where: { username: username.toLowerCase() },
    select: {
      id: true, name: true, username: true, headline: true, bio: true, district: true, languages: true, skills: true,
      avatarKey: true, verification: true, createdAt: true, status: true, isSeller: true,
    },
  });
}

export async function generateMetadata({ params }: { params: Promise<{ username: string }> }): Promise<Metadata> {
  const u = await load((await params).username);
  if (!u || u.status !== "ACTIVE") return {};
  return {
    title: `${u.name} (@${u.username})`,
    description: u.headline ?? u.bio?.slice(0, 155) ?? `${u.name} on LankaGigs`,
    openGraph: { images: u.avatarKey ? [mediaUrl(u.avatarKey)!] : [] },
  };
}

export default async function ProfilePage({ params }: { params: Promise<{ username: string }> }) {
  const u = await load((await params).username);
  if (!u || u.status !== "ACTIVE") notFound();
  const [me, portfolio, gigs, reviews, stats] = await Promise.all([
    getCurrentUser(),
    db.portfolioItem.findMany({ where: { userId: u.id }, orderBy: { createdAt: "desc" }, include: { category: { select: { name: true } } } }),
    db.gig.findMany({ where: { sellerId: u.id, status: "ACTIVE" }, select: gigCardSelect }),
    db.review.findMany({ where: { sellerId: u.id }, orderBy: { createdAt: "desc" }, take: 10, include: { buyer: { select: { name: true } } } }),
    db.review.aggregate({ where: { sellerId: u.id }, _avg: { rating: true }, _count: true }),
  ]);
  const completed = await db.order.count({ where: { sellerId: u.id, status: "COMPLETED" } });

  return (
    <div className="container-page py-8">
      <div className="card flex flex-col gap-6 p-6 sm:flex-row sm:items-center">
        <Avatar name={u.name} avatarKey={u.avatarKey} size={96} />
        <div className="flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold">{u.name}</h1>
            {u.verification === "VERIFIED" && <VerifiedBadge />}
          </div>
          <p className="text-sm text-stone-500">@{u.username}</p>
          {u.headline && <p className="mt-1 text-stone-700">{u.headline}</p>}
          <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-stone-600">
            {u.district && <span>📍 {u.district}</span>}
            {u.languages.length > 0 && <span>🗣 {u.languages.join(", ")}</span>}
            <span>⭐ {stats._count ? `${(stats._avg.rating ?? 0).toFixed(1)} (${stats._count})` : "New"}</span>
            <span>✅ {completed} orders</span>
            <span>Joined {u.createdAt.toLocaleDateString("en-LK", { month: "short", year: "numeric" })}</span>
          </p>
        </div>
        {me?.id === u.id ? (
          <Link href="/dashboard/profile" className="btn-secondary">Edit profile</Link>
        ) : me ? (
          <form action={startConversationAction}>
            <input type="hidden" name="userId" value={u.id} />
            <button className="btn-primary">💬 Contact</button>
          </form>
        ) : (
          <Link href={`/login?next=/@${u.username}`} className="btn-primary">Log in to contact</Link>
        )}
      </div>

      {(u.bio || u.skills.length > 0) && (
        <section className="mt-8 grid gap-6 md:grid-cols-[2fr_1fr]">
          {u.bio && <div><h2 className="mb-2 text-lg font-bold">About</h2><p className="whitespace-pre-line text-stone-700">{u.bio}</p></div>}
          {u.skills.length > 0 && (
            <div>
              <h2 className="mb-2 text-lg font-bold">Skills</h2>
              <div className="flex flex-wrap gap-2">{u.skills.map((s) => <span key={s} className="badge bg-brand-50 text-brand-700">{s}</span>)}</div>
            </div>
          )}
        </section>
      )}

      {u.isSeller && (
        <section className="mt-10">
          <h2 className="mb-4 text-lg font-bold">Portfolio</h2>
          <PortfolioGrid items={portfolio} />
        </section>
      )}

      {gigs.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-4 text-lg font-bold">Services</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">{gigs.map((g) => <GigCard key={g.id} gig={g} />)}</div>
        </section>
      )}

      {reviews.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-4 text-lg font-bold">Reviews</h2>
          <ul className="grid gap-3 md:grid-cols-2">
            {reviews.map((r) => (
              <li key={r.id} className="card p-4 text-sm">
                <p><span className="text-accent-500">{"★".repeat(r.rating)}</span> <b>{r.buyer.name}</b> <span className="text-stone-400">· {timeAgo(r.createdAt)}</span></p>
                <p className="mt-1 text-stone-700">{r.comment}</p>
              </li>
            ))}
          </ul>
        </section>
      )}
      {me && me.id !== u.id && <div className="mt-8"><ReportButton targetType="user" targetId={u.id} /></div>}
    </div>
  );
}
