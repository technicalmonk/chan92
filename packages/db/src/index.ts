import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

let cachedDb: ReturnType<typeof createDb> | null = null;

export function createDb(databaseUrl?: string) {
  const url = databaseUrl ?? process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL is not configured");
  }
  const sql = neon(url);
  return drizzle({ client: sql, schema });
}

export function getDb() {
  if (!cachedDb) {
    cachedDb = createDb();
  }
  return cachedDb;
}

export * from "./schema";
export { and, asc, desc, eq, inArray, lt, sql } from "drizzle-orm";
