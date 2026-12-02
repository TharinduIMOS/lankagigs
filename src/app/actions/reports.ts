"use server";

import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";
import type { FormState } from "./types";

export async function reportAction(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  if (!(await rateLimit(`report:${user.id}`, 10, 86400))) return { error: "Report limit reached for today." };
  const targetType = String(form.get("targetType"));
  if (!["user", "gig"].includes(targetType)) return { error: "Invalid report." };
  const reason = String(form.get("reason") ?? "").trim().slice(0, 1000);
  if (reason.length < 10) return { error: "Tell us what's wrong (at least 10 characters)." };
  await db.report.create({ data: { reporterId: user.id, targetType, targetId: String(form.get("targetId")), reason } });
  return { ok: "Thanks, our team will review this." };
}
