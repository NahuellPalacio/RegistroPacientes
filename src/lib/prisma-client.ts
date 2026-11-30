// Fábrica del cliente de Prisma, sin "server-only" para poder usarla también
// desde scripts (seed, user). En la app usar `db` de "@/lib/db".
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

export function createPrismaClient() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("Falta la variable de entorno DATABASE_URL");
  // `pg` hoy trata sslmode=require (el que trae la URL de Neon) como verify-full y avisa en cada
  // arranque que eso va a cambiar. Lo pedimos explícito: misma seguridad, sin el aviso en los logs.
  const connectionString = url.replace(/([?&]sslmode=)(?:prefer|require|verify-ca)(?=&|$)/, "$1verify-full");

  // DATABASE_POOL_MAX limita las conexiones simultáneas. Hace falta en 1 con la base
  // local de `prisma dev`, que corta conexiones cuando hay varias en paralelo.
  // En producción (Neon) se deja sin definir.
  const max = Number(process.env.DATABASE_POOL_MAX) || undefined;

  return new PrismaClient({ adapter: new PrismaPg({ connectionString, max }) });
}
