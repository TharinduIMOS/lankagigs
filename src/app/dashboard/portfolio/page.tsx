import { db } from "@/lib/db";
import { requireSeller } from "@/lib/auth";
import { addPortfolioItemAction, deletePortfolioItemAction } from "@/app/actions/profile";
import { ActionForm } from "@/components/ActionForm";
import { SubmitButton } from "@/components/SubmitButton";
import { PortfolioGrid } from "@/components/PortfolioGrid";

export const metadata = { title: "Portfolio" };

export default async function PortfolioPage() {
  const user = await requireSeller();
  const [items, categories] = await Promise.all([
    db.portfolioItem.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, include: { category: { select: { name: true } } } }),
    db.category.findMany({ orderBy: { sortOrder: "asc" } }),
  ]);
  return (
    <div>
      <h1 className="text-2xl font-bold">Portfolio</h1>
      <p className="mt-1 text-sm text-stone-500">Images are watermarked with your username automatically and location data (EXIF/GPS) is removed.</p>

      <ActionForm action={addPortfolioItemAction} resetOnSuccess className="card mt-6 grid gap-4 p-5 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="title">Title</label>
          <input id="title" name="title" required maxLength={80} className="input" />
        </div>
        <div>
          <label className="label" htmlFor="categoryId">Category</label>
          <select id="categoryId" name="categoryId" className="input">
            <option value="">-</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="mediaType">Type</label>
          <select id="mediaType" name="mediaType" className="input">
            <option value="IMAGE">Image</option>
            <option value="BEFORE_AFTER">Before / after (photo editing)</option>
            <option value="VIDEO_LINK">Video (YouTube / Vimeo link)</option>
          </select>
        </div>
        <div>
          <label className="label" htmlFor="description">Short description</label>
          <input id="description" name="description" maxLength={500} className="input" />
        </div>
        <div>
          <label className="label" htmlFor="image">Image (or the &quot;after&quot; image)</label>
          <input id="image" name="image" type="file" accept="image/*" className="text-sm" />
        </div>
        <div>
          <label className="label" htmlFor="before">&quot;Before&quot; image (before/after only)</label>
          <input id="before" name="before" type="file" accept="image/*" className="text-sm" />
        </div>
        <div className="sm:col-span-2">
          <label className="label" htmlFor="videoUrl">Video link (video only)</label>
          <input id="videoUrl" name="videoUrl" type="url" placeholder="https://youtu.be/…" className="input" />
        </div>
        <div className="sm:col-span-2"><SubmitButton>Add to portfolio</SubmitButton></div>
      </ActionForm>

      <div className="mt-8">
        <PortfolioGrid
          items={items}
          actions={(id) => (
            <form action={deletePortfolioItemAction}>
              <input type="hidden" name="id" value={id} />
              <button className="text-xs text-red-600 hover:underline">Delete</button>
            </form>
          )}
        />
      </div>
    </div>
  );
}
