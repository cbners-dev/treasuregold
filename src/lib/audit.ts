import "server-only";
import { prisma } from "@/lib/db";

/**
 * Append-only audit trail for privileged actions. Metadata is intentionally
 * limited to non-sensitive, human-readable context.
 */
export async function logAudit(input: {
  actorId?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  metadata?: Record<string, string | number | boolean | null | undefined>;
}): Promise<void> {
  try {
    let safeMetadata: string | null = null;
    if (input.metadata) {
      const json = JSON.stringify(input.metadata);
      safeMetadata = json.length > 2000 ? `${json.slice(0, 2000)}…` : json;
    }
    await prisma.auditLog.create({
      data: {
        actorId: input.actorId ?? null,
        action: input.action,
        entityType: input.entityType,
        entityId: input.entityId ?? null,
        safeMetadata,
      },
    });
  } catch (error) {
    // Auditing must never take down the user-facing action.
    console.error("Failed to write audit log", error);
  }
}
