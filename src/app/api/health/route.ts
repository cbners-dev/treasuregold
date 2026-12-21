import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

// Lightweight liveness/readiness probe for Docker and uptime monitors.
// It deliberately reveals nothing beyond "the app and database answered".
export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return Response.json(
      { status: "ok", database: "ok", time: new Date().toISOString() },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return Response.json(
      {
        status: "degraded",
        database: "unavailable",
        error: error instanceof Error ? error.message.slice(0, 600) : String(error).slice(0, 600),
        time: new Date().toISOString(),
      },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    );
  }
}
