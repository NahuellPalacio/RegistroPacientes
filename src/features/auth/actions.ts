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
    if (error instanceof APIError) {
      const message =
        error.status === "TOO_MANY_REQUESTS"
          ? "Demasiados intentos. Esperá un minuto y probá de nuevo."
          : "Email o contraseña incorrectos.";
      return { status: "error", message, values: { email } };
    }
    throw error;
  }

  redirect("/");
}

export async function logout(): Promise<void> {
  await auth.api.signOut({ headers: await headers() });
  redirect("/login");
}
