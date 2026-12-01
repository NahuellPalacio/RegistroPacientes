// Lógica pura de saldos (sin base de datos), para poder testearla aislada.
//
// Modelo de "cuenta corriente": los pagos no se atan a una sesión puntual.
//   saldo = Σ valor de sesiones cobrables − Σ pagos
// Saldo > 0: el paciente debe. Saldo < 0: tiene saldo a favor.
//
// Para mostrar qué sesiones siguen impagas, los pagos se reparten así:
//   1. Un pago con mes asignado (`forMonth`) cubre primero las sesiones de ese mes.
//   2. Lo que sobra de esos pagos y los pagos sin mes se aplican a las sesiones
//      más viejas primero (FIFO).
// El saldo total no depende del reparto: solo cambia qué sesiones figuran pagas.

import type { AppointmentStatus } from "@/generated/prisma/enums";
import { monthKey } from "@/lib/dates";

export type AppointmentLike = {
  id: string;
  date: Date;
  fee: number;
  status: AppointmentStatus;
  createdAt?: Date;
};

export type Balance = {
  /** Total de sesiones cobrables, en centavos. */
  charged: number;
  /** Total pagado, en centavos. */
  paid: number;
  /** charged − paid. Positivo = deuda; negativo = saldo a favor. */
  balance: number;
};

export type CoverageState = "PAID" | "PARTIAL" | "UNPAID" | "NOT_CHARGED";

export type AllocatedAppointment<T extends AppointmentLike> = T & {
  /** Parte del valor cubierta por pagos. */
  covered: number;
  /** Parte del valor que falta pagar. */
  pending: number;
  coverage: CoverageState;
};

/** Las sesiones canceladas no se cobran; asistidas y ausencias sin aviso sí. */
export function isChargeable(status: AppointmentStatus): boolean {
  return status !== "CANCELLED";
}

export function computeBalance(
  appointments: Pick<AppointmentLike, "fee" | "status">[],
  payments: { amount: number }[],
): Balance {
  const charged = appointments
    .filter((a) => isChargeable(a.status))
    .reduce((sum, a) => sum + a.fee, 0);
  const paid = payments.reduce((sum, p) => sum + p.amount, 0);
  return { charged, paid, balance: charged - paid };
}

export type PaymentLike = {
  amount: number;
  /** Mes al que corresponde ("YYYY-MM"), o null/undefined para la deuda más vieja. */
  forMonth?: string | null;
};

/**
 * Reparte los pagos entre las sesiones cobrables: los que tienen mes asignado cubren
 * primero ese mes; el resto, de la sesión más vieja a la más nueva.
 * Devuelve las sesiones en el mismo orden en que llegaron, con lo cubierto y lo pendiente
 * de cada una, y el sobrante (`credit`) si se pagó de más.
 */
export function allocatePayments<T extends AppointmentLike>(
  appointments: T[],
  payments: PaymentLike[],
): { items: AllocatedAppointment<T>[]; credit: number } {
  const byOldest = appointments
    .filter((a) => isChargeable(a.status))
    .sort(
      (a, b) =>
        a.date.getTime() - b.date.getTime() ||
        (a.createdAt?.getTime() ?? 0) - (b.createdAt?.getTime() ?? 0) ||
        a.id.localeCompare(b.id),
    );
  const covered = new Map(byOldest.map((a) => [a.id, 0]));

  /** Aplica `available` a las sesiones dadas (en orden) y devuelve lo que sobra. */
  const cover = (sessions: T[], available: number) => {
    for (const appt of sessions) {
      if (available <= 0) break;
      const used = Math.min(appt.fee - covered.get(appt.id)!, available);
      covered.set(appt.id, covered.get(appt.id)! + used);
      available -= used;
    }
    return available;
  };

  // Pagos sin mes: van directo al reparto general.
  let pool = 0;
  const byMonth = new Map<string, number>();
  for (const { amount, forMonth } of payments) {
    const value = Math.max(amount, 0);
    if (forMonth) byMonth.set(forMonth, (byMonth.get(forMonth) ?? 0) + value);
    else pool += value;
  }

  // 1. Cada mes asignado cubre sus propias sesiones; lo que sobra pasa al reparto general.
  for (const [month, amount] of byMonth) {
    pool += cover(byOldest.filter((a) => monthKey(a.date) === month), amount);
  }
  // 2. Reparto general: la deuda más vieja primero.
  const credit = cover(byOldest, pool);

  return {
    items: appointments.map((appt): AllocatedAppointment<T> => {
      if (!isChargeable(appt.status)) return { ...appt, covered: 0, pending: 0, coverage: "NOT_CHARGED" };
      const paid = covered.get(appt.id)!;
      const pending = appt.fee - paid;
      const coverage: CoverageState = pending === 0 ? "PAID" : paid === 0 ? "UNPAID" : "PARTIAL";
      return { ...appt, covered: paid, pending, coverage };
    }),
    credit,
  };
}
