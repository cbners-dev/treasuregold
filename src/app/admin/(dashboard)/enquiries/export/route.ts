import type { NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { can, ENQUIRY_STATUSES } from "@/lib/constants";
import { prisma } from "@/lib/db";
import { logAudit } from "@/lib/audit";

export const dynamic = "force-dynamic";

function cell(value: string | null | undefined): string {
  let text = value ?? "";
  // Neutralise spreadsheet formulas so exported parent data cannot execute in Excel.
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

  const enquiries = await prisma.admissionEnquiry.findMany({
    where: {
      ...(status && ENQUIRY_STATUSES.includes(status as never) ? { status } : {}),
      ...(programme ? { programmeOfInterest: { contains: programme } } : {}),
      ...(q
        ? {
            OR: [
              { parentName: { contains: q } },
              { phone: { contains: q } },
              { email: { contains: q } },
              { childName: { contains: q } },
            ],
          }
        : {}),
    },
    orderBy: { createdAt: "desc" },
    include: { assignedTo: { select: { name: true } } },
  });

  const header = [
    "Received",
    "Parent/guardian",
    "Phone",
    "Email",
    "Child",
    "Programme",
    "Preferred contact",
    "Status",
    "Assigned to",
    "Message",
    "Consent at",
  ];

  const lines = [
    header.map(cell).join(","),
    ...enquiries.map((enquiry) =>
      [
        enquiry.createdAt.toISOString(),
        enquiry.parentName,
        enquiry.phone,
        enquiry.email,
        enquiry.childName,
        enquiry.programmeOfInterest,
        enquiry.preferredContactMethod,
        enquiry.status,
        enquiry.assignedTo?.name,
        enquiry.message,
        enquiry.consentAt.toISOString(),
      ]
        .map(cell)
        .join(",")
    ),
  ];

  await logAudit({
    actorId: user.id,
    action: "enquiries.exported",
    entityType: "AdmissionEnquiry",
    metadata: { count: enquiries.length, filters: [q ? "search" : "", status ?? "", programme].filter(Boolean).join(",") },
  });

  const date = new Date().toISOString().slice(0, 10);
  return new Response(`\uFEFF${lines.join("\r\n")}`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="treasure-gold-enquiries-${date}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
