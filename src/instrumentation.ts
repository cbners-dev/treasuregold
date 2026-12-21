export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { assertProductionEnv } = await import("@/lib/env");
  try {
    assertProductionEnv();
  } catch (error) {
    // The school portal is Supabase-only and must remain reachable even when
    // the website CMS (Prisma/Blob) production settings are not configured.
    // Keep the diagnostic visible without taking every route down with a 500.
    console.error("[startup] Production environment check failed:", error);
  }
}
