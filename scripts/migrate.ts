/* Run with: npm run db:migrate   (needs DATABASE_URL in your shell or .env.local) */
import { readFileSync } from "node:fs";
import { neon } from "@neondatabase/serverless";

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  const sql = neon(url);
  const statements = readFileSync("db/schema.sql", "utf8")
    .split(/;\s*$/m)
    .map((s) => s.replace(/--.*$/gm, "").trim())
    .filter(Boolean);
  for (const stmt of statements) await sql.query(stmt);
  console.log(`Applied ${statements.length} statements.`);
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
