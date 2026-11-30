// Lógica pura de saldos (sin base de datos), para poder testearla aislada.
//
// Modelo de "cuenta corriente": los pagos no se atan a una sesión puntual.
//   saldo = Σ valor de sesiones cobrables − Σ pagos
// Saldo > 0: el paciente debe. Saldo < 0: tiene saldo a favor.
//
// Para mostrar qué sesiones siguen impagas, los pagos se aplican a las sesiones
// más viejas primero (FIFO).

import type { AppointmentStatus } from "@/generated/prisma/enums";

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

/**
 * Reparte el total pagado entre las sesiones cobrables, de la más vieja a la más nueva.
 * Devuelve las sesiones en el mismo orden en que llegaron, con lo cubierto y lo pendiente
 * de cada una, y el sobrante (`credit`) si se pagó de más.
 */
export function allocatePayments<T extends AppointmentLike>(
  appointments: T[],
  totalPaid: number,
): { items: AllocatedAppointment<T>[]; credit: number } {
  const byOldest = [...appointments].sort(
    (a, b) =>
      a.date.getTime() - b.date.getTime() ||
      (a.createdAt?.getTime() ?? 0) - (b.createdAt?.getTime() ?? 0) ||
      a.id.localeCompare(b.id),
  );

  let remaining = Math.max(totalPaid, 0);
  const allocated = new Map<string, AllocatedAppointment<T>>();

  for (const appt of byOldest) {
    if (!isChargeable(appt.status)) {
      allocated.set(appt.id, { ...appt, covered: 0, pending: 0, coverage: "NOT_CHARGED" });
      continue;
    }
    const covered = Math.min(appt.fee, remaining);
    remaining -= covered;
    const pending = appt.fee - covered;
    const coverage: CoverageState =
      pending === 0 ? "PAID" : covered === 0 ? "UNPAID" : "PARTIAL";
    allocated.set(appt.id, { ...appt, covered, pending, coverage });
  }

  return {
    items: appointments.map((a) => allocated.get(a.id)!),
    credit: remaining,
  };
}
