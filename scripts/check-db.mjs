import pg from "pg";
import { postgresOptions } from "../server/src/postgres.ts";

if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL is empty. The default app uses local storage.");
  process.exitCode = 1;
} else {
  let db;
  try {
    db = new pg.Client({
      ...postgresOptions(process.env.DATABASE_URL),
      statement_timeout: 5000,
    });
    await db.connect();
    await db.query("BEGIN READ ONLY");
    const { rows } = await db.query(`
      SELECT name, to_regclass(name) IS NOT NULL AS present,
        has_schema_privilege(current_schema(), 'CREATE') AS can_create
      FROM unnest(ARRAY['reports','leads','quotas']) AS name
    `);
    await db.query("ROLLBACK");
    console.log("Connected. No changes made.");
    console.table(rows);
    if (rows.some(row => !row.present && !row.can_create)) {
      console.error("Missing tables and no permission to create them.");
      process.exitCode = 1;
    }
  } catch (error) {
    console.error("Database check failed:", error.code || "connection error");
    console.error("Verify the branch connection string, DNS, TLS and network access.");
    process.exitCode = 1;
  } finally {
    await db?.end();
  }
}
