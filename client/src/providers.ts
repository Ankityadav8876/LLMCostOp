import { models } from "../../shared/engine";
export const providerOf = (m: string) =>
	models.find((a) => a.name === m)?.provider || "OpenAI";
