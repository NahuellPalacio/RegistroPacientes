import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { dateToISO } from "@/lib/dates";
import { getBalancesByPatient } from "@/features/balances/queries";
import type { FeeEntry } from "./fees";
import { isMonthColor, type MonthColor } from "./month-colors";

export function fullName(p: { firstName: string; lastName: string }) {
  return `${p.firstName} ${p.lastName}`;
}

/**
 * Lista de pacientes con su saldo y desde cuándo rige su valor por sesión.
 * `query` busca por nombre y/o apellido.
 */
export async function listPatients(
  userId: string,
  { query = "", includeArchived = false }: { query?: string; includeArchived?: boolean } = {},
) {
  // Tope de largo y de palabras: cada palabra agrega dos condiciones ILIKE a la consulta.
  const terms = query.trim().slice(0, 100).split(/\s+/).filter(Boolean).slice(0, 5);
  const where: Prisma.PatientWhereInput = {
    userId,
    ...(includeArchived ? {} : { active: true }),
    AND: terms.map((term) => ({
      OR: [
        { firstName: { contains: term, mode: "insensitive" } },
        { lastName: { contains: term, mode: "insensitive" } },
      ],
    })),
  };

  const [patients, balances] = await Promise.all([
    db.patient.findMany({
      where,
      orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
      include: { fees: { orderBy: { validFrom: "desc" }, take: 1, select: { validFrom: true } } },
    }),
    getBalancesByPatient(userId),
  ]);

  return patients.map(({ fees, ...p }) => ({
    ...p,
    feeSince: fees[0] ? dateToISO(fees[0].validFrom) : null,
    balance: balances.get(p.id)?.balance ?? 0,
  }));
}

export async function getPatient(userId: string, id: string) {
  return db.patient.findFirst({ where: { id, userId } });
}

/** Historial de valores por sesión de un paciente, del más nuevo al más viejo. */
export async function getPatientFees(userId: string, patientId: string) {
  return db.patientFee.findMany({
    where: { userId, patientId },
    orderBy: { validFrom: "desc" },
  });
}

/** Colores elegidos para los meses de un paciente ("YYYY-MM" → color). */
export async function getMonthColors(userId: string, patientId: string): Promise<Record<string, MonthColor>> {
  const rows = await db.patientMonthColor.findMany({
    where: { userId, patientId },
    select: { month: true, color: true },
  });
  // Un color que ya no está en la paleta se ignora (el mes queda sin color).
  return Object.fromEntries(rows.filter((r) => isMonthColor(r.color)).map((r) => [r.month, r.color as MonthColor]));
}

/**
 * Pacientes activos para los selectores de los formularios, con su historial de
 * valores (para sugerir el de la fecha de cada sesión) y su saldo.
 * `includeIds` suma pacientes archivados puntuales (por ejemplo, al editar una
 * sesión vieja o registrar el pago de una deuda de alguien archivado).
 */
export async function listPatientOptions(userId: string, includeIds: string[] = []) {
  const [patients, balances] = await Promise.all([
    db.patient.findMany({
      where: { userId, OR: [{ active: true }, { id: { in: includeIds } }] },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        fees: { select: { validFrom: true, fee: true }, orderBy: { validFrom: "asc" } },
      },
      orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
    }),
    getBalancesByPatient(userId),
  ]);
  return patients.map((p) => ({
    id: p.id,
    name: fullName(p),
    fees: p.fees.map((f): FeeEntry => ({ validFrom: dateToISO(f.validFrom), fee: f.fee })),
    balance: balances.get(p.id)?.balance ?? 0,
  }));
}

export type PatientOption = Awaited<ReturnType<typeof listPatientOptions>>[number];
