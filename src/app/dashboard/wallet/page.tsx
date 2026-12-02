import { db } from "@/lib/db";
import { requireSeller } from "@/lib/auth";
import { lkr } from "@/lib/format";
import { walletSummary } from "@/lib/orders";
import { requestWithdrawalAction } from "@/app/actions/wallet";
import { ActionForm } from "@/components/ActionForm";
import { SubmitButton } from "@/components/SubmitButton";
import { StatusBadge } from "@/components/StatusBadge";

export const metadata = { title: "Wallet" };

export default async function WalletPage() {
  const user = await requireSeller();
  const [summary, txs, withdrawals] = await Promise.all([
    walletSummary(user.id),
    db.walletTransaction.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 50 }),
    db.withdrawal.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 20 }),
  ]);
  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold">Wallet</h1>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="card p-5"><p className="text-xs text-stone-500">Available to withdraw</p><p className="text-2xl font-bold text-brand-700">{lkr(summary.available)}</p></div>
        <div className="card p-5"><p className="text-xs text-stone-500">Pending clearance</p><p className="text-2xl font-bold">{lkr(summary.pending)}</p></div>
      </div>

      <section>
        <h2 className="mb-3 font-semibold">Withdraw to your bank</h2>
        <ActionForm action={requestWithdrawalAction} className="card grid gap-4 p-5 sm:grid-cols-2">
          <div><label className="label" htmlFor="amountLkr">Amount (Rs.)</label><input id="amountLkr" name="amountLkr" type="number" min={1000} required className="input" /></div>
          <div><label className="label" htmlFor="bankName">Bank</label><input id="bankName" name="bankName" required placeholder="Commercial Bank" className="input" /></div>
          <div><label className="label" htmlFor="branch">Branch</label><input id="branch" name="branch" required className="input" /></div>
          <div><label className="label" htmlFor="accountName">Account holder name</label><input id="accountName" name="accountName" required className="input" /></div>
          <div className="sm:col-span-2"><label className="label" htmlFor="accountNumber">Account number</label><input id="accountNumber" name="accountNumber" required inputMode="numeric" className="input" /></div>
          <div className="sm:col-span-2"><SubmitButton>Request withdrawal</SubmitButton></div>
        </ActionForm>
      </section>

      {withdrawals.length > 0 && (
        <section>
          <h2 className="mb-3 font-semibold">Withdrawals</h2>
          <ul className="card divide-y divide-stone-100 text-sm">
            {withdrawals.map((w) => (
              <li key={w.id} className="flex flex-wrap items-center gap-3 p-3">
                <span>{w.createdAt.toLocaleDateString("en-LK")}</span>
                <span className="flex-1">{w.bankName} · ****{w.accountNumber.slice(-4)}</span>
                <b>{lkr(w.amountLkr)}</b>
                <StatusBadge status={w.status} />
              </li>
            ))}
          </ul>
        </section>
      )}

      <section>
        <h2 className="mb-3 font-semibold">History</h2>
        {txs.length === 0 ? <p className="text-sm text-stone-500">No transactions yet.</p> : (
          <ul className="card divide-y divide-stone-100 text-sm">
            {txs.map((t) => (
              <li key={t.id} className="flex flex-wrap items-center gap-3 p-3">
                <span className="text-stone-500">{t.createdAt.toLocaleDateString("en-LK")}</span>
                <span className="flex-1">{t.note ?? t.type}</span>
                {t.availableAt > new Date() && <span className="text-xs text-amber-700">clears {t.availableAt.toLocaleDateString("en-LK")}</span>}
                <b className={t.amountLkr < 0 ? "text-red-600" : "text-brand-700"}>{t.amountLkr > 0 ? "+" : ""}{lkr(t.amountLkr)}</b>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
