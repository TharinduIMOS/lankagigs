// Build-time check: can the app write, read and delete in object storage?
// Prints the bucket name and the result; never prints credentials.
import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand } from "@aws-sdk/client-s3";
import { createS3Client, resolveBucket } from "../src/lib/storage-config";

async function main() {
  const client = createS3Client();
  if (!client) {
    console.log("Storage: no object storage configured; uploads use local disk (will fail on Vercel).");
    return;
  }
  const Bucket = await resolveBucket(client);
  const Key = "pub/healthcheck/build.txt";
  await client.send(new PutObjectCommand({ Bucket, Key, Body: "ok" }));
  const res = await client.send(new GetObjectCommand({ Bucket, Key }));
  const body = await res.Body!.transformToString();
  await client.send(new DeleteObjectCommand({ Bucket, Key }));
  if (body !== "ok") throw new Error("read back a different value");
  console.log(`Storage OK: bucket "${Bucket}" (write, read, delete)`);
}

main().catch((e) => {
  console.error(`Storage check FAILED: ${e?.name ?? ""} ${e?.message ?? e}`);
  process.exit(1);
});
