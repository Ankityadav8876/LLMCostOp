import { z } from "zod";

const stored: Record<string, z.ZodType> = {
	history: z.array(
		z.object({ id: z.uuid(), date: z.string(), savings: z.number() }),
	),
	marks: z.array(z.array(z.string())),
	mode: z.enum(["manual", "ai"]),
	description: z.string(),
	pendingReview: z.boolean(),
};
export function load<T>(key: string, fallback: T): T {
	try {
		const value = JSON.parse(localStorage.getItem(key) || "null");
		return (stored[key] ? stored[key].parse(value) : value) ?? fallback;
	} catch {
		return fallback;
	}
}
export function save(key: string, value: unknown) {
	try {
		localStorage.setItem(key, JSON.stringify(value));
	} catch {}
}
