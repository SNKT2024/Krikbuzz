export const serverEnv = {
  nodeEnv: process.env.NODE_ENV ?? "development",
  port: Number(process.env.PORT ?? 3000),
  wsPort: Number(process.env.WS_PORT ?? 3001),
  databaseUrl: process.env.DATABASE_URL ?? "",
  apiSecret: process.env.API_SECRET ?? "",
} as const;
