// Resumen mes a mes de la cuenta de un paciente (lógica pura, sin base de datos).
//
// Cada mes muestra sus propias sesiones: cuánto suman, cuánto de eso ya está
// pagado y cuánto falta. Lo pagado sale de `allocatePayments` (los pagos se
// aplican a las sesiones más viejas primero). Aparte se suman los pagos
// recibidos en el mes, que pueden corresponder a sesiones de otros meses.

import { monthKey } from "@/lib/dates";
import { isChargeable, type AllocatedAppointment, type AppointmentLike } from "./allocate";

export type MonthSummary<A, P> = {
  /** "YYYY-MM" */
  month: string;
  /** Sesiones del mes, en el orden en que llegaron. */
  appointments: A[];
  /** Pagos recibidos en el mes, en el orden en que llegaron. */
  payments: P[];
  /** Cantidad de sesiones que se cobran (asistió o ausente sin aviso). */
  chargedSessions: number;
  /** Cantidad de sesiones canceladas (no se cobran). */
  cancelledSessions: number;
  /** Σ valor de las sesiones cobrables del mes, en centavos. */
  charged: number;
  /** Parte de `charged` ya cubierta por pagos. */
  covered: number;
  /** Parte de `charged` que falta pagar. */
  pending: number;
  /** Σ pagos recibidos en el mes. */
  received: number;
};

/** Agrupa sesiones (ya pasadas por `allocatePayments`) y pagos por mes, del más nuevo al más viejo. */
export function summarizeByMonth<
  A extends AllocatedAppointment<AppointmentLike>,
  P extends { date: Date; amount: number },
>(appointments: A[], payments: P[]): MonthSummary<A, P>[] {
  const months = new Map<string, MonthSummary<A, P>>();
  const monthOf = (date: Date) => {
    const key = monthKey(date);
    let month = months.get(key);
    if (!month) {
      month = {
        month: key,
        appointments: [],
        payments: [],
        chargedSessions: 0,
        cancelledSessions: 0,
        charged: 0,
        covered: 0,
        pending: 0,
        received: 0,
      };
      months.set(key, month);
    }
    return month;
  };

  for (const appt of appointments) {
    const month = monthOf(appt.date);
    month.appointments.push(appt);
    if (isChargeable(appt.status)) {
      month.chargedSessions += 1;
      month.charged += appt.fee;
      month.covered += appt.covered;
      month.pending += appt.pending;
    } else {
      month.cancelledSessions += 1;
    }
  }

  for (const payment of payments) {
    const month = monthOf(payment.date);
    month.payments.push(payment);
    month.received += payment.amount;
  }

  return [...months.values()].sort((a, b) => b.month.localeCompare(a.month));
}
