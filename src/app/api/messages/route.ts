import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

/** Polled by the chat window for new messages. */
export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const url = new URL(req.url);
  const convo = await db.conversation.findUnique({ where: { id: url.searchParams.get("c") ?? "" } });
  if (!convo || (convo.userAId !== user.id && convo.userBId !== user.id)) {
    return NextResponse.json({ error: "not found" }, { status: 404 });
  }
  const messages = await db.message.findMany({
    where: { conversationId: convo.id },
    orderBy: { createdAt: "asc" },
    take: 300,
    select: { id: true, body: true, senderId: true, createdAt: true },
  });
  await db.message.updateMany({
    where: { conversationId: convo.id, senderId: { not: user.id }, readAt: null },
    data: { readAt: new Date() },
  });
  return NextResponse.json({ me: user.id, messages }, { headers: { "Cache-Control": "no-store" } });
}
