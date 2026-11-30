// Capa de acceso a la sesión. Todo lo que lee o escribe datos de negocio
// pasa primero por requireUser(): es el control de acceso real (el proxy solo
// hace una redirección rápida mirando si existe la cookie).
import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { auth } from "./auth";

export type CurrentUser = { id: string; name: string; email: string };

/** Usuario logueado o null. Se cachea por request. */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;
  const { id, name, email } = session.user;
  return { id, name, email };
});

/** Usuario logueado; si no hay sesión, redirige a /login. */
export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}
