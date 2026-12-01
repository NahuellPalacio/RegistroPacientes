import "server-only";
import { db } from "@/lib/db";
import { currentMonthRange } from "@/lib/dates";
import { allocatePayments, type Balance } from "./allocate";
import { summarizeByMonth } from "./monthly";

const ZERO: Balance = { charged: 0, paid: 0, balance: 0 };

/** Saldo de cada paciente del usuario (patientId → saldo). */
export async function getBalancesByPatient(userId: string): Promise<Map<string, Balance>> {
  const [charges, payments] = await Promise.all([
    db.appointment.groupBy({
      by: ["patientId"],
      where: { userId, status: { not: "CANCELLED" } },
      _sum: { fee: true },
    }),
    db.payment.groupBy({
      by: ["patientId"],
      where: { userId },
      _sum: { amount: true },
    }),
  ]);

  const balances = new Map<string, Balance>();
  for (const row of charges) {
    const charged = Number(row._sum.fee ?? 0);
    balances.set(row.patientId, { charged, paid: 0, balance: charged });
  }
  for (const row of payments) {
    const paid = Number(row._sum.amount ?? 0);
    const current = balances.get(row.patientId) ?? ZERO;
    balances.set(row.patientId, { ...current, paid, balance: current.charged - paid });
  }
  return balances;
}

export async function getPatientBalance(userId: string, patientId: string): Promise<Balance> {
  const [charged, paid] = await Promise.all([
    db.appointment.aggregate({
      where: { userId, patientId, status: { not: "CANCELLED" } },
      _sum: { fee: true },
    }),
    db.payment.aggregate({ where: { userId, patientId }, _sum: { amount: true } }),
  ]);
  const c = Number(charged._sum.fee ?? 0);
  const p = Number(paid._sum.amount ?? 0);
  return { charged: c, paid: p, balance: c - p };
}

/**
 * Cuenta corriente de un paciente: sesiones (con lo pendiente de cada una), pagos,
 * saldo y el resumen mes a mes.
 */
export async function getPatientLedger(userId: string, patientId: string) {
  const [appointments, payments] = await Promise.all([
    db.appointment.findMany({
      where: { userId, patientId },
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
    }),
    db.payment.findMany({
      where: { userId, patientId },
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
    }),
  ]);

  const paid = payments.reduce((sum, p) => sum + p.amount, 0);
  const { items, credit } = allocatePayments(appointments, payments);
  const charged = items.reduce((sum, a) => sum + (a.coverage === "NOT_CHARGED" ? 0 : a.fee), 0);

  return {
    appointments: items,
    payments,
    balance: { charged, paid, balance: charged - paid } satisfies Balance,
    credit,
    unpaidCount: items.filter((a) => a.coverage === "UNPAID" || a.coverage === "PARTIAL").length,
    months: summarizeByMonth(items, payments),
  };
}

/** Números de la pantalla de inicio. */
export async function getDashboardSummary(userId: string) {
  const month = currentMonthRange();
  const [balances, patients, monthPayments, monthSessions] = await Promise.all([
    getBalancesByPatient(userId),
    db.patient.findMany({
      where: { userId },
      select: { id: true, firstName: true, lastName: true, active: true },
    }),
    db.payment.aggregate({
      where: { userId, date: { gte: month.start, lt: month.end } },
      _sum: { amount: true },
    }),
    db.appointment.count({
      where: { userId, status: { not: "CANCELLED" }, date: { gte: month.start, lt: month.end } },
    }),
  ]);

  const debtors = patients
    .map((p) => ({ ...p, balance: balances.get(p.id)?.balance ?? 0 }))
    .filter((p) => p.balance > 0)
    .sort((a, b) => b.balance - a.balance);

  return {
    monthLabel: month.label,
    // Solo suma deudas: un saldo a favor de un paciente no compensa la deuda de otro.
    totalOwed: debtors.reduce((sum, p) => sum + p.balance, 0),
    collectedThisMonth: Number(monthPayments._sum.amount ?? 0),
    sessionsThisMonth: monthSessions,
    debtors,
  };
}
