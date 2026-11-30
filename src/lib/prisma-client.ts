// Fábrica del cliente de Prisma, sin "server-only" para poder usarla también
// desde scripts (seed, user). En la app usar `db` de "@/lib/db".
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

export function createPrismaClient() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("Falta la variable de entorno DATABASE_URL");

  // DATABASE_POOL_MAX limita las conexiones simultáneas. Hace falta en 1 con la base
  // local de `prisma dev`, que corta conexiones cuando hay varias en paralelo.
  // En producción (Neon) se deja sin definir.
  const max = Number(process.env.DATABASE_POOL_MAX) || undefined;

  return new PrismaClient({ adapter: new PrismaPg({ connectionString, max }) });
}
