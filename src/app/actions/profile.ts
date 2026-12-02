"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireSeller, requireUser } from "@/lib/auth";
import { DISTRICTS, LANGUAGES } from "@/lib/constants";
import { deleteObject, saveImage, UploadError } from "@/lib/storage";
import { firstError, profileSchema, safeVideoUrl } from "@/lib/validation";
import { rateLimit } from "@/lib/rate-limit";
import type { FormState } from "./types";

export async function updateProfileAction(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = profileSchema.safeParse({
    name: form.get("name"),
    headline: form.get("headline") || undefined,
    bio: form.get("bio") || undefined,
    district: form.get("district") || undefined,
    languages: form.getAll("languages"),
    skills: form.get("skills") ?? "",
  });
  if (!parsed.success) return { error: firstError(parsed.error) };
  const d = parsed.data;
  if (d.district && !(DISTRICTS as readonly string[]).includes(d.district)) return { error: "Choose a valid district." };

  let avatarKey = user.avatarKey;
  const avatar = form.get("avatar");
  if (avatar instanceof File && avatar.size > 0) {
    try {
      avatarKey = await saveImage(avatar, { folder: "avatars", maxSize: 400 });
      await deleteObject(user.avatarKey);
    } catch (e) {
      return { error: e instanceof UploadError ? e.message : "Upload failed." };
    }
  }

  await db.user.update({
    where: { id: user.id },
    data: {
      name: d.name,
      headline: d.headline ?? null,
      bio: d.bio ?? null,
      district: d.district ?? null,
      languages: d.languages.filter((l) => (LANGUAGES as readonly string[]).includes(l)),
      skills: d.skills,
      avatarKey,
      isSeller: user.isSeller || form.get("isSeller") === "on",
    },
  });
  revalidatePath("/dashboard/profile");
  revalidatePath(`/u/${user.username}`);
  return { ok: "Profile saved." };
}

export async function addPortfolioItemAction(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireSeller();
  if (!(await rateLimit(`portfolio:${user.id}`, 30, 3600))) return { error: "Too many uploads. Try again later." };
  if ((await db.portfolioItem.count({ where: { userId: user.id } })) >= 60) return { error: "Portfolio limit is 60 items." };

  const title = String(form.get("title") ?? "").trim().slice(0, 80);
  const description = String(form.get("description") ?? "").trim().slice(0, 500) || null;
  const categoryId = String(form.get("categoryId") ?? "") || null;
  const mediaType = String(form.get("mediaType"));
  if (title.length < 2) return { error: "Add a title." };
  if (categoryId && !(await db.category.findUnique({ where: { id: categoryId } }))) return { error: "Invalid category." };

  const watermark = `LankaGigs · @${user.username}`;
  try {
    if (mediaType === "VIDEO_LINK") {
      const videoUrl = safeVideoUrl(String(form.get("videoUrl") ?? ""));
      if (!videoUrl) return { error: "Paste a valid YouTube or Vimeo link." };
      await db.portfolioItem.create({ data: { userId: user.id, title, description, categoryId, mediaType: "VIDEO_LINK", videoUrl } });
    } else if (mediaType === "BEFORE_AFTER") {
      const before = form.get("before") as File;
      const after = form.get("image") as File;
      const beforeKey = await saveImage(before, { folder: "portfolio", watermark });
      const imageKey = await saveImage(after, { folder: "portfolio", watermark });
      await db.portfolioItem.create({ data: { userId: user.id, title, description, categoryId, mediaType: "BEFORE_AFTER", imageKey, beforeKey } });
    } else {
      const imageKey = await saveImage(form.get("image") as File, { folder: "portfolio", watermark });
      await db.portfolioItem.create({ data: { userId: user.id, title, description, categoryId, mediaType: "IMAGE", imageKey } });
    }
  } catch (e) {
    return { error: e instanceof UploadError ? e.message : "Upload failed." };
  }
  revalidatePath("/dashboard/portfolio");
  return { ok: "Added to your portfolio." };
}

export async function deletePortfolioItemAction(form: FormData) {
  const user = await requireUser();
  const item = await db.portfolioItem.findFirst({ where: { id: String(form.get("id")), userId: user.id } });
  if (!item) return;
  await db.portfolioItem.delete({ where: { id: item.id } });
  await deleteObject(item.imageKey);
  await deleteObject(item.beforeKey);
  revalidatePath("/dashboard/portfolio");
}

export async function submitVerificationAction(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  if (user.verification === "VERIFIED" || user.verification === "PENDING") return { error: "Already submitted." };
  if (!(await rateLimit(`verify:${user.id}`, 5, 86400))) return { error: "Too many attempts today." };
  try {
    const folder = `nic/${user.id}`;
    const nicFrontKey = await saveImage(form.get("nicFront") as File, { folder, isPrivate: true, maxSize: 2000 });
    const nicBackKey = await saveImage(form.get("nicBack") as File, { folder, isPrivate: true, maxSize: 2000 });
    const selfieKey = await saveImage(form.get("selfie") as File, { folder, isPrivate: true, maxSize: 2000 });
    await Promise.all([deleteObject(user.nicFrontKey), deleteObject(user.nicBackKey), deleteObject(user.selfieKey)]);
    await db.user.update({
      where: { id: user.id },
      data: { nicFrontKey, nicBackKey, selfieKey, verification: "PENDING", verificationNote: null },
    });
  } catch (e) {
    return { error: e instanceof UploadError ? e.message : "Upload failed." };
  }
  redirect("/dashboard/verification");
}
