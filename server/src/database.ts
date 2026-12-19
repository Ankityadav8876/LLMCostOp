import { PGlite } from "@electric-sql/pglite";
import pg from "pg";
import { z } from "zod";
import type { Report } from "../../shared/engine";
import { env } from "./config";
export const db: {
	query: (q: string, p: unknown[]) => Promise<{ rows: unknown[] }>;
	close?: () => Promise<void>;
} = env.DATABASE_URL
	? new pg.Pool({ connectionString: env.DATABASE_URL })
	: new PGlite(env.DATA_DIR || ".data");
export const sql = async (query: string, params: unknown[] = []) =>
	(await db.query(query, params)).rows as Record<string, unknown>[];
await sql(
	"CREATE TABLE IF NOT EXISTS reports(id uuid PRIMARY KEY, result jsonb NOT NULL, created timestamptz DEFAULT now())",
);
await sql(
	"CREATE TABLE IF NOT EXISTS leads(id uuid PRIMARY KEY, report uuid REFERENCES reports, contact jsonb NOT NULL, delivered boolean DEFAULT false, created timestamptz DEFAULT now())",
);
await sql(
	"CREATE TABLE IF NOT EXISTS quotas(bucket text PRIMARY KEY, hits integer, created timestamptz DEFAULT now())",
);
export async function allowed(bucket: string, max: number) {
	const rows = await sql(
		"INSERT INTO quotas VALUES($1,1,now()) ON CONFLICT(bucket) DO UPDATE SET hits=quotas.hits+1 WHERE quotas.hits<$2 RETURNING hits",
		[bucket, max],
	);
	return rows.length > 0;
}
export async function getReport(id: string) {
	if (!z.uuid().safeParse(id).success) return;
	return (await sql("SELECT result FROM reports WHERE id=$1", [id]))[0]
		?.result as Report | undefined;
}
