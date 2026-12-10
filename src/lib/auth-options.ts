// Configuración de Better Auth compartida entre la app y los scripts.
import type { BetterAuthOptions } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import type { PrismaClient } from "@/generated/prisma/client";

const DAY = 60 * 60 * 24;

export function baseAuthOptions(prisma: PrismaClient) {
  return {
    // URL pública de la app: define el dominio de las cookies y si son `secure`. Explícita, no por magia de entorno.
    baseURL: process.env.BETTER_AUTH_URL,
    database: prismaAdapter(prisma, { provider: "postgresql" }),
    emailAndPassword: {
      enabled: true,
      // No hay registro público: la cuenta se crea con `npm run user:create`.
      disableSignUp: true,
      minPasswordLength: 10,
    },
    session: {
      expiresIn: 30 * DAY, // queda logueada un mes en su celular
      updateAge: DAY,
    },
  } satisfies BetterAuthOptions;
}
