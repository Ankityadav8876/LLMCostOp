export const env = process.env;
export const port = Number(env.PORT || 3000);
export const origin = new URL(env.PUBLIC_URL || `http://localhost:${port}`)
	.origin;
