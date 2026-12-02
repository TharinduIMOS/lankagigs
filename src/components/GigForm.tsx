import type { Category, Gig, GigPackage } from "@prisma/client";
import { DISTRICTS } from "@/lib/constants";
import { saveGigAction } from "@/app/actions/gigs";
import { ActionForm } from "./ActionForm";
import { SubmitButton } from "./SubmitButton";

type Props = { categories: Category[]; gig?: Gig & { packages: GigPackage[] } };

const TIERS = [
  ["basic", "BASIC", "Basic"],
  ["standard", "STANDARD", "Standard"],
  ["premium", "PREMIUM", "Premium"],
] as const;

export function GigForm({ categories, gig }: Props) {
  return (
    <ActionForm action={saveGigAction} className="space-y-6">
      {gig && <input type="hidden" name="gigId" value={gig.id} />}
      <div className="card space-y-4 p-5">
        <div>
          <label className="label" htmlFor="title">Gig title</label>
          <input id="title" name="title" required minLength={10} maxLength={80} defaultValue={gig?.title} className="input" placeholder="I will design a professional logo for your business" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="categoryId">Category</label>
            <select id="categoryId" name="categoryId" required defaultValue={gig?.categoryId ?? ""} className="input">
              <option value="" disabled>Select…</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="tags">Tags (up to 5, comma separated)</label>
            <input id="tags" name="tags" defaultValue={gig?.tags.join(", ")} className="input" placeholder="logo, branding, minimal" />
          </div>
        </div>
        <div>
          <label className="label" htmlFor="description">Description</label>
          <textarea id="description" name="description" required minLength={50} maxLength={5000} rows={8} defaultValue={gig?.description} className="input" />
        </div>
        <details open={Boolean(gig?.serviceArea.length)}>
          <summary className="label cursor-pointer">Service area (for on-location work like photography)</summary>
          <div className="mt-2 grid grid-cols-2 gap-1 text-sm sm:grid-cols-4">
            {DISTRICTS.map((d) => (
              <label key={d} className="flex items-center gap-1">
                <input type="checkbox" name="serviceArea" value={d} defaultChecked={gig?.serviceArea.includes(d)} /> {d}
              </label>
            ))}
          </div>
        </details>
      </div>

      <div className="card space-y-4 p-5">
        <div>
          <label className="label" htmlFor="cover">Cover image {gig && "(leave empty to keep current)"}</label>
          <input id="cover" name="cover" type="file" accept="image/*" required={!gig} className="text-sm" />
        </div>
        <div>
          <label className="label" htmlFor="gallery">Gallery images (up to 5{gig ? ", replaces current" : ""})</label>
          <input id="gallery" name="gallery" type="file" accept="image/*" multiple className="text-sm" />
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {TIERS.map(([prefix, tier, label]) => {
          const p = gig?.packages.find((x) => x.tier === tier);
          const optional = prefix !== "basic";
          return (
            <fieldset key={prefix} className="card space-y-3 p-4">
              <legend className="sr-only">{label} package</legend>
              <div className="flex items-center justify-between">
                <h3 className="font-semibold">{label}</h3>
                {optional && (
                  <label className="flex items-center gap-1 text-xs">
                    <input type="checkbox" name={`${prefix}.enabled`} defaultChecked={Boolean(p)} /> Offer
                  </label>
                )}
              </div>
              <input name={`${prefix}.name`} defaultValue={p?.name ?? label} placeholder="Package name" className="input" aria-label={`${label} name`} />
              <textarea name={`${prefix}.description`} defaultValue={p?.description} rows={3} placeholder="What's included" className="input" aria-label={`${label} description`} />
              <label className="block text-xs text-stone-600">Price (Rs.)<input name={`${prefix}.priceLkr`} type="number" min={500} defaultValue={p?.priceLkr} className="input mt-1" /></label>
              <div className="grid grid-cols-2 gap-2">
                <label className="block text-xs text-stone-600">Delivery days<input name={`${prefix}.deliveryDays`} type="number" min={1} max={90} defaultValue={p?.deliveryDays ?? 3} className="input mt-1" /></label>
                <label className="block text-xs text-stone-600">Revisions<input name={`${prefix}.revisions`} type="number" min={0} max={20} defaultValue={p?.revisions ?? 1} className="input mt-1" /></label>
              </div>
            </fieldset>
          );
        })}
      </div>
      <SubmitButton>{gig ? "Save changes" : "Publish gig"}</SubmitButton>
    </ActionForm>
  );
}
