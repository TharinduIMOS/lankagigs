import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { readObject } from "@/lib/storage";

const TYPES: Record<string, string> = {
  webp: "image/webp",
  pdf: "application/pdf",
  zip: "application/zip",
  mp4: "video/mp4",
};

async function canRead(key: string) {
  if (key.startsWith("pub/")) return true;
  const user = await getCurrentUser();
  if (!user) return false;
  if (user.role === "ADMIN") return true;
  const [, folder, ownerId] = key.split("/");
  if (folder === "nic") return ownerId === user.id;
  if (folder === "orders" || folder === "slips") {
    const order = await db.order.findUnique({ where: { id: ownerId }, select: { buyerId: true, sellerId: true } });
    if (!order) return false;
    return folder === "slips" ? order.buyerId === user.id : order.buyerId === user.id || order.sellerId === user.id;
  }
  return false;
}

export async function GET(_req: Request, { params }: { params: Promise<{ key: string[] }> }) {
  const key = (await params).key.join("/");
  if (!(await canRead(key))) return new NextResponse("Not found", { status: 404 });
  let data: Buffer;
  try {
    data = await readObject(key);
  } catch {
    return new NextResponse("Not found", { status: 404 });
  }
  const ext = key.split(".").pop()!.toLowerCase();
  const isPublic = key.startsWith("pub/");
  const headers: Record<string, string> = {
    "Content-Type": TYPES[ext] ?? "application/octet-stream",
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": isPublic ? "public, max-age=31536000, immutable" : "private, no-store",
    "Content-Security-Policy": "default-src 'none'; img-src 'self'; media-src 'self'; sandbox",
  };
  if (ext !== "webp" && ext !== "mp4") headers["Content-Disposition"] = `attachment; filename="lankagigs-${key.split("/").pop()}"`;
  return new NextResponse(new Uint8Array(data), { headers });
}
