import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { lkr, mediaUrl, timeAgo } from "@/lib/format";
import { startConversationAction } from "@/app/actions/messages";
import { Avatar } from "@/components/Avatar";
import { Stars } from "@/components/Stars";
import { VerifiedBadge } from "@/components/VerifiedBadge";
import { Protected } from "@/components/Protected";
import { ReportButton } from "@/components/ReportButton";

async function load(id: string) {
  return db.gig.findUnique({
    where: { id },
    include: {
      category: true,
      packages: { orderBy: { priceLkr: "asc" } },
      seller: true,
      reviews: { orderBy: { createdAt: "desc" }, take: 20, include: { buyer: { select: { name: true, avatarKey: true } } } },
    },
  });
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const gig = await load((await params).id);
  if (!gig || gig.status !== "ACTIVE") return {};
  return { title: gig.title, description: gig.description.slice(0, 155), openGraph: { images: gig.coverKey ? [mediaUrl(gig.coverKey)!] : [] } };
}

export default async function GigPage({ params }: { params: Promise<{ id: string }> }) {
  const [gig, user] = await Promise.all([load((await params).id), getCurrentUser()]);
  if (!gig) notFound();
  const isOwner = user?.id === gig.sellerId;
  if (gig.status !== "ACTIVE" && !isOwner && user?.role !== "ADMIN") notFound();
  const s = gig.seller;
  const images = [gig.coverKey, ...gig.galleryKeys].filter(Boolean) as string[];

  return (
    <div className="container-page grid gap-8 py-8 lg:grid-cols-[1fr_360px]">
      <div className="min-w-0">
        {gig.status !== "ACTIVE" && (
          <p className="mb-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
            This gig is <b>{gig.status.toLowerCase()}</b> and not visible to buyers. {gig.adminNote && <>Admin note: {gig.adminNote}</>}
          </p>
        )}
        <p className="text-sm text-brand-700"><Link href={`/search?category=${gig.category.slug}`}>{gig.category.name}</Link></p>
        <h1 className="mt-1 text-2xl font-bold sm:text-3xl">{gig.title}</h1>
        <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
          <Link href={`/@${s.username}`} className="flex items-center gap-2 font-medium">
            <Avatar name={s.name} avatarKey={s.avatarKey} size={32} /> {s.name}
          </Link>
          {s.verification === "VERIFIED" && <VerifiedBadge />}
          <Stars value={gig.ratingAvg} count={gig.ratingCount} />
          <span className="text-stone-500">{gig.ordersCount} orders completed</span>
        </div>

        <Protected>
          <div className="mt-6 space-y-3">
            {images.map((k, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={k} src={mediaUrl(k)!} alt={i === 0 ? gig.title : ""} className="w-full rounded-xl bg-stone-100 object-cover" loading={i ? "lazy" : "eager"} />
            ))}
          </div>
        </Protected>

        <section className="mt-8">
          <h2 className="mb-2 text-lg font-bold">About this service</h2>
          <p className="whitespace-pre-line text-stone-700">{gig.description}</p>
          {gig.serviceArea.length > 0 && <p className="mt-4 text-sm text-stone-600">📍 Available in: {gig.serviceArea.join(", ")}</p>}
          {gig.tags.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {gig.tags.map((t) => <Link key={t} href={`/search?q=${encodeURIComponent(t)}`} className="badge bg-stone-100 text-stone-700">#{t}</Link>)}
            </div>
          )}
        </section>

        <section className="mt-10">
          <h2 className="mb-4 text-lg font-bold">Reviews ({gig.ratingCount})</h2>
          {gig.reviews.length === 0 && <p className="text-sm text-stone-500">No reviews yet.</p>}
          <ul className="space-y-4">
            {gig.reviews.map((r) => (
              <li key={r.id} className="card p-4">
                <div className="flex items-center gap-2 text-sm">
                  <Avatar name={r.buyer.name} avatarKey={r.buyer.avatarKey} size={28} />
                  <span className="font-medium">{r.buyer.name}</span>
                  <span className="text-accent-500">{"★".repeat(r.rating)}<span className="text-stone-300">{"★".repeat(5 - r.rating)}</span></span>
                  <span className="ml-auto text-xs text-stone-400">{timeAgo(r.createdAt)}</span>
                </div>
                <p className="mt-2 text-sm text-stone-700">{r.comment}</p>
                {r.reply && <p className="mt-2 border-l-2 border-brand-500 pl-3 text-sm text-stone-600"><b>Seller:</b> {r.reply}</p>}
              </li>
            ))}
          </ul>
        </section>
      </div>

      <aside className="space-y-4 lg:sticky lg:top-20 lg:self-start">
        {gig.packages.map((p) => (
          <div key={p.id} className="card p-5">
            <div className="flex items-baseline justify-between">
              <h3 className="font-semibold">
                {p.name} <span className="text-xs font-normal uppercase text-stone-400">{p.tier.toLowerCase()}</span>
              </h3>
              <span className="text-xl font-bold">{lkr(p.priceLkr)}</span>
            </div>
            <p className="mt-2 text-sm text-stone-600">{p.description}</p>
            <p className="mt-3 flex gap-4 text-sm text-stone-700">
              <span>⏱ {p.deliveryDays} day{p.deliveryDays > 1 ? "s" : ""}</span>
              <span>🔁 {p.revisions} revision{p.revisions === 1 ? "" : "s"}</span>
            </p>
            {!isOwner && gig.status === "ACTIVE" && (
              <Link href={`/gigs/${gig.id}/order?package=${p.id}`} className="btn-primary mt-4 w-full">Continue ({lkr(p.priceLkr)})</Link>
            )}
          </div>
        ))}
        <div className="card p-5">
          <div className="flex items-center gap-3">
            <Avatar name={s.name} avatarKey={s.avatarKey} size={48} />
            <div>
              <Link href={`/@${s.username}`} className="font-semibold">{s.name}</Link>
              <p className="text-xs text-stone-500">{s.headline}</p>
            </div>
          </div>
          <p className="mt-3 text-xs text-stone-500">
            {s.district && <>📍 {s.district} · </>}Member since {s.createdAt.getFullYear()}
            {s.languages.length > 0 && <> · 🗣 {s.languages.join(", ")}</>}
          </p>
          {isOwner ? (
            <Link href={`/dashboard/gigs/${gig.id}/edit`} className="btn-secondary mt-4 w-full">Edit gig</Link>
          ) : user ? (
            <form action={startConversationAction} className="mt-4">
              <input type="hidden" name="userId" value={s.id} />
              <button className="btn-secondary w-full">💬 Contact seller</button>
            </form>
          ) : (
            <Link href={`/login?next=/gigs/${gig.id}`} className="btn-secondary mt-4 w-full">Log in to contact</Link>
          )}
          {user && !isOwner && <div className="mt-3"><ReportButton targetType="gig" targetId={gig.id} /></div>}
        </div>
      </aside>
    </div>
  );
}
