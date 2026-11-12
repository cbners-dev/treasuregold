import type { NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { APPLICATION_STATUSES, can } from "@/lib/constants";
import { prisma } from "@/lib/db";
import { logAudit } from "@/lib/audit";

export const dynamic = "force-dynamic";

function cell(value: string | null | undefined): string {
  let text = value ?? "";
  // Neutralise spreadsheet formulas so exported family data cannot execute in Excel.
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user || !can(user.role, "enquiries:export")) {
    return new Response("Forbidden", { status: 403 });
  }

  const params = request.nextUrl.searchParams;
  const q = (params.get("q") ?? "").trim();
  const status = params.get("status");
  const programme = (params.get("programme") ?? "").trim();

  const applications = await prisma.admissionApplication.findMany({
    where: {
      ...(status && APPLICATION_STATUSES.includes(status as never) ? { status } : {}),
      ...(programme ? { programmeOfInterest: { contains: programme } } : {}),
      ...(q
        ? {
            OR: [
              { reference: { contains: q } },
              { parentName: { contains: q } },
              { phone: { contains: q } },
              { email: { contains: q } },
              { childName: { contains: q } },
            ],
          }
        : {}),
    },
    orderBy: { createdAt: "desc" },
    include: {
      assignedTo: { select: { name: true } },
      _count: { select: { documents: true } },
    },
  });

  const header = [
    "Reference",
    "Received",
    "Parent/guardian",
    "Relationship",
    "Phone",
    "Email",
    "Preferred contact",
    "Child",
    "Date of birth",
    "Gender",
    "Programme",
    "Previous school",
    "Current class",
    "Medical notes",
    "Additional notes",
    "Status",
    "Assigned to",
    "Documents",
    "Consent at",
  ];

  const lines = [
    header.map(cell).join(","),
    ...applications.map((application) =>
      [
        application.reference,
        application.createdAt.toISOString(),
        application.parentName,
        application.relationship,
        application.phone,
        application.email,
        application.preferredContactMethod,
        application.childName,
        application.childDateOfBirth ? application.childDateOfBirth.toISOString().slice(0, 10) : null,
        application.childGender,
        application.programmeOfInterest,
        application.previousSchool,
        application.currentClass,
        application.medicalNotes,
        application.additionalNotes,
        application.status,
        application.assignedTo?.name,
        String(application._count.documents),
        application.consentAt.toISOString(),
      ]
        .map(cell)
        .join(",")
    ),
  ];

  await logAudit({
    actorId: user.id,
    action: "applications.exported",
    entityType: "AdmissionApplication",
    metadata: { count: applications.length, filters: [q ? "search" : "", status ?? "", programme].filter(Boolean).join(",") },
  });

  const date = new Date().toISOString().slice(0, 10);
  return new Response(`\uFEFF${lines.join("\r\n")}`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="treasure-gold-applications-${date}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
