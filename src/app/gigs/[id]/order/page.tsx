import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { lkr } from "@/lib/format";
import { getSettings } from "@/lib/settings";
import { placeOrderAction } from "@/app/actions/orders";
import { ActionForm } from "@/components/ActionForm";
import { SubmitButton } from "@/components/SubmitButton";

export const metadata = { title: "Place order" };

export default async function OrderPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ package?: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const pkg = await db.gigPackage.findFirst({ where: { id: (await searchParams).package ?? "", gigId: id }, include: { gig: { include: { seller: true } } } });
  if (!pkg || pkg.gig.status !== "ACTIVE") notFound();
  if (pkg.gig.sellerId === user.id) redirect(`/gigs/${id}`);
  const settings = await getSettings();

  return (
    <div className="container-page max-w-2xl py-10">
      <h1 className="text-2xl font-bold">Order: {pkg.gig.title}</h1>
      <div className="card mt-4 p-5 text-sm">
        <div className="flex justify-between"><span>{pkg.name} package</span><b>{lkr(pkg.priceLkr)}</b></div>
        <p className="mt-1 text-stone-600">{pkg.description}</p>
        <p className="mt-2 text-stone-600">Delivery in {pkg.deliveryDays} days · {pkg.revisions} revisions · Seller: {pkg.gig.seller.name}</p>
      </div>

      <ActionForm action={placeOrderAction} className="card mt-6 space-y-5 p-5">
        <input type="hidden" name="packageId" value={pkg.id} />
        <div>
          <label className="label" htmlFor="requirements">What do you need?</label>
          <textarea id="requirements" name="requirements" required minLength={10} maxLength={3000} rows={6} className="input"
            placeholder="Describe your project: sizes, colours, text, date & location for shoots, reference links…" />
        </div>
        <div>
          <label className="label" htmlFor="files">Reference files (optional, max 5)</label>
          <input id="files" name="files" type="file" multiple accept="image/*,.pdf,.zip" className="text-sm" />
        </div>

        {settings.paymentMode === "BOTH" && (
          <fieldset className="space-y-2">
            <legend className="label">How would you like to proceed?</legend>
            <label className="flex gap-2 rounded-lg border p-3 text-sm">
              <input type="radio" name="mode" value="ESCROW" defaultChecked />
              <span><b>Pay securely now</b>: LankaGigs holds your payment until you approve the work.</span>
            </label>
            <label className="flex gap-2 rounded-lg border p-3 text-sm">
              <input type="radio" name="mode" value="BOOKING" />
              <span><b>Send a booking request</b>: agree on payment directly with the seller.</span>
            </label>
          </fieldset>
        )}
        {settings.paymentMode === "ESCROW" && (
          <p className="rounded-lg bg-brand-50 p-3 text-sm text-brand-700">
            🔒 You&apos;ll pay {lkr(pkg.priceLkr)} on the next step. Your payment is held safely until you approve the delivery.
          </p>
        )}
        {settings.paymentMode === "BOOKING" && (
          <p className="rounded-lg bg-stone-100 p-3 text-sm text-stone-700">
            This sends a booking request. The seller will confirm and you&apos;ll agree on payment with them.
          </p>
        )}
        <SubmitButton className="btn-primary w-full">Place order</SubmitButton>
      </ActionForm>
    </div>
  );
}
