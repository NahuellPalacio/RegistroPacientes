import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    // Lo usan los comandos de Prisma (migraciones). En Vercel + Neon, DATABASE_URL pasa por el
    // pooler y las migraciones necesitan conexión directa: Neon la deja en DATABASE_URL_UNPOOLED.
    // La app en sí usa DATABASE_URL (ver src/lib/prisma-client.ts).
    url: process.env["DATABASE_URL_UNPOOLED"] ?? process.env["DATABASE_URL"],
    // Solo para `prisma migrate dev` en local. `prisma dev` trae una base sombra en el 51215.
    shadowDatabaseUrl: process.env["SHADOW_DATABASE_URL"],
  },
});
