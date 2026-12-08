import { CreateBucketCommand, ListBucketsCommand, S3Client } from "@aws-sdk/client-s3";

/**
 * Object storage connection, shared by the app (src/lib/storage.ts) and the
 * build-time check (scripts/check-storage.ts).
 *
 * 1. S3_* vars (e.g. Cloudflare R2): S3_BUCKET, S3_ENDPOINT, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY.
 * 2. AWS_* vars, as set by the Neon integration on Vercel: AWS_ENDPOINT_URL_S3,
 *    AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, AWS_REGION. The bucket comes from
 *    S3_BUCKET / AWS_S3_BUCKET if set; otherwise the existing bucket is found,
 *    or "lankagigs-media" is created.
 * 3. Neither: null, and files go to local disk.
 */
export const DEFAULT_BUCKET = "lankagigs-media";

export function createS3Client(): S3Client | null {
  const env = process.env;
  if (env.S3_BUCKET && env.S3_ACCESS_KEY_ID) {
    return new S3Client({
      region: env.S3_REGION ?? "auto",
      endpoint: env.S3_ENDPOINT || undefined,
      forcePathStyle: Boolean(env.S3_ENDPOINT),
      credentials: { accessKeyId: env.S3_ACCESS_KEY_ID, secretAccessKey: env.S3_SECRET_ACCESS_KEY ?? "" },
    });
  }
  if (env.AWS_ENDPOINT_URL_S3 && env.AWS_ACCESS_KEY_ID) {
    return new S3Client({
      region: env.AWS_REGION || "auto",
      endpoint: env.AWS_ENDPOINT_URL_S3,
      forcePathStyle: true,
      credentials: { accessKeyId: env.AWS_ACCESS_KEY_ID, secretAccessKey: env.AWS_SECRET_ACCESS_KEY ?? "" },
    });
  }
  return null;
}

export async function resolveBucket(client: S3Client): Promise<string> {
  const named = process.env.S3_BUCKET || process.env.AWS_S3_BUCKET;
  if (named) return named;
  const { Buckets = [] } = await client.send(new ListBucketsCommand({}));
  const names = Buckets.map((b) => b.Name).filter((n): n is string => Boolean(n));
  if (names.includes(DEFAULT_BUCKET)) return DEFAULT_BUCKET;
  if (names.length) return names[0];
  await client.send(new CreateBucketCommand({ Bucket: DEFAULT_BUCKET }));
  return DEFAULT_BUCKET;
}
