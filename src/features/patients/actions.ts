"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { isoToDate } from "@/lib/dates";
import { formValues, isId, monthField, validationError, type FormState } from "@/lib/form";
import { flash } from "@/lib/flash";
import { revalidateAll } from "@/lib/revalidate";
import { requireUser } from "@/lib/session";
import { MONTH_COLOR_KEYS, type MonthColor } from "./month-colors";
import { newPatientSchema, patientFeeSchema, patientSchema } from "./schema";

export async function createPatient(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const values = formValues(formData);
  const parsed = newPatientSchema.safeParse(values);
  if (!parsed.success) return validationError(parsed.error, values);

  const { sessionFee, feeValidFrom, ...data } = parsed.data;
  // El paciente nace con su primer valor en el historial.
  const patient = await db.patient.create({
    data: {
      ...data,
      sessionFee,
      userId: user.id,
      fees: { create: { userId: user.id, fee: sessionFee, validFrom: isoToDate(feeValidFrom) } },
    },
  });

  revalidateAll();
  await flash("patient-created");
  redirect(`/pacientes/${patient.id}`);
}

export async function updatePatient(
  id: string,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireUser();
  const values = formValues(formData);
  if (!isId(id)) return { status: "error", message: "No se encontró el paciente.", values };
  const parsed = patientSchema.safeParse(values);
  if (!parsed.success) return validationError(parsed.error, values);

  // updateMany con userId: solo modifica si el paciente es de este usuario.
  const { count } = await db.patient.updateMany({ where: { id, userId: user.id }, data: parsed.data });
  if (count === 0) return { status: "error", message: "No se encontró el paciente.", values };

  revalidateAll();
  await flash("patient-updated");
  redirect(`/pacientes/${id}`);
}

/** Archivar oculta al paciente de las listas sin borrar su historial. */
export async function setPatientActive(id: string, active: boolean): Promise<void> {
  const user = await requireUser();
  if (!isId(id) || typeof active !== "boolean") return;
  const { count } = await db.patient.updateMany({ where: { id, userId: user.id }, data: { active } });
  revalidateAll();
  if (count > 0) await flash(active ? "patient-restored" : "patient-archived");
}

/**
 * Carga un valor por sesión nuevo (una actualización de honorarios).
 * Si ya había un valor con la misma fecha, lo reemplaza.
 * Las sesiones ya cargadas no cambian: cada una guarda su propio valor.
 */
export async function addPatientFee(
  patientId: string,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireUser();
  const values = formValues(formData);
  const parsed = patientFeeSchema.safeParse(values);
  if (!parsed.success) return validationError(parsed.error, values);

  if (!isId(patientId)) return { status: "error", message: "No se encontró el paciente.", values };
  const patient = await db.patient.findFirst({ where: { id: patientId, userId: user.id }, select: { id: true } });
  if (!patient) return { status: "error", message: "No se encontró el paciente.", values };

  const { fee } = parsed.data;
  const validFrom = isoToDate(parsed.data.validFrom);
  await db.$transaction(async (tx) => {
    await tx.patientFee.upsert({
      where: { patientId_validFrom: { patientId, validFrom } },
      create: { userId: user.id, patientId, fee, validFrom },
      update: { fee },
    });
    await syncSessionFee(tx, patientId);
  });

  revalidateAll();
  await flash("fee-added");
  redirect(`/pacientes/${patientId}`);
}

/** Borra un valor del historial (por ejemplo, uno cargado por error). Siempre queda al menos uno. */
export async function deletePatientFee(id: string): Promise<void> {
  const user = await requireUser();
  if (!isId(id)) return;
  const entry = await db.patientFee.findFirst({ where: { id, userId: user.id }, select: { patientId: true } });
  if (!entry) return;

  const deleted = await db.$transaction(async (tx) => {
    const count = await tx.patientFee.count({ where: { patientId: entry.patientId } });
    if (count <= 1) return false;
    await tx.patientFee.deleteMany({ where: { id, userId: user.id } });
    await syncSessionFee(tx, entry.patientId);
    return true;
  });

  revalidateAll();
  if (deleted) await flash("fee-deleted");
}

/** `Patient.sessionFee` es una copia del valor más reciente del historial. */
async function syncSessionFee(tx: Prisma.TransactionClient, patientId: string) {
  const latest = await tx.patientFee.findFirst({
    where: { patientId },
    orderBy: { validFrom: "desc" },
    select: { fee: true },
  });
  if (latest) await tx.patient.update({ where: { id: patientId }, data: { sessionFee: latest.fee } });
}

const monthColorSchema = z.object({
  patientId: z.cuid(),
  month: monthField,
  color: z.enum(MONTH_COLOR_KEYS).nullable(),
});

/**
 * Elige el color de un mes en la ficha del paciente (null = sin color).
 * Se llama desde la paleta del mes, sin formulario ni aviso: el cambio se ve al instante.
 */
export async function setMonthColor(patientId: string, month: string, color: MonthColor | null): Promise<void> {
  const user = await requireUser();
  const parsed = monthColorSchema.safeParse({ patientId, month, color });
  if (!parsed.success) throw new Error("Color o mes inválido");
  const data = parsed.data;

  const patient = await db.patient.count({ where: { id: data.patientId, userId: user.id } });
  if (patient === 0) throw new Error("No se encontró el paciente");

  if (data.color === null) {
    await db.patientMonthColor.deleteMany({ where: { userId: user.id, patientId: data.patientId, month: data.month } });
  } else {
    await db.patientMonthColor.upsert({
      where: { patientId_month: { patientId: data.patientId, month: data.month } },
      create: { userId: user.id, patientId: data.patientId, month: data.month, color: data.color },
      update: { color: data.color },
    });
  }

  revalidateAll();
}
