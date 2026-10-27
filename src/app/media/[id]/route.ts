import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { readMediaBuffer } from "@/lib/media";

export const dynamic = "force-dynamic";

/**
 * Serves uploaded images from local disk (UPLOAD_DIR).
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

  try {
    const buffer = await readMediaBuffer(asset);
    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": asset.mimeType,
        "Content-Length": String(buffer.byteLength),
        "Cache-Control": "public, max-age=31536000, immutable",
        "Content-Disposition": "inline",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new NextResponse("Image file is missing on the server", { status: 404 });
  }
}
