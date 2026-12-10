"use server";

import { APIError } from "better-auth/api";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import type { FormState } from "@/lib/form";
import { clearLoginFailures, clientIp, loginRetryAfterMs, registerLoginFailure } from "@/lib/rate-limit";
import { formatWait } from "@/lib/rate-limit-policy";
import { requireUser } from "@/lib/session";

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().max(254).pipe(z.email({ error: "Email inválido" })),
  password: z.string().min(1, "Ingresá tu contraseña").max(128),
});

export async function login(_prev: FormState, formData: FormData): Promise<FormState> {
  const email = String(formData.get("email") ?? "");
  const parsed = loginSchema.safeParse({ email, password: formData.get("password") ?? "" });
  if (!parsed.success) {
    return { status: "error", message: "Completá email y contraseña.", values: { email } };
  }

  // Límite de intentos propio, en la base: el de Better Auth solo corre en su router HTTP (que esta
  // app no expone) y en Vercel un contador en memoria no sirve. Se cuenta por email y por IP.
  const requestHeaders = await headers();
  const ip = clientIp(requestHeaders);
  const wait = await loginRetryAfterMs(parsed.data.email, ip);
  if (wait > 0) {
    return { status: "error", message: `Demasiados intentos. Esperá ${formatWait(wait)} y probá de nuevo.`, values: { email } };
  }

  try {
    await auth.api.signInEmail({ body: parsed.data, headers: requestHeaders });
  } catch (error) {
    // Solo este código significa datos incorrectos (el mismo estado 401 también lo usa,
    // por ejemplo, un error al guardar la sesión en la base).
    if (error instanceof APIError && error.body?.code === "INVALID_EMAIL_OR_PASSWORD") {
      await registerLoginFailure(parsed.data.email, ip);
      return { status: "error", message: "Email o contraseña incorrectos.", values: { email } };
    }
    // Cualquier otra cosa es un problema del servidor: queda en los logs (Vercel → Logs), sin datos del formulario.
    console.error("[login] No se pudo iniciar sesión:", error instanceof Error ? `${error.name}: ${error.message}` : error);
    return {
      status: "error",
      message: "No se pudo iniciar sesión por un problema del servidor. Probá de nuevo en un rato.",
      values: { email },
    };
  }

  await clearLoginFailures(parsed.data.email, ip);
  redirect("/");
}

export async function logout(): Promise<void> {
  await auth.api.signOut({ headers: await headers() });
  redirect("/login");
}

/**
 * Cierra todas las sesiones de la cuenta: este dispositivo y cualquier otro. Para un celular
 * perdido o una compu ajena donde quedó la sesión abierta.
 */
export async function logoutEverywhere(): Promise<void> {
  const user = await requireUser();
  await auth.api.signOut({ headers: await headers() });
  await db.session.deleteMany({ where: { userId: user.id } });
  redirect("/login");
}
