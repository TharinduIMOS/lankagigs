import Link from "next/link";
import { lkr, mediaUrl } from "@/lib/format";
import { Avatar } from "./Avatar";
import { Stars } from "./Stars";
import { VerifiedBadge } from "./VerifiedBadge";

export type GigCardData = {
  id: string;
  title: string;
  coverKey: string | null;
  ratingAvg: number;
  ratingCount: number;
  serviceArea: string[];
  packages: { priceLkr: number }[];
  seller: { name: string; username: string; avatarKey: string | null; verification: string; district: string | null };
};

export function GigCard({ gig }: { gig: GigCardData }) {
  const from = Math.min(...gig.packages.map((p) => p.priceLkr));
  return (
    <Link href={`/gigs/${gig.id}`} className="card group flex flex-col overflow-hidden transition hover:shadow-md">
      <div className="aspect-[4/3] overflow-hidden bg-stone-100">
        {gig.coverKey && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={mediaUrl(gig.coverKey)!} alt="" loading="lazy" className="h-full w-full object-cover transition group-hover:scale-105" />
        )}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-3">
        <div className="flex items-center gap-2 text-sm">
          <Avatar name={gig.seller.name} avatarKey={gig.seller.avatarKey} size={24} />
          <span className="truncate font-medium">{gig.seller.name}</span>
          {gig.seller.verification === "VERIFIED" && <VerifiedBadge />}
        </div>
        <h3 className="line-clamp-2 text-sm text-stone-800 group-hover:text-brand-700">{gig.title}</h3>
        <div className="mt-auto flex items-center justify-between pt-1">
          <Stars value={gig.ratingAvg} count={gig.ratingCount} />
          <span className="text-xs text-stone-500">
            From <span className="text-base font-bold text-stone-900">{Number.isFinite(from) ? lkr(from) : "-"}</span>
          </span>
        </div>
        {(gig.seller.district || gig.serviceArea.length > 0) && (
          <p className="text-xs text-stone-500">📍 {gig.serviceArea.length ? gig.serviceArea.slice(0, 3).join(", ") : gig.seller.district}</p>
        )}
      </div>
    </Link>
  );
}

export const gigCardSelect = {
  id: true,
  title: true,
  coverKey: true,
  ratingAvg: true,
  ratingCount: true,
  serviceArea: true,
  packages: { select: { priceLkr: true } },
  seller: { select: { name: true, username: true, avatarKey: true, verification: true, district: true } },
} as const;
