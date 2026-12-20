export async function api(path: string, body?: unknown) {
	const response = await fetch(`/api/${path}`, {
		signal: AbortSignal.timeout(30000),
		...(body !== undefined
			? {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify(body),
				}
			: {}),
	}).catch((error) => {
		throw new Error(
			error.name === "TimeoutError"
				? "The server took too long to respond. Please try again."
				: "Could not reach the server. Check your connection and try again.",
		);
	});
	const data = await response.json().catch(() => null);
	if (!data || !response.ok)
		throw Error(
			data?.error ||
				"The server returned an unexpected response. Please try again.",
		);
	return data;
}
