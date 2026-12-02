"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { PackageTier } from "@prisma/client";
import { db } from "@/lib/db";
import { requireSeller } from "@/lib/auth";
import { DISTRICTS } from "@/lib/constants";
import { getSettings } from "@/lib/settings";
import { deleteObject, filesFrom, saveImage, UploadError } from "@/lib/storage";
import { firstError, gigSchema } from "@/lib/validation";
import { rateLimit } from "@/lib/rate-limit";
import type { FormState } from "./types";

function readPackage(form: FormData, prefix: string) {
  if (prefix !== "basic" && form.get(`${prefix}.enabled`) !== "on") return undefined;
  return {
    name: form.get(`${prefix}.name`),
    description: form.get(`${prefix}.description`),
    priceLkr: form.get(`${prefix}.priceLkr`),
    deliveryDays: form.get(`${prefix}.deliveryDays`),
    revisions: form.get(`${prefix}.revisions`),
  };
}

export async function saveGigAction(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireSeller();
  if (!(await rateLimit(`gig-save:${user.id}`, 30, 3600))) return { error: "Too many changes. Try again later." };

  const gigId = String(form.get("gigId") ?? "") || null;
  const existing = gigId ? await db.gig.findFirst({ where: { id: gigId, sellerId: user.id } }) : null;
  if (gigId && !existing) return { error: "Gig not found." };
  if (!gigId && (await db.gig.count({ where: { sellerId: user.id } })) >= 20) return { error: "You can have up to 20 gigs." };

  const parsed = gigSchema.safeParse({
    title: form.get("title"),
    categoryId: form.get("categoryId"),
    description: form.get("description"),
    tags: form.get("tags") ?? "",
    serviceArea: form.getAll("serviceArea"),
    basic: readPackage(form, "basic"),
    standard: readPackage(form, "standard"),
    premium: readPackage(form, "premium"),
  });
  if (!parsed.success) return { error: firstError(parsed.error) };
  const d = parsed.data;
  if (!(await db.category.findUnique({ where: { id: d.categoryId } }))) return { error: "Choose a category." };

  let coverKey = existing?.coverKey ?? null;
  let galleryKeys = existing?.galleryKeys ?? [];
  const watermark = `LankaGigs · @${user.username}`;
  try {
    const cover = form.get("cover");
    if (cover instanceof File && cover.size > 0) {
      const newKey = await saveImage(cover, { folder: "gigs", watermark });
      await deleteObject(coverKey);
      coverKey = newKey;
    }
    const gallery = filesFrom(form, "gallery");
    if (gallery.length) {
      if (gallery.length > 5) return { error: "Up to 5 gallery images." };
      const keys = [];
      for (const f of gallery) keys.push(await saveImage(f, { folder: "gigs", watermark }));
      await Promise.all(galleryKeys.map(deleteObject));
      galleryKeys = keys;
    }
  } catch (e) {
    return { error: e instanceof UploadError ? e.message : "Upload failed." };
  }
  if (!coverKey) return { error: "Add a cover image." };

  const { requireGigApproval } = await getSettings();
  const status = requireGigApproval && user.role !== "ADMIN" ? "PENDING" : "ACTIVE";
  const packages = (
    [
      ["BASIC", d.basic],
      ["STANDARD", d.standard],
      ["PREMIUM", d.premium],
    ] as const
  ).filter((p): p is [PackageTier, NonNullable<typeof d.basic>] => Boolean(p[1]));

  const data = {
    title: d.title,
    categoryId: d.categoryId,
    description: d.description,
    tags: d.tags,
    serviceArea: d.serviceArea.filter((a) => (DISTRICTS as readonly string[]).includes(a)),
    coverKey,
    galleryKeys,
    status,
    adminNote: null,
  } as const;

  const id = await db.$transaction(async (tx) => {
    const gig = existing
      ? await tx.gig.update({ where: { id: existing.id }, data })
      : await tx.gig.create({ data: { ...data, sellerId: user.id } });
    const keepTiers = packages.map(([t]) => t);
    // Packages that already have orders are kept (orders reference them); others are removed.
    await tx.gigPackage.deleteMany({ where: { gigId: gig.id, tier: { notIn: keepTiers }, orders: { none: {} } } });
    for (const [tier, p] of packages) {
      await tx.gigPackage.upsert({
        where: { gigId_tier: { gigId: gig.id, tier } },
        create: { gigId: gig.id, tier, ...p },
        update: p,
      });
    }
    return gig.id;
  });

  revalidatePath("/dashboard/gigs");
  redirect(`/dashboard/gigs?saved=${id}`);
}

export async function toggleGigPauseAction(form: FormData) {
  const user = await requireSeller();
  const gig = await db.gig.findFirst({ where: { id: String(form.get("id")), sellerId: user.id } });
  if (!gig || !["ACTIVE", "PAUSED"].includes(gig.status)) return;
  await db.gig.update({ where: { id: gig.id }, data: { status: gig.status === "ACTIVE" ? "PAUSED" : "ACTIVE" } });
  revalidatePath("/dashboard/gigs");
}

export async function deleteGigAction(form: FormData) {
  const user = await requireSeller();
  const gig = await db.gig.findFirst({ where: { id: String(form.get("id")), sellerId: user.id }, include: { _count: { select: { orders: true } } } });
  if (!gig) return;
  if (gig._count.orders > 0) {
    await db.gig.update({ where: { id: gig.id }, data: { status: "PAUSED" } });
  } else {
    await db.gig.delete({ where: { id: gig.id } });
    await deleteObject(gig.coverKey);
    await Promise.all(gig.galleryKeys.map(deleteObject));
  }
  revalidatePath("/dashboard/gigs");
}
