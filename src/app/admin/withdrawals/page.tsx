import { db } from "@/lib/db";
import { lkr } from "@/lib/format";
import { processWithdrawalAction } from "@/app/actions/admin";
import { StatusBadge } from "@/components/StatusBadge";

export const metadata = { title: "Payouts" };

export default async function Withdrawals() {
  const list = await db.withdrawal.findMany({ orderBy: [{ status: "asc" }, { createdAt: "asc" }], take: 100, include: { user: true } });
  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold">Payout requests</h1>
      {list.length === 0 && <p className="text-sm text-stone-500">No requests.</p>}
      <div className="space-y-3">
        {list.map((w) => (
          <div key={w.id} className="card p-4 text-sm">
            <div className="flex flex-wrap items-center gap-3">
              <b className="text-lg">{lkr(w.amountLkr)}</b>
              <span>{w.user.name} (@{w.user.username})</span>
              <StatusBadge status={w.status} />
              {w.user.verification !== "VERIFIED" && <span className="badge bg-red-50 text-red-700">not verified</span>}
            </div>
            <p className="mt-1 font-mono text-xs">{w.bankName} · {w.branch} · {w.accountName} · {w.accountNumber}</p>
            {w.status === "REQUESTED" && (
              <form action={processWithdrawalAction} className="mt-3 flex flex-wrap gap-2">
                <input type="hidden" name="id" value={w.id} />
                <input name="note" placeholder="Bank ref / reason" className="input max-w-xs" />
                <select name="decision" required defaultValue="" className="input max-w-56" aria-label="Decision">
                  <option value="" disabled>Decision…</option>
                  <option value="paid">Mark paid</option>
                  <option value="reject">Reject &amp; refund wallet</option>
                </select>
                <button className="btn-primary">Save</button>
              </form>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
