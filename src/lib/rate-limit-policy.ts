// Política de límite de intentos de inicio de sesión (lógica pura, con tests).
// Se lleva una cuenta de fallos por email y otra por IP. Al llegar al máximo de la ventana,
// la clave queda bloqueada un tiempo que se duplica con cada fallo siguiente, hasta un tope.

export const LOGIN_WINDOW_MS = 15 * 60_000;
export const LOGIN_LOCK_BASE_MS = 60_000;
export const LOGIN_LOCK_MAX_MS = 15 * 60_000;

/** Fallos seguidos (dentro de la ventana) antes del primer bloqueo. */
export const LOGIN_MAX_FAILURES = {
  /** Una cuenta: 5 intentos, después 1, 2, 4, 8 y 15 minutos de espera. */
  email: 5,
  /** Una IP (varias cuentas, o una red compartida): más laxo. */
  ip: 20,
} as const;

export type AttemptState = {
  failures: number;
  windowStart: Date;
  lockedUntil: Date | null;
};

/** Cuánto hay que esperar (ms) antes de volver a intentar; 0 si se puede intentar ahora. */
export function retryAfterMs(state: AttemptState | null, now: Date): number {
  if (!state?.lockedUntil) return 0;
  return Math.max(0, state.lockedUntil.getTime() - now.getTime());
}

/** Estado después de un fallo más. Si la ventana venció, la cuenta arranca de nuevo. */
export function recordFailure(state: AttemptState | null, now: Date, maxFailures: number): AttemptState {
  const expired = !state || now.getTime() - state.windowStart.getTime() > LOGIN_WINDOW_MS;
  const failures = (expired ? 0 : state.failures) + 1;
  const windowStart = expired ? now : state.windowStart;
  const lockedUntil = failures >= maxFailures ? new Date(now.getTime() + lockMs(failures - maxFailures)) : null;
  return { failures, windowStart, lockedUntil };
}

/** 1 min, 2 min, 4 min… hasta el tope. */
export function lockMs(extraFailures: number): number {
  return Math.min(LOGIN_LOCK_MAX_MS, LOGIN_LOCK_BASE_MS * 2 ** Math.max(0, extraFailures));
}

/** Texto para la persona: "1 minuto", "5 minutos". */
export function formatWait(ms: number): string {
  const minutes = Math.max(1, Math.ceil(ms / 60_000));
  return minutes === 1 ? "1 minuto" : `${minutes} minutos`;
}
