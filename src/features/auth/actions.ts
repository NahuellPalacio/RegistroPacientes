"use server";

import { APIError } from "better-auth/api";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { auth } from "@/lib/auth";
import type { FormState } from "@/lib/form";

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email({ error: "Email inválido" })),
  password: z.string().min(1, "Ingresá tu contraseña"),
});

export async function login(_prev: FormState, formData: FormData): Promise<FormState> {
  const email = String(formData.get("email") ?? "");
  const parsed = loginSchema.safeParse({ email, password: formData.get("password") ?? "" });
  if (!parsed.success) {
    return { status: "error", message: "Completá email y contraseña.", values: { email } };
  }

  try {
    await auth.api.signInEmail({ body: parsed.data, headers: await headers() });
  } catch (error) {
    if (error instanceof APIError && error.status === "TOO_MANY_REQUESTS") {
      return { status: "error", message: "Demasiados intentos. Esperá un minuto y probá de nuevo.", values: { email } };
    }
    // Solo este código significa datos incorrectos (el mismo estado 401 también lo usa,
    // por ejemplo, un error al guardar la sesión en la base).
    if (error instanceof APIError && error.body?.code === "INVALID_EMAIL_OR_PASSWORD") {
      return { status: "error", message: "Email o contraseña incorrectos.", values: { email } };
    }
    // Cualquier otra cosa es un problema del servidor: queda en los logs (Vercel → Logs).
    console.error("[login] No se pudo iniciar sesión:", error);
    return {
      status: "error",
      message: "No se pudo iniciar sesión por un problema del servidor. Probá de nuevo en un rato.",
      values: { email },
    };
  }

  redirect("/");
}

export async function logout(): Promise<void> {
  await auth.api.signOut({ headers: await headers() });
  redirect("/login");
}
