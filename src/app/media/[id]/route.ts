import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { readMediaObject } from "@/lib/media";
import { storedBodyInit } from "@/lib/storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Serves uploaded images from local disk (UPLOAD_DIR) or a private Vercel Blob
 * store.
 *
 * Files are deliberately stored outside /public so that uploads cannot be
 * executed or listed, and every request is checked against the database.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const asset = await prisma.mediaAsset.findUnique({ where: { id } });
  if (!asset) {
    return new NextResponse("Image not found", { status: 404 });
  }

  if (asset.url.startsWith("http")) {
    return NextResponse.redirect(asset.url);
  }

  const object = await readMediaObject(asset);
  if (!object) {
    return new NextResponse("Image file is missing on the server", { status: 404 });
  }
  if ("redirectTo" in object) {
    return NextResponse.redirect(object.redirectTo);
  }

  const headers: Record<string, string> = {
    "Content-Type": object.contentType ?? asset.mimeType,
    "Cache-Control": "public, max-age=3600, s-maxage=86400",
    "Content-Disposition": "inline",
    "X-Content-Type-Options": "nosniff",
  };
  if (object.size) headers["Content-Length"] = String(object.size);

  return new NextResponse(storedBodyInit(object), { status: 200, headers });
}
