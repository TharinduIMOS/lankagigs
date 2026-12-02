import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { Avatar } from "@/components/Avatar";
import { ChatWindow } from "@/components/ChatWindow";

export const metadata = { title: "Chat" };

export default async function ChatPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const convo = await db.conversation.findUnique({ where: { id: (await params).id } });
  if (!convo || (convo.userAId !== user.id && convo.userBId !== user.id)) notFound();
  const otherId = convo.userAId === user.id ? convo.userBId : convo.userAId;
  const [other, messages] = await Promise.all([
    db.user.findUnique({ where: { id: otherId }, select: { name: true, username: true, avatarKey: true } }),
    db.message.findMany({ where: { conversationId: convo.id }, orderBy: { createdAt: "asc" }, take: 300, select: { id: true, body: true, senderId: true, createdAt: true } }),
  ]);
  await db.message.updateMany({ where: { conversationId: convo.id, senderId: otherId, readAt: null }, data: { readAt: new Date() } });

  return (
    <div className="container-page max-w-3xl py-6">
      <div className="mb-3 flex items-center gap-3">
        <Link href="/messages" className="text-sm text-stone-500">← Inbox</Link>
        {other && (
          <Link href={`/@${other.username}`} className="flex items-center gap-2 font-semibold">
            <Avatar name={other.name} avatarKey={other.avatarKey} size={32} /> {other.name}
          </Link>
        )}
      </div>
      <ChatWindow conversationId={convo.id} me={user.id} initial={messages.map((m) => ({ ...m, createdAt: m.createdAt.toISOString() }))} />
    </div>
  );
}
