#!/usr/bin/env node
// Derive a PostgreSQL copy of the Prisma schema at deploy time.
//
// The canonical schema stays on SQLite so `npm run dev` works on a laptop with
// no database server. Production builds generate a Postgres-flavoured copy and
// point Prisma at it with --schema. Model definitions are never duplicated by
// hand: this script only rewrites the datasource provider.

import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const source = path.join(root, "prisma", "schema.prisma");
const target = path.join(root, "prisma", "schema.postgres.prisma");

const schema = await readFile(source, "utf8");

if (!/provider\s*=\s*"sqlite"/.test(schema)) {
  console.error('prisma/schema.prisma does not declare provider = "sqlite".');
  process.exit(1);
}

const banner = `// GENERATED FILE — do not edit.
// Created by scripts/build-postgres-schema.mjs from prisma/schema.prisma.
// Used only for production builds and migrations (PostgreSQL).

`;

const output = banner + schema.replace(/provider\s*=\s*"sqlite"/, 'provider = "postgresql"');

await writeFile(target, output, "utf8");
console.log(`Wrote ${path.relative(root, target)} (provider: postgresql)`);
