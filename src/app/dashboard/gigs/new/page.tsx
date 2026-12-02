import { db } from "@/lib/db";
import { requireSeller } from "@/lib/auth";
import { GigForm } from "@/components/GigForm";

export const metadata = { title: "New gig" };

export default async function NewGig() {
  await requireSeller();
  const categories = await db.category.findMany({ orderBy: { sortOrder: "asc" } });
  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold">Create a gig</h1>
      <GigForm categories={categories} />
    </div>
  );
}
