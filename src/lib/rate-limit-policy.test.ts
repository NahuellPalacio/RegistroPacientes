import { describe, expect, it } from "vitest";
import { LOGIN_LOCK_MAX_MS, LOGIN_MAX_FAILURES, LOGIN_WINDOW_MS, formatWait, lockMs, recordFailure, retryAfterMs } from "./rate-limit-policy";

const t0 = new Date("2026-12-06T12:00:00Z");
const at = (ms: number) => new Date(t0.getTime() + ms);

describe("recordFailure", () => {
  it("cuenta fallos dentro de la ventana y no bloquea antes del máximo", () => {
    let s = recordFailure(null, t0, LOGIN_MAX_FAILURES.email);
    for (let i = 2; i < LOGIN_MAX_FAILURES.email; i++) s = recordFailure(s, at(i * 1000), LOGIN_MAX_FAILURES.email);
    expect(s.failures).toBe(LOGIN_MAX_FAILURES.email - 1);
    expect(s.lockedUntil).toBeNull();
    expect(retryAfterMs(s, at(10_000))).toBe(0);
  });

  it("al llegar al máximo bloquea 1 minuto, y después 2, 4, 8… hasta 15", () => {
    let s: ReturnType<typeof recordFailure> | null = null;
    for (let i = 0; i < LOGIN_MAX_FAILURES.email; i++) s = recordFailure(s, at(i * 1000), LOGIN_MAX_FAILURES.email);
    expect(retryAfterMs(s, at(4000))).toBe(60_000);
    s = recordFailure(s, at(70_000), LOGIN_MAX_FAILURES.email);
    expect(retryAfterMs(s, at(70_000))).toBe(120_000);
    for (let i = 0; i < 10; i++) s = recordFailure(s, at(80_000 + i), LOGIN_MAX_FAILURES.email);
    expect(retryAfterMs(s, at(80_009))).toBe(LOGIN_LOCK_MAX_MS);
  });

  it("si la ventana venció, arranca de cero", () => {
    let s: ReturnType<typeof recordFailure> | null = null;
    for (let i = 0; i < LOGIN_MAX_FAILURES.email; i++) s = recordFailure(s, at(i), LOGIN_MAX_FAILURES.email);
    const later = at(LOGIN_WINDOW_MS + 1000);
    s = recordFailure(s, later, LOGIN_MAX_FAILURES.email);
    expect(s.failures).toBe(1);
    expect(s.windowStart).toEqual(later);
    expect(s.lockedUntil).toBeNull();
  });

  it("un bloqueo vencido ya no espera", () => {
    let s: ReturnType<typeof recordFailure> | null = null;
    for (let i = 0; i < LOGIN_MAX_FAILURES.email; i++) s = recordFailure(s, at(i), LOGIN_MAX_FAILURES.email);
    expect(retryAfterMs(s, at(61_000))).toBe(0);
  });
});

describe("lockMs y formatWait", () => {
  it("duplica y tiene tope", () => {
    expect([0, 1, 2, 3, 4, 10].map(lockMs)).toEqual([60_000, 120_000, 240_000, 480_000, 900_000, 900_000]);
  });
  it("redondea para arriba al minuto", () => {
    expect(formatWait(1)).toBe("1 minuto");
    expect(formatWait(61_000)).toBe("2 minutos");
    expect(formatWait(900_000)).toBe("15 minutos");
  });
});
