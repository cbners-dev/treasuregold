import "server-only";
import { randomUUID } from "crypto";
import { prisma } from "@/lib/db";
import {
  deleteObject,
  deletePrefix,
  getObject,
  putObject,
  type StoredObject,
} from "@/lib/storage";

export const MAX_UPLOAD_BYTES = Math.max(1, Number(process.env.MAX_UPLOAD_MB ?? 5)) * 1024 * 1024;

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

  await putObject({
    key: storageKey,
    body: buffer,
    contentType: detected.mime,
    access: "private",
  });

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
    await deleteObject(storageKey);
    throw error;
  }
}

export async function readMediaObject(asset: { storageKey: string; url: string }): Promise<StoredObject | null> {
  if (asset.url.startsWith("http")) return { redirectTo: asset.url };
  return getObject(asset.storageKey);
}

export async function deleteMediaFile(storageKey: string) {
  await deleteObject(storageKey);
}

/* ------------------------- Application documents ------------------------- */
// Supporting documents are private: they never enter the media library, are
// stored under a per-application folder and are only served to signed-in staff.

export const APPLICATION_MAX_FILE_BYTES =
  Math.max(1, Number(process.env.MAX_APPLICATION_FILE_MB ?? 4)) * 1024 * 1024;
export const APPLICATION_MAX_FILES = 3;
export const APPLICATION_MAX_TOTAL_BYTES = 10 * 1024 * 1024;

const DOCUMENT_SIGNATURES: Array<{ mime: string; ext: string; test: (b: Buffer) => boolean }> = [
  ...SIGNATURES.filter((sig) => sig.mime !== "image/gif"),
  {
    mime: "application/pdf",
    ext: "pdf",
    test: (b) => b.length > 5 && b.toString("ascii", 0, 5) === "%PDF-",
  },
];

export function detectDocumentType(buffer: Buffer): { mime: string; ext: string } | null {
  const match = DOCUMENT_SIGNATURES.find((sig) => sig.test(buffer));
  return match ? { mime: match.mime, ext: match.ext } : null;
}

function applicationFolder(applicationId: string): string {
  const safeId = applicationId.replace(/[^a-zA-Z0-9_-]/g, "");
  if (!safeId) throw new Error("Invalid application reference.");
  return `applications/${safeId}`;
}

export async function saveApplicationDocument(input: {
  file: File;
  applicationId: string;
  label?: string;
}) {
  const { file, applicationId } = input;
  if (!file || typeof file === "string" || file.size === 0) {
    throw new Error("The uploaded document is empty.");
  }
  if (file.size > APPLICATION_MAX_FILE_BYTES) {
    throw new Error(
      `Each document must be ${Math.round(APPLICATION_MAX_FILE_BYTES / 1024 / 1024)} MB or smaller.`
    );
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const detected = detectDocumentType(buffer);
  if (!detected) {
    throw new Error("Unsupported document. Upload a PDF, JPEG, PNG or WebP file.");
  }

  const storageKey = `${applicationFolder(applicationId)}/${randomUUID()}.${detected.ext}`;

  await putObject({
    key: storageKey,
    body: buffer,
    contentType: detected.mime,
    access: "private",
  });

  return {
    storageKey,
    originalFilename: (file.name || `document.${detected.ext}`).slice(0, 180),
    mimeType: detected.mime,
    fileSize: file.size,
    label: (input.label || "Supporting document").slice(0, 80),
  };
}

export async function readApplicationDocument(doc: { storageKey: string }): Promise<StoredObject | null> {
  return getObject(doc.storageKey);
}

export async function deleteApplicationFile(storageKey: string) {
  await deleteObject(storageKey);
}

export async function deleteApplicationDirectory(applicationId: string) {
  await deletePrefix(`${applicationFolder(applicationId)}/`);
}
