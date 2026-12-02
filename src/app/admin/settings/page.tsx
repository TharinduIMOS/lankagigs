import { getSettings } from "@/lib/settings";
import { payhereConfigured } from "@/lib/payhere";
import { saveSettingsAction } from "@/app/actions/admin";
import { SubmitButton } from "@/components/SubmitButton";

export const metadata = { title: "Settings" };

export default async function AdminSettings() {
  const s = await getSettings();
  return (
    <div className="max-w-xl">
      <h1 className="mb-4 text-2xl font-bold">Site settings</h1>
      <form action={saveSettingsAction} className="card space-y-5 p-5">
        <fieldset className="space-y-2">
          <legend className="label">Payment mode</legend>
          {[
            ["BOOKING", "Booking only", "Buyers send requests; payment happens outside LankaGigs. No commission."],
            ["ESCROW", "Secure payments only", "Buyers pay LankaGigs (PayHere or bank slip). Money held until completion."],
            ["BOTH", "Let the buyer choose", "Both options shown on the order page."],
          ].map(([v, t, d]) => (
            <label key={v} className="flex gap-2 rounded-lg border border-stone-200 p-3 text-sm">
              <input type="radio" name="paymentMode" value={v} defaultChecked={s.paymentMode === v} />
              <span><b>{t}</b><span className="block text-xs text-stone-500">{d}</span></span>
            </label>
          ))}
          {!payhereConfigured() && <p className="text-xs text-amber-700">PayHere keys aren&apos;t set: buyers will only see the bank transfer option.</p>}
        </fieldset>
        <div className="grid grid-cols-2 gap-4">
          <label className="block text-sm">Commission %<input name="commissionPercent" type="number" min={0} max={50} defaultValue={s.commissionPercent} className="input mt-1" /></label>
          <label className="block text-sm">Clearance days<input name="clearanceDays" type="number" min={0} max={60} defaultValue={s.clearanceDays} className="input mt-1" /></label>
        </div>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="requireGigApproval" defaultChecked={s.requireGigApproval} /> New and edited gigs need admin approval</label>
        <label className="block text-sm">Bank details shown to buyers<textarea name="bankDetails" rows={4} defaultValue={s.bankDetails} className="input mt-1" /></label>
        <SubmitButton>Save settings</SubmitButton>
      </form>
    </div>
  );
}
