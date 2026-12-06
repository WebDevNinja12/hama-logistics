/**
 * File uploads via Vercel Blob only – never write to local disk.
 */
import { put } from "@vercel/blob";

export async function uploadToBlob(
  file: File | Buffer,
  opts: { filename: string; contentType?: string; access?: "public" }
) {
  const token = process.env.BLOB_READ_WRITE_TOKEN;
  if (!token) {
    // Fallback for local/dev without Blob: store as data URL is not supported for large files
    throw new Error("BLOB_READ_WRITE_TOKEN is not configured");
  }
  const blob = await put(opts.filename, file, {
    access: opts.access || "public",
    contentType: opts.contentType,
    token,
  });
  return { url: blob.url, pathname: blob.pathname };
}

export function safeFilename(name: string) {
  return name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 120);
}
