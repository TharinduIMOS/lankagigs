import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { timeAgo } from "@/lib/format";
import { Avatar } from "@/components/Avatar";

export const metadata = { title: "Messages" };

export default async function Inbox() {
  const user = await requireUser();
  const convos = await db.conversation.findMany({
    where: { OR: [{ userAId: user.id }, { userBId: user.id }], messages: { some: {} } },
    orderBy: { updatedAt: "desc" },
    take: 100,
    include: { messages: { orderBy: { createdAt: "desc" }, take: 1 } },
  });
  const otherIds = convos.map((c) => (c.userAId === user.id ? c.userBId : c.userAId));
  const others = await db.user.findMany({ where: { id: { in: otherIds } }, select: { id: true, name: true, avatarKey: true } });
  const byId = new Map(others.map((o) => [o.id, o]));
  const unread = await db.message.groupBy({
    by: ["conversationId"],
    where: { conversationId: { in: convos.map((c) => c.id) }, senderId: { not: user.id }, readAt: null },
    _count: true,
  });
  const unreadMap = new Map(unread.map((u) => [u.conversationId, u._count]));

  return (
    <div className="container-page max-w-3xl py-8">
      <h1 className="mb-4 text-2xl font-bold">Messages</h1>
      {convos.length === 0 ? (
        <p className="card p-8 text-center text-sm text-stone-500">No conversations yet. Contact a seller from their gig or profile.</p>
      ) : (
        <ul className="card divide-y divide-stone-100">
          {convos.map((c) => {
            const other = byId.get(c.userAId === user.id ? c.userBId : c.userAId);
            const last = c.messages[0];
            const n = unreadMap.get(c.id) ?? 0;
            return (
              <li key={c.id}>
                <Link href={`/messages/${c.id}`} className="flex items-center gap-3 p-4 hover:bg-stone-50">
                  <Avatar name={other?.name ?? "User"} avatarKey={other?.avatarKey} size={40} />
                  <div className="min-w-0 flex-1">
                    <p className={`text-sm ${n ? "font-bold" : "font-medium"}`}>{other?.name ?? "Deleted user"}</p>
                    <p className="truncate text-sm text-stone-500">{last?.body}</p>
                  </div>
                  <div className="text-right text-xs text-stone-400">
                    {last && timeAgo(last.createdAt)}
                    {n > 0 && <span className="mt-1 block rounded-full bg-maroon-700 px-2 text-white">{n}</span>}
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
