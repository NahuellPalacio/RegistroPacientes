// Límite de intentos de inicio de sesión, guardado en la base (en Vercel cada instancia
// arranca de cero, así que un contador en memoria no sirve). La política está en
// rate-limit-policy.ts; acá solo se lee y se escribe la tabla `login_attempt`.
import "server-only";
import { db } from "./db";
import { LOGIN_MAX_FAILURES, recordFailure, retryAfterMs } from "./rate-limit-policy";

const DAY_MS = 24 * 60 * 60_000;

/** IP del cliente según Vercel (`x-forwarded-for` lo pone la plataforma, no el navegador). */
export function clientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || headers.get("x-real-ip")?.trim() || "desconocida";
}

function keysFor(email: string, ip: string) {
  return [
    { key: `email:${email.toLowerCase()}`, max: LOGIN_MAX_FAILURES.email },
    { key: `ip:${ip}`, max: LOGIN_MAX_FAILURES.ip },
  ];
}

/** Milisegundos que hay que esperar antes de intentar entrar con este email desde esta IP; 0 si se puede. */
export async function loginRetryAfterMs(email: string, ip: string, now = new Date()): Promise<number> {
  const keys = keysFor(email, ip).map((k) => k.key);
  const rows = await db.loginAttempt.findMany({ where: { key: { in: keys } } });
  return Math.max(0, ...rows.map((row) => retryAfterMs(row, now)));
}

/** Suma un fallo al email y a la IP. De paso borra registros viejos. */
export async function registerLoginFailure(email: string, ip: string, now = new Date()): Promise<void> {
  for (const { key, max } of keysFor(email, ip)) {
    const previous = await db.loginAttempt.findUnique({ where: { key } });
    const next = recordFailure(previous, now, max);
    await db.loginAttempt.upsert({ where: { key }, create: { key, ...next }, update: next });
  }
  await db.loginAttempt.deleteMany({ where: { updatedAt: { lt: new Date(now.getTime() - DAY_MS) } } });
}

/** Un ingreso correcto limpia la cuenta del email y de la IP. */
export async function clearLoginFailures(email: string, ip: string): Promise<void> {
  await db.loginAttempt.deleteMany({ where: { key: { in: keysFor(email, ip).map((k) => k.key) } } });
}
