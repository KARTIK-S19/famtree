import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";
import { withSupabaseTls } from "@/lib/database-connection";

const prismaGlobal = globalThis as typeof globalThis & {
  prisma?: PrismaClient;
  prismaConstructor?: typeof PrismaClient;
};
let client: PrismaClient | undefined;

export function getPrisma() {
  if (client) return client;

  const connectionString = process.env.DATABASE_URL;
  if (!connectionString)
    throw new Error("DATABASE_URL is required for Prisma.");

  const cached = prismaGlobal.prisma;
  // Regenerated clients have a new constructor. Reusing a client from before
  // a schema change can make newly added fields unavailable during development.
  if (cached && prismaGlobal.prismaConstructor === PrismaClient) {
    client = cached;
  } else {
    client = new PrismaClient({
      adapter: new PrismaPg({
        connectionString: withSupabaseTls(connectionString),
        ...(process.env.VERCEL === "1"
          ? {
              max: 3,
              connectionTimeoutMillis: 10_000,
              idleTimeoutMillis: 10_000,
            }
          : {}),
      }),
    });
    if (cached) void cached.$disconnect().catch(() => {});
  }

  if (process.env.NODE_ENV !== "production") {
    prismaGlobal.prisma = client;
    prismaGlobal.prismaConstructor = PrismaClient;
  }
  return client;
}
