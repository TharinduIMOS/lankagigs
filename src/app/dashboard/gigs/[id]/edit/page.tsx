import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireSeller } from "@/lib/auth";
import { GigForm } from "@/components/GigForm";

export const metadata = { title: "Edit gig" };

export default async function EditGig({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireSeller();
  const [gig, categories] = await Promise.all([
    db.gig.findFirst({ where: { id: (await params).id, sellerId: user.id }, include: { packages: true } }),
    db.category.findMany({ orderBy: { sortOrder: "asc" } }),
  ]);
  if (!gig) notFound();
  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold">Edit gig</h1>
      <GigForm categories={categories} gig={gig} />
    </div>
  );
}
