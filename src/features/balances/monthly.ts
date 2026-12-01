// Resumen mes a mes de la cuenta de un paciente (lógica pura, sin base de datos).
//
// Cada mes muestra sus propias sesiones: cuánto suman, cuánto de eso ya está
// pagado y cuánto falta. Lo pagado sale de `allocatePayments` (un pago con mes
// asignado cubre ese mes; el resto, las sesiones más viejas primero).
// Aparte se suman los pagos del mes: los asignados a ese mes y los que se
// recibieron en el mes sin mes asignado (pueden cubrir sesiones de otros meses).

import { monthKey } from "@/lib/dates";
import { isChargeable, type AllocatedAppointment, type AppointmentLike } from "./allocate";

export type MonthSummary<A, P> = {
  /** "YYYY-MM" */
  month: string;
  /** Sesiones del mes, en el orden en que llegaron. */
  appointments: A[];
  /** Pagos del mes (asignados al mes, o recibidos en el mes sin mes asignado), en el orden en que llegaron. */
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
  /** Σ pagos del mes (ver `payments`). */
  received: number;
};

/** Mes en el que se muestra un pago: el asignado o, si no tiene, el del día en que se recibió. */
export function paymentMonth(payment: { date: Date; forMonth?: string | null }): string {
  return payment.forMonth ?? monthKey(payment.date);
}

/** Agrupa sesiones (ya pasadas por `allocatePayments`) y pagos por mes, del más nuevo al más viejo. */
export function summarizeByMonth<
  A extends AllocatedAppointment<AppointmentLike>,
  P extends { date: Date; amount: number; forMonth?: string | null },
>(appointments: A[], payments: P[]): MonthSummary<A, P>[] {
  const months = new Map<string, MonthSummary<A, P>>();
  const monthOf = (key: string) => {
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
    const month = monthOf(monthKey(appt.date));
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
    const month = monthOf(paymentMonth(payment));
    month.payments.push(payment);
    month.received += payment.amount;
  }

  return [...months.values()].sort((a, b) => b.month.localeCompare(a.month));
}
