export async function api(path: string, body?: unknown) {
	const response = await fetch(
		`/api/${path}`,
		body
			? {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify(body),
				}
			: {},
	);
	const data = await response.json();
	if (!response.ok) throw Error(data.error);
	return data;
}
