"use server";

import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { filterContactInfo } from "@/lib/contact-filter";
import { rateLimit } from "@/lib/rate-limit";
import type { FormState } from "./types";

function pair(a: string, b: string) {
  return a < b ? { userAId: a, userBId: b } : { userAId: b, userBId: a };
}

export async function startConversationAction(form: FormData) {
  const user = await requireUser();
  const other = await db.user.findUnique({ where: { id: String(form.get("userId")) }, select: { id: true, status: true } });
  if (!other || other.id === user.id || other.status !== "ACTIVE") redirect("/messages");
  const key = pair(user.id, other.id);
  const convo = await db.conversation.upsert({ where: { userAId_userBId: key }, create: key, update: {} });
  redirect(`/messages/${convo.id}`);
}

export async function sendMessageAction(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  if (!(await rateLimit(`msg:${user.id}`, 60, 300))) return { error: "You're sending messages too fast." };
  const convo = await db.conversation.findUnique({ where: { id: String(form.get("conversationId")) } });
  if (!convo || (convo.userAId !== user.id && convo.userBId !== user.id)) return { error: "Conversation not found." };
  const raw = String(form.get("body") ?? "").trim().slice(0, 2000);
  if (!raw) return undefined;
  const { text, flagged } = filterContactInfo(raw);
  await db.$transaction([
    db.message.create({ data: { conversationId: convo.id, senderId: user.id, body: text, flagged } }),
    db.conversation.update({ where: { id: convo.id }, data: { updatedAt: new Date() } }),
  ]);
  return flagged
    ? { ok: "Sent. Contact details were hidden: please keep payments and communication on LankaGigs for your protection." }
    : { ok: "" };
}
