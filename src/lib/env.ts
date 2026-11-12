import "server-only";

/**
 * Fail fast on production misconfiguration instead of shipping a site that
 * silently signs everyone out or writes uploads to a temporary folder.
 * Development stays frictionless: this only runs when NODE_ENV=production.
 */
export function assertProductionEnv(): void {
  if (process.env.NODE_ENV !== "production") return;
  // `next build` also sets NODE_ENV=production; only enforce at runtime.
  if (process.env.NEXT_PHASE === "phase-production-build") return;

  const problems: string[] = [];
  const warnings: string[] = [];

  if (!process.env.DATABASE_URL) {
    problems.push("DATABASE_URL is required in production.");
  }

  const secret = process.env.AUTH_SECRET ?? "";
  if (secret.length < 32) {
    problems.push("AUTH_SECRET is missing or shorter than 32 characters. Generate one with: node -e \"console.log(require('crypto').randomBytes(32).toString('hex'))\"");
  } else if (/change|secret|example|dev|test/i.test(secret)) {
    warnings.push("AUTH_SECRET looks like a placeholder. Use a fresh random value in production.");
  }

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "";
  if (!siteUrl) {
    problems.push("NEXT_PUBLIC_SITE_URL is required in production (for canonical URLs, sitemaps and emails).");
  } else if (!siteUrl.startsWith("https://")) {
    warnings.push("NEXT_PUBLIC_SITE_URL is not HTTPS. The site is configured to upgrade insecure requests.");
  }

  if (!process.env.UPLOAD_DIR && !process.env.VERCEL) {
    warnings.push("UPLOAD_DIR is not set; uploads will go to ./uploads. Mount a persistent volume there.");
  }

  if (process.env.VERCEL) {
    if (!process.env.BLOB_STORE_ID && !process.env.BLOB_READ_WRITE_TOKEN) {
      problems.push(
        "Vercel has no persistent disk. Connect a private Vercel Blob store and set BLOB_STORE_ID (and BLOB_READ_WRITE_TOKEN for browser uploads)."
      );
    }
    if (!process.env.BLOB_READ_WRITE_TOKEN) {
      problems.push(
        "BLOB_READ_WRITE_TOKEN is missing. Browser-direct application document uploads need the Blob store's read-write token; add it to the store connection."
      );
    }
    if (Number(process.env.MAX_UPLOAD_MB ?? 5) > 4) {
      warnings.push(
        "MAX_UPLOAD_MB is above 4 on Vercel; requests over 4.5 MB are rejected before reaching the app. Set MAX_UPLOAD_MB=4."
      );
    }
  }

  if (process.env.ADMIN_PASSWORD === "ChangeMe!2026") {
    warnings.push("ADMIN_PASSWORD is still the development default. Change it before running the production seed.");
  }

  if (process.env.RESEND_API_KEY && !process.env.SCHOOL_NOTIFY_EMAIL) {
    warnings.push("RESEND_API_KEY is set but SCHOOL_NOTIFY_EMAIL is missing, so no email alerts will be sent.");
  }

  for (const warning of warnings) {
    console.warn(`[env] ${warning}`);
  }

  if (problems.length) {
    throw new Error(`Invalid production configuration:\n- ${problems.join("\n- ")}`);
  }
}
