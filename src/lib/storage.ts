import "server-only";
import { randomBytes } from "node:crypto";
import { mkdir, readFile, writeFile, unlink } from "node:fs/promises";
import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import path from "node:path";
import sharp from "sharp";
import { MAX_FILE_BYTES, MAX_FILE_MB, MAX_UPLOAD_BYTES, MAX_UPLOAD_MB } from "./constants";

/**
 * File storage. Keys starting with "pub/" are public (portfolio, gig images,
 * avatars). Keys starting with "priv/" are only served after an access check
 * in /api/files (NIC scans, bank slips, order deliveries).
 *
 * When S3_BUCKET is set (e.g. Cloudflare R2 on Vercel) files go to that
 * private bucket; otherwise they're stored on local disk under STORAGE_DIR.
 * Either way they are always served through /api/files.
 */
const ROOT = path.resolve(process.env.STORAGE_DIR ?? "./storage");

function resolveKey(key: string) {
  if (!/^(pub|priv)\/[a-z0-9/_-]+\.[a-z0-9]+$/i.test(key) || key.includes("..")) {
    throw new Error("Invalid storage key");
  }
  const full = path.join(ROOT, key);
  if (!full.startsWith(ROOT + path.sep)) throw new Error("Invalid storage key");
  return full;
}

const s3 = process.env.S3_BUCKET
  ? new S3Client({
      region: process.env.S3_REGION ?? "auto",
      endpoint: process.env.S3_ENDPOINT || undefined,
      forcePathStyle: Boolean(process.env.S3_ENDPOINT),
      credentials: {
        accessKeyId: process.env.S3_ACCESS_KEY_ID ?? "",
        secretAccessKey: process.env.S3_SECRET_ACCESS_KEY ?? "",
      },
    })
  : null;

async function put(key: string, data: Buffer) {
  const full = resolveKey(key);
  if (s3) {
    await s3.send(new PutObjectCommand({ Bucket: process.env.S3_BUCKET, Key: key, Body: data }));
    return key;
  }
  await mkdir(path.dirname(full), { recursive: true });
  await writeFile(full, data);
  return key;
}

export async function readObject(key: string): Promise<Buffer> {
  const full = resolveKey(key);
  if (s3) {
    const res = await s3.send(new GetObjectCommand({ Bucket: process.env.S3_BUCKET, Key: key }));
    return Buffer.from(await res.Body!.transformToByteArray());
  }
  return readFile(full);
}

export async function deleteObject(key: string | null | undefined) {
  if (!key) return;
  const full = resolveKey(key);
  if (s3) {
    await s3.send(new DeleteObjectCommand({ Bucket: process.env.S3_BUCKET, Key: key })).catch(() => {});
    return;
  }
  await unlink(full).catch(() => {});
}

function newId() {
  return randomBytes(12).toString("hex");
}

export class UploadError extends Error {}

type ImageOptions = {
  folder: string;
  isPrivate?: boolean;
  maxSize?: number;
  watermark?: string;
};

/**
 * Validates an uploaded image by decoding it (not by trusting the extension
 * or MIME type), re-encodes it to WebP which strips EXIF/GPS metadata, and
 * optionally stamps a watermark.
 */
export async function saveImage(file: File, opts: ImageOptions) {
  if (!(file instanceof File) || file.size === 0) throw new UploadError("Please choose an image.");
  if (file.size > MAX_UPLOAD_BYTES) throw new UploadError(`Image must be ${MAX_UPLOAD_MB} MB or smaller.`);
  const input = Buffer.from(await file.arrayBuffer());

  let meta: sharp.Metadata;
  try {
    meta = await sharp(input).metadata();
  } catch {
    throw new UploadError("That file is not a valid image.");
  }
  if (!meta.format || !["jpeg", "png", "webp", "heif", "avif"].includes(meta.format)) {
    throw new UploadError("Only JPG, PNG, WEBP or HEIC images are allowed.");
  }
  if ((meta.width ?? 0) * (meta.height ?? 0) > 60_000_000) throw new UploadError("Image is too large.");

  const maxSize = opts.maxSize ?? 1800;
  let img = sharp(input).rotate().resize(maxSize, maxSize, { fit: "inside", withoutEnlargement: true });

  if (opts.watermark) {
    const { data, info } = await img.toBuffer({ resolveWithObject: true });
    const fontSize = Math.max(14, Math.round(info.width / 28));
    const text = escapeXml(opts.watermark);
    const svg = Buffer.from(
      `<svg width="${info.width}" height="${info.height}" xmlns="http://www.w3.org/2000/svg">
        <text x="${info.width - fontSize}" y="${info.height - fontSize}" text-anchor="end"
          font-family="sans-serif" font-weight="bold" font-size="${fontSize}"
          fill="white" fill-opacity="0.55" stroke="black" stroke-opacity="0.25" stroke-width="1">${text}</text>
      </svg>`,
    );
    img = sharp(data).composite([{ input: svg, top: 0, left: 0 }]);
  }

  const out = await img.webp({ quality: 82 }).toBuffer();
  const key = `${opts.isPrivate ? "priv" : "pub"}/${opts.folder}/${newId()}.webp`;
  return put(key, out);
}

/** Delivery / requirement attachments: images, PDF, ZIP, MP4 (checked by magic bytes). */
export async function savePrivateFile(file: File, folder: string) {
  if (!(file instanceof File) || file.size === 0) throw new UploadError("Empty file.");
  if (file.size > MAX_FILE_BYTES) throw new UploadError(`Files must be ${MAX_FILE_MB} MB or smaller. Share bigger files with a Google Drive link.`);
  const buf = Buffer.from(await file.arrayBuffer());
  const ext = sniff(buf);
  if (!ext) throw new UploadError("Allowed file types: JPG, PNG, WEBP, PDF, ZIP, MP4.");
  if (ext === "img") return saveImage(file, { folder, isPrivate: true, maxSize: 4000 });
  return put(`priv/${folder}/${newId()}.${ext}`, buf);
}

function sniff(b: Buffer): string | null {
  if (b.subarray(0, 5).toString("latin1") === "%PDF-") return "pdf";
  if (b[0] === 0x50 && b[1] === 0x4b && b[2] === 0x03 && b[3] === 0x04) return "zip";
  if (b.subarray(4, 8).toString("latin1") === "ftyp") {
    const brand = b.subarray(8, 12).toString("latin1");
    if (/^(isom|iso2|mp41|mp42|avc1|M4V |dash)/.test(brand)) return "mp4";
    return "img"; // heic/avif
  }
  if (b[0] === 0xff && b[1] === 0xd8) return "img";
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "img";
  if (b.subarray(0, 4).toString("latin1") === "RIFF" && b.subarray(8, 12).toString("latin1") === "WEBP") return "img";
  return null;
}

function escapeXml(s: string) {
  return s.replace(/[<>&'"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;" })[c]!);
}

export function filesFrom(form: FormData, name: string) {
  return form.getAll(name).filter((f): f is File => f instanceof File && f.size > 0);
}
