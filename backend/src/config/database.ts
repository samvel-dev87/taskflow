import { PrismaClient } from "@prisma/client";
import { env } from "@config/env";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

function createPrismaClient(): PrismaClient {
  return new PrismaClient({
    log:
      env.NODE_ENV === "development"
        ? ["query", "error", "warn"]
        : ["error"],
  });
}

function isStalePrismaClient(client: PrismaClient): boolean {
  return !(client as PrismaClient & { projectBoardColumn?: unknown }).projectBoardColumn;
}

function getPrismaClient(): PrismaClient {
  const existing = globalForPrisma.prisma;

  // After `prisma migrate` + `prisma generate`, tsx may reload source files but keep
  // a stale global client that lacks newly added models (e.g. projectBoardColumn).
  if (existing && isStalePrismaClient(existing)) {
    void existing.$disconnect();
    globalForPrisma.prisma = undefined;
  }

  if (!globalForPrisma.prisma) {
    globalForPrisma.prisma = createPrismaClient();
  }

  return globalForPrisma.prisma;
}

export const prisma = getPrismaClient();

if (env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

export async function connectDatabase(): Promise<void> {
  await prisma.$connect();
}

export async function disconnectDatabase(): Promise<void> {
  await prisma.$disconnect();
}
