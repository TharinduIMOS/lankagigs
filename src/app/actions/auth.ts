"use server";

import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { clientIp, createSession, destroySession, hashPassword, verifyPassword } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";
import { firstError, loginSchema, registerSchema } from "@/lib/validation";
import { audit } from "@/lib/audit";
import type { FormState } from "./types";

let dummyHash: Promise<string> | undefined;
const getDummyHash = () => (dummyHash ??= hashPassword("not-a-real-password-0"));

function safeNext(next: FormDataEntryValue | null) {
  const n = typeof next === "string" ? next : "";
  return n.startsWith("/") && !n.startsWith("//") && !n.startsWith("/\\") ? n : "/dashboard";
}

export async function registerAction(_: FormState, form: FormData): Promise<FormState> {
  const ip = await clientIp();
  if (!(await rateLimit(`register:${ip}`, 5, 3600))) return { error: "Too many sign-ups from your network. Try again later." };

  const parsed = registerSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: firstError(parsed.error) };
  const { name, username, email, phone, password } = parsed.data;

  const existing = await db.user.findFirst({ where: { OR: [{ email }, { username }] }, select: { email: true } });
  if (existing) return { error: existing.email === email ? "An account with this email already exists." : "That username is taken." };

  const user = await db.user.create({
    data: {
      name,
      username,
      email,
      phone: phone.replace(/^\+94/, "0"),
      passwordHash: await hashPassword(password),
      isSeller: form.get("asSeller") === "on",
      languages: [],
      skills: [],
    },
  });
  await audit(user.id, "user.register");
  await createSession(user.id);
  redirect(user.isSeller ? "/dashboard/profile?welcome=1" : "/dashboard");
}

export async function loginAction(_: FormState, form: FormData): Promise<FormState> {
  const ip = await clientIp();
  const parsed = loginSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: firstError(parsed.error) };
  const { email, password } = parsed.data;

  if (!(await rateLimit(`login-ip:${ip}`, 20, 900)) || !(await rateLimit(`login-email:${email}`, 10, 900))) {
    return { error: "Too many login attempts. Please wait 15 minutes." };
  }

  const user = await db.user.findUnique({ where: { email } });
  if (user?.lockedUntil && user.lockedUntil > new Date()) {
    return { error: "This account is temporarily locked after failed attempts. Try again in 15 minutes." };
  }
  // Always run a hash verification so response time doesn't reveal whether the email exists.
  const valid = await verifyPassword(user?.passwordHash ?? (await getDummyHash()), password);
  if (!user || !valid) {
    if (user) {
      const failed = user.failedLogins + 1;
      await db.user.update({
        where: { id: user.id },
        data: { failedLogins: failed >= 5 ? 0 : failed, lockedUntil: failed >= 5 ? new Date(Date.now() + 15 * 60_000) : null },
      });
      if (failed >= 5) await audit(user.id, "user.locked", undefined, undefined, { ip });
    }
    return { error: "Incorrect email or password." };
  }
  if (user.status !== "ACTIVE") return { error: "This account has been suspended. Contact support." };

  await db.user.update({ where: { id: user.id }, data: { failedLogins: 0, lockedUntil: null } });
  await createSession(user.id);
  redirect(safeNext(form.get("next")));
}

export async function logoutAction() {
  await destroySession();
  redirect("/");
}
