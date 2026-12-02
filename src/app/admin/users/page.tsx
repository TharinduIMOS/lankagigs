import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { setUserStatusAction } from "@/app/actions/admin";
import { StatusBadge } from "@/components/StatusBadge";

export const metadata = { title: "Users" };

export default async function AdminUsers({ searchParams }: { searchParams: Promise<{ q?: string; id?: string }> }) {
  const { q, id } = await searchParams;
  const where: Prisma.UserWhereInput = id ? { id } : q ? { OR: [{ email: { contains: q, mode: "insensitive" } }, { username: { contains: q, mode: "insensitive" } }, { name: { contains: q, mode: "insensitive" } }, { phone: { contains: q } }] } : {};
  const users = await db.user.findMany({ where, orderBy: { createdAt: "desc" }, take: 100 });
  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold">Users</h1>
      <form className="mb-4 flex gap-2"><input name="q" defaultValue={q} placeholder="Search email, username, name, phone" className="input max-w-sm" /><button className="btn-secondary">Search</button></form>
      <div className="card overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-stone-50 text-xs uppercase text-stone-500"><tr><th className="p-3">User</th><th className="p-3">Contact</th><th className="p-3">Type</th><th className="p-3">NIC</th><th className="p-3">Status</th><th className="p-3">Action</th></tr></thead>
          <tbody className="divide-y divide-stone-100">
            {users.map((u) => (
              <tr key={u.id}>
                <td className="p-3"><Link href={`/@${u.username}`} className="font-medium text-brand-700">{u.name}</Link><p className="text-xs text-stone-500">@{u.username} · joined {u.createdAt.toLocaleDateString("en-LK")}</p></td>
                <td className="p-3 text-xs">{u.email}<br />{u.phone}</td>
                <td className="p-3 text-xs">{u.role === "ADMIN" ? "Admin" : u.isSeller ? "Seller" : "Buyer"}</td>
                <td className="p-3"><StatusBadge status={u.verification} /></td>
                <td className="p-3"><StatusBadge status={u.status} /></td>
                <td className="p-3">
                  {u.role !== "ADMIN" && (
                    <div className="flex gap-1">
                      {(["ACTIVE", "SUSPENDED", "BANNED"] as const).filter((st) => st !== u.status).map((st) => (
                        <form key={st} action={setUserStatusAction}>
                          <input type="hidden" name="id" value={u.id} />
                          <input type="hidden" name="status" value={st} />
                          <button className={`btn-secondary px-2 py-1 text-xs ${st === "BANNED" ? "text-red-600" : ""}`}>
                            {st === "ACTIVE" ? "Activate" : st === "SUSPENDED" ? "Suspend" : "Ban"}
                          </button>
                        </form>
                      ))}
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
