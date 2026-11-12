import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { APPLICATION_MAX_FILE_BYTES } from "@/lib/media";
import { blobClientUploadConfigured } from "@/lib/storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SESSION_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const BLOB_PATH = /^applications\/([0-9a-f-]{36})\/[A-Za-z0-9][A-Za-z0-9._-]{0,140}$/i;

/**
 * Token exchange for browser-direct application-document uploads.
 *
 * This is a public endpoint because families are not signed in, so it is
 * deliberately narrow: private blobs only, 4 MB maximum, four content types,
 * a per-IP rate limit and a random per-form session folder. The application
 * form later verifies each blob with `head()` before attaching it.
 */
export async function POST(request: Request) {
  if (!blobClientUploadConfigured()) {
    return NextResponse.json(
      { error: "Browser uploads are not configured (BLOB_READ_WRITE_TOKEN is missing)." },
      { status: 501 }
    );
  }

  const ip = clientIp(await headers());
  const limit = rateLimit(`application-upload:${ip}`, 40, 60 * 60 * 1000);
  if (!limit.ok) {
    return NextResponse.json(
      { error: "Too many uploads from this connection. Please try again later." },
      { status: 429 }
    );
  }

  let body: HandleUploadBody;
  try {
    body = (await request.json()) as HandleUploadBody;
  } catch {
    return NextResponse.json({ error: "Invalid upload request." }, { status: 400 });
  }

  try {
    const jsonResponse = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname, clientPayload) => {
        const match = BLOB_PATH.exec(pathname);
        if (!match) throw new Error("Invalid upload path.");

        let payload: { sessionId?: unknown } = {};
        try {
          payload = clientPayload ? JSON.parse(clientPayload) : {};
        } catch {
          throw new Error("Invalid upload payload.");
        }

        if (typeof payload.sessionId !== "string" || !SESSION_ID.test(payload.sessionId)) {
          throw new Error("Missing upload session.");
        }
        if (match[1].toLowerCase() !== payload.sessionId.toLowerCase()) {
          throw new Error("Upload session mismatch.");
        }

        return {
          allowedContentTypes: ["application/pdf", "image/jpeg", "image/png", "image/webp"],
          maximumSizeInBytes: APPLICATION_MAX_FILE_BYTES,
          addRandomSuffix: true,
          allowOverwrite: false,
          tokenPayload: JSON.stringify({ sessionId: payload.sessionId }),
        };
      },
      onUploadCompleted: async () => {
        // The application action verifies and records the blob when the form
        // is submitted, so nothing is written here.
      },
    });

    return NextResponse.json(jsonResponse);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Upload failed." },
      { status: 400 }
    );
  }
}
