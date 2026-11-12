import { getCurrentUser } from "@/lib/auth";
import { can } from "@/lib/constants";
import { prisma } from "@/lib/db";
import { readApplicationDocument } from "@/lib/media";
import { logAudit } from "@/lib/audit";
import { storedBodyInit } from "@/lib/storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string; documentId: string }> }
) {
  const user = await getCurrentUser();
  if (!user || !can(user.role, "enquiries:read")) {
    return new Response("Forbidden", { status: 403 });
  }

  const { id, documentId } = await params;
  const document = await prisma.applicationDocument.findFirst({
    where: { id: documentId, applicationId: id },
  });
  if (!document) return new Response("Document not found", { status: 404 });

  let object;
  try {
    object = await readApplicationDocument(document);
  } catch {
    return new Response("The stored file could not be read.", { status: 410 });
  }
  if (!object) {
    return new Response("The stored file could not be read.", { status: 410 });
  }
  if ("redirectTo" in object) {
    return Response.redirect(object.redirectTo, 302);
  }

  await logAudit({
    actorId: user.id,
    action: "application_document.downloaded",
    entityType: "ApplicationDocument",
    entityId: document.id,
    metadata: { applicationId: id },
  });

  const fallback = document.originalFilename.replace(/[^\w.\- ]+/g, "_").slice(0, 120) || "document";
  const encoded = encodeURIComponent(document.originalFilename || fallback);

  return new Response(storedBodyInit(object), {
    headers: {
      "Content-Type": document.mimeType,
      "Content-Length": String(object.size ?? document.fileSize),
      "Content-Disposition": `attachment; filename="${fallback}"; filename*=UTF-8''${encoded}`,
      "Cache-Control": "no-store, private",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
