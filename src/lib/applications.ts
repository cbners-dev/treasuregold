import "server-only";
import { randomInt } from "crypto";
import { prisma } from "@/lib/db";

// Ambiguous characters (0/O, 1/I) are omitted so families can read the
// reference back over the phone without mistakes.
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function randomBlock(length: number): string {
  let value = "";
  for (let index = 0; index < length; index += 1) {
    value += ALPHABET[randomInt(ALPHABET.length)];
  }
  return value;
}

export function buildApplicationReference(year = new Date().getFullYear()): string {
  return `TGA-${year}-${randomBlock(6)}`;
}

export async function generateApplicationReference(): Promise<string> {
  for (let attempt = 0; attempt < 12; attempt += 1) {
    const reference = buildApplicationReference();
    const existing = await prisma.admissionApplication.findUnique({
      where: { reference },
      select: { id: true },
    });
    if (!existing) return reference;
  }
  // Extremely unlikely; fall back to a longer block rather than failing a family.
  return `TGA-${new Date().getFullYear()}-${randomBlock(10)}`;
}
