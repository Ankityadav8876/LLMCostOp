// Keep local demonstrations independent of the configured hosted services.
Object.assign(process.env, {
  HOST: "127.0.0.1",
  PORT: "3100",
  PUBLIC_URL: "http://127.0.0.1:3100",
  DATA_DIR: ".devdata",
  DATABASE_URL: "",
  PROXY_HOPS: "0",
  GROQ_API_KEY: "",
  RESEND_API_KEY: "",
  EMAIL_FROM: "",
});
await import("../server/src/index.ts");
