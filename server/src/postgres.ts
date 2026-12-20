import { lookup } from "node:dns";
import { isIPv4, Socket } from "node:net";
import type { PoolConfig } from "pg";

// Only the public endpoint name is sent to DNS. The pg driver still handles
// TLS with the original hostname and authenticates directly with PostgreSQL.
async function publicAddress(host: string): Promise<string> {
	const url = new URL("https://dns.google/resolve");
	url.searchParams.set("name", host);
	url.searchParams.set("type", "A");
	const response = await fetch(url, { signal: AbortSignal.timeout(5000) });
	if (!response.ok) throw new Error("Neon DNS lookup failed");
	const result = (await response.json()) as {
		Answer?: { type: number; data: string }[];
	};
	const addresses = result.Answer?.filter(
		(r) => r.type === 1 && isIPv4(r.data),
	);
	if (!addresses?.length) throw new Error("No IPv4 records for Neon endpoint");
	return addresses[Math.floor(Math.random() * addresses.length)].data;
}

class NeonSocket extends Socket {
	override connect(...args: unknown[]): this {
		const [port, host] = args;
		if (
			typeof port !== "number" ||
			typeof host !== "string" ||
			!host.endsWith(".neon.tech")
		) {
			throw new Error("Expected a Neon TCP endpoint");
		}
		return super.connect({
			host,
			port,
			family: 4,
			autoSelectFamily: false,
			lookup(name, _options, done) {
				lookup(name, 4, (error, address) => {
					if (
						!error ||
						!["ENOTFOUND", "EAI_AGAIN", "EREFUSED"].includes(error.code ?? "")
					) {
						done(error, address, 4);
						return;
					}
					publicAddress(name).then(
						(ip) => done(null, ip, 4),
						() => done(error, "", 4),
					);
				});
			},
		});
	}
}

export function postgresOptions(
	connectionString: string,
	fallback = process.env.NEON_DNS_FALLBACK,
): PoolConfig {
	const config: PoolConfig = {
		connectionString,
		connectionTimeoutMillis: 15000,
	};
	if (
		!URL.canParse(connectionString) ||
		!/^postgres(ql)?:\/\//i.test(connectionString)
	)
		throw new Error(
			"Invalid DATABASE_URL. Expected a PostgreSQL connection URI.",
		);
	const url = new URL(connectionString);
	if (!url.hostname.endsWith(".neon.tech")) return config;
	url.searchParams.set("sslmode", "verify-full");
	config.connectionString = url.href;
	config.enableChannelBinding = true;
	if (fallback === "google") config.stream = () => new NeonSocket();
	return config;
}
