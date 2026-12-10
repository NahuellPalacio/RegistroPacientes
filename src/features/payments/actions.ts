"use server";

import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { isoToDate } from "@/lib/dates";
import { formValues, isId, validationError, type FormState } from "@/lib/form";
import { flash } from "@/lib/flash";
import { revalidateAll } from "@/lib/revalidate";
import { requireUser } from "@/lib/session";
import { paymentSchema } from "./schema";

async function patientBelongsTo(userId: string, patientId: string) {
  return (await db.patient.count({ where: { id: patientId, userId } })) > 0;
}

/** Valida el formulario de pago y que el paciente sea del usuario. */
async function parsePayment(userId: string, formData: FormData) {
  const values = formValues(formData);
  const parsed = paymentSchema.safeParse(values);
  if (!parsed.success) return { error: validationError(parsed.error, values) };

  const { patientId, date, ...rest } = parsed.data;
  if (!(await patientBelongsTo(userId, patientId))) {
    return { error: { status: "error", message: "No se encontró el paciente.", values } satisfies FormState };
  }
  return { values, data: { ...rest, patientId, date: isoToDate(date) } };
}

export async function createPayment(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const result = await parsePayment(user.id, formData);
  if (result.error) return result.error;

  await db.payment.create({ data: { ...result.data, userId: user.id } });

  revalidateAll();
  await flash("payment-created");
  redirect(`/pacientes/${result.data.patientId}`);
}

/**
 * Pago cargado desde un mes de la ficha del paciente (diálogo): no cambia de pantalla.
 * Exige el mes, para que el pago quede asignado a ese mes.
 */
export async function createMonthPayment(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const result = await parsePayment(user.id, formData);
  if (result.error) return result.error;
  if (!result.data.forMonth) {
    return { status: "error", message: "Falta el mes del pago.", values: result.values };
  }

  await db.payment.create({ data: { ...result.data, userId: user.id } });

  revalidateAll();
  await flash("payment-created");
  return { status: "success" };
}

export async function updatePayment(
  id: string,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireUser();
  const result = await parsePayment(user.id, formData);
  if (result.error) return result.error;
  if (!isId(id)) return { status: "error", message: "No se encontró el pago.", values: result.values };

  const { count } = await db.payment.updateMany({
    where: { id, userId: user.id },
    data: result.data,
  });
  if (count === 0) return { status: "error", message: "No se encontró el pago.", values: result.values };

  revalidateAll();
  await flash("payment-updated");
  redirect(`/pacientes/${result.data.patientId}`);
}

export async function deletePayment(id: string): Promise<void> {
  const user = await requireUser();
  if (!isId(id)) redirect("/pacientes");
  const payment = await db.payment.findFirst({
    where: { id, userId: user.id },
    select: { patientId: true },
  });
  if (!payment) redirect("/pacientes");

  await db.payment.deleteMany({ where: { id, userId: user.id } });

  revalidateAll();
  await flash("payment-deleted");
  redirect(`/pacientes/${payment.patientId}`);
}
