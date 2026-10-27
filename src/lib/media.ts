import "server-only";
import { randomUUID } from "crypto";
import { mkdir, readFile, unlink, writeFile } from "fs/promises";
import path from "path";
import { prisma } from "@/lib/db";

export const MAX_UPLOAD_BYTES = Math.max(1, Number(process.env.MAX_UPLOAD_MB ?? 5)) * 1024 * 1024;

export function uploadDir(): string {
  return path.resolve(process.cwd(), process.env.UPLOAD_DIR ?? "uploads");
}

const SIGNATURES: Array<{ mime: string; ext: string; test: (b: Buffer) => boolean }> = [
  { mime: "image/jpeg", ext: "jpg", test: (b) => b.length > 2 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  {
    mime: "image/png",
    ext: "png",
    test: (b) =>
      b.length > 7 &&
      b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 &&
      b[4] === 0x0d && b[5] === 0x0a && b[6] === 0x1a && b[7] === 0x0a,
  },
  {
    mime: "image/webp",
    ext: "webp",
    test: (b) =>
      b.length > 11 &&
      b.toString("ascii", 0, 4) === "RIFF" &&
      b.toString("ascii", 8, 12) === "WEBP",
  },
  {
    mime: "image/gif",
    ext: "gif",
    test: (b) => b.length > 5 && (b.toString("ascii", 0, 6) === "GIF87a" || b.toString("ascii", 0, 6) === "GIF89a"),
  },
];

export function detectImageType(buffer: Buffer): { mime: string; ext: string } | null {
  const match = SIGNATURES.find((sig) => sig.test(buffer));
  return match ? { mime: match.mime, ext: match.ext } : null;
}

export function mediaPublicUrl(assetId: string): string {
  return `/media/${assetId}`;
}

export async function saveImageUpload(input: {
  file: File;
  uploadedById?: string | null;
  altText?: string | null;
}) {
  const { file } = input;
  if (!file || typeof file === "string" || file.size === 0) {
    throw new Error("Please choose an image to upload.");
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error(`Images must be ${Math.round(MAX_UPLOAD_BYTES / 1024 / 1024)} MB or smaller.`);
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const detected = detectImageType(buffer);
  if (!detected) {
    throw new Error("Unsupported file. Upload a JPEG, PNG, WebP or GIF image.");
  }

  const id = randomUUID();
  const storageKey = `${id}.${detected.ext}`;
  const dir = uploadDir();
  await mkdir(dir, { recursive: true });
  const filePath = path.join(dir, storageKey);

  await writeFile(filePath, buffer, { flag: "wx" });

  try {
    return await prisma.mediaAsset.create({
      data: {
        id,
        storageKey,
        url: "",
        originalFilename: (file.name || `upload.${detected.ext}`).slice(0, 180),
        mimeType: detected.mime,
        fileSize: file.size,
        altText: input.altText?.slice(0, 240) || null,
        uploadedById: input.uploadedById ?? null,
      },
    });
  } catch (error) {
    await unlink(filePath).catch(() => undefined);
    throw error;
  }
}

export async function resolveMediaFile(asset: { storageKey: string; url: string }) {
  if (asset.url.startsWith("http")) return { redirectTo: asset.url };
  const safeName = path.basename(asset.storageKey);
  return { filePath: path.join(uploadDir(), safeName) };
}

export async function deleteMediaFile(storageKey: string) {
  if (!storageKey) return;
  const safeName = path.basename(storageKey);
  await unlink(path.join(uploadDir(), safeName)).catch(() => undefined);
}

export async function readMediaBuffer(asset: { storageKey: string }) {
  return readFile(path.join(uploadDir(), path.basename(asset.storageKey)));
}
