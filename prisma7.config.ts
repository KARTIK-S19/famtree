import { config } from "dotenv";
import { defineConfig } from "prisma/config";
import { withSupabaseTls } from "./lib/database-connection";

config({ path: [".env.local", ".env"], quiet: true });

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  datasource: { url: process.env.DIRECT_URL ? withSupabaseTls(process.env.DIRECT_URL) : undefined },
});
