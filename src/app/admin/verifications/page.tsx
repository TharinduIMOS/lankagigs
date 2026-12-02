import { db } from "@/lib/db";
import { mediaUrl } from "@/lib/format";
import { reviewVerificationAction } from "@/app/actions/admin";

export const metadata = { title: "NIC verification" };

export default async function Verifications() {
  const users = await db.user.findMany({ where: { verification: "PENDING" }, orderBy: { updatedAt: "asc" } });
  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold">NIC verification</h1>
      {users.length === 0 && <p className="text-sm text-stone-500">Nothing to review.</p>}
      <div className="space-y-4">
        {users.map((u) => (
          <div key={u.id} className="card p-4">
            <p className="font-semibold">{u.name} <span className="text-sm font-normal text-stone-500">@{u.username} · {u.email} · {u.phone}</span></p>
            <div className="mt-3 grid gap-2 sm:grid-cols-3">
              {[u.nicFrontKey, u.nicBackKey, u.selfieKey].map((k, i) => k && (
                <a key={k} href={mediaUrl(k)!} target="_blank" rel="noopener">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={mediaUrl(k)!} alt={["NIC front", "NIC back", "Selfie"][i]} className="h-40 w-full rounded-lg object-cover" />
                </a>
              ))}
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
                <form action={reviewVerificationAction}>
                  <input type="hidden" name="id" value={u.id} />
                  <input type="hidden" name="decision" value="approve" />
                  <button className="btn-primary">Approve</button>
                </form>
                <form action={reviewVerificationAction} className="flex flex-wrap gap-2">
                  <input type="hidden" name="id" value={u.id} />
                  <input type="hidden" name="decision" value="reject" />
                  <input name="note" placeholder="Reason if rejecting" className="input max-w-xs" />
                  <button className="btn-secondary text-red-600">Reject</button>
                </form>
              </div>
          </div>
        ))}
      </div>
    </div>
  );
}
