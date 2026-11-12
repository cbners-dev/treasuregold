import "server-only";
import path from "path";
import { mkdir, readFile, rm, unlink, writeFile } from "fs/promises";
import { del, get, head, list, put } from "@vercel/blob";

/**
 * Storage adapter.
 *
 * - VPS / local development: files live under UPLOAD_DIR on disk.
 * - Vercel: files live in a **private** Vercel Blob store. Vercel has no
 *   persistent disk, so this is mandatory there.
 *
 * Public images are still addressed as /media/<id>; the route streams them
 * from whichever backend is configured. Application documents are always
 * private and only streamed through an authenticated admin route.
 */

export type StorageAccess = "private" | "public";

export type StoredObject =
  | { redirectTo: string }
  | { body: ReadableStream<Uint8Array> | Uint8Array; contentType?: string; size?: number };

/** Convert a stored object body into a valid fetch BodyInit. */
export function storedBodyInit(object: Extract<StoredObject, { body: unknown }>): BodyInit {
  const body = object.body;
  if (body instanceof Uint8Array) {
    return body.buffer.slice(body.byteOffset, body.byteOffset + body.byteLength) as ArrayBuffer;
  }
  return body as BodyInit;
}

export function blobConfigured(): boolean {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);
}

/** Client (browser) uploads additionally need the static read-write token. */
export function blobClientUploadConfigured(): boolean {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN);
}

export function storageMode(): "blob" | "local" {
  return blobConfigured() ? "blob" : "local";
}

function localRoot(): string {
  return path.resolve(process.cwd(), process.env.UPLOAD_DIR ?? "uploads");
}

function keySegments(key: string): string[] {
  const parts = key.split("/").filter(Boolean);
  if (!parts.length) throw new Error("Invalid storage key.");
  for (const part of parts) {
    if (part === "." || part === ".." || part !== path.basename(part)) {
      throw new Error("Invalid storage key.");
    }
  }
  return parts;
}

function localPath(key: string): string {
  return path.join(localRoot(), ...keySegments(key));
}

function requireAvailableBackend(): void {
  if (blobConfigured()) return;
  if (process.env.VERCEL) {
    throw new Error(
      "Object storage is not configured. Connect a private Vercel Blob store and set BLOB_STORE_ID (and BLOB_READ_WRITE_TOKEN for browser uploads)."
    );
  }
}

export async function putObject(input: {
  key: string;
  body: Buffer;
  contentType: string;
  access: StorageAccess;
}): Promise<void> {
  requireAvailableBackend();

  if (blobConfigured()) {
    await put(input.key, new Blob([new Uint8Array(input.body)]), {
      access: input.access,
      contentType: input.contentType,
      addRandomSuffix: false,
      allowOverwrite: true,
    });
    return;
  }

  const target = localPath(input.key);
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, input.body, { flag: "wx" });
}

export async function getObject(key: string, access: StorageAccess = "private"): Promise<StoredObject | null> {
  requireAvailableBackend();

  if (blobConfigured()) {
    try {
      const result = await get(key, { access });
      if (!result || result.statusCode !== 200 || !result.stream) return null;
      return {
        body: result.stream,
        contentType: result.blob.contentType ?? undefined,
        size: result.blob.size ?? undefined,
      };
    } catch {
      return null;
    }
  }

  try {
    const buffer = await readFile(localPath(key));
    return { body: new Uint8Array(buffer), size: buffer.byteLength };
  } catch {
    return null;
  }
}

/** Blob metadata, used to verify browser-direct uploads before attaching them. */
export async function headObject(key: string) {
  if (!blobConfigured()) return null;
  try {
    return await head(key);
  } catch {
    return null;
  }
}

export async function deleteObject(key: string): Promise<void> {
  if (blobConfigured()) {
    await del(key).catch(() => undefined);
    return;
  }
  await unlink(localPath(key)).catch(() => undefined);
}

/** Remove every blob under a prefix (used when an application is deleted). */
export async function deletePrefix(prefix: string): Promise<void> {
  if (blobConfigured()) {
    let cursor: string | undefined;
    do {
      const result = await list({ prefix, cursor, limit: 1000 });
      if (result.blobs.length) {
        await del(result.blobs.map((blob) => blob.url)).catch(() => undefined);
      }
      cursor = result.hasMore ? result.cursor : undefined;
    } while (cursor);
    return;
  }

  await rm(path.join(localRoot(), ...keySegments(prefix)), { recursive: true, force: true }).catch(
    () => undefined
  );
}
