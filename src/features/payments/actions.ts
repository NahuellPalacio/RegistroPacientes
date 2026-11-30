"use server";

import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { isoToDate } from "@/lib/dates";
import { formValues, validationError, type FormState } from "@/lib/form";
import { flash } from "@/lib/flash";
import { revalidateAll } from "@/lib/revalidate";
import { requireUser } from "@/lib/session";
import { paymentSchema } from "./schema";

async function patientBelongsTo(userId: string, patientId: string) {
  return (await db.patient.count({ where: { id: patientId, userId } })) > 0;
}

export async function createPayment(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const values = formValues(formData);
  const parsed = paymentSchema.safeParse(values);
  if (!parsed.success) return validationError(parsed.error, values);

  const { patientId, date, ...rest } = parsed.data;
  if (!(await patientBelongsTo(user.id, patientId))) {
    return { status: "error", message: "No se encontró el paciente.", values };
  }

  await db.payment.create({
    data: { ...rest, patientId, date: isoToDate(date), userId: user.id },
  });

  revalidateAll();
  await flash("payment-created");
  redirect(`/pacientes/${patientId}`);
}

export async function updatePayment(
  id: string,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireUser();
  const values = formValues(formData);
  const parsed = paymentSchema.safeParse(values);
  if (!parsed.success) return validationError(parsed.error, values);

  const { patientId, date, ...rest } = parsed.data;
  if (!(await patientBelongsTo(user.id, patientId))) {
    return { status: "error", message: "No se encontró el paciente.", values };
  }

  const { count } = await db.payment.updateMany({
    where: { id, userId: user.id },
    data: { ...rest, patientId, date: isoToDate(date) },
  });
  if (count === 0) return { status: "error", message: "No se encontró el pago.", values };

  revalidateAll();
  await flash("payment-updated");
  redirect(`/pacientes/${patientId}`);
}

export async function deletePayment(id: string): Promise<void> {
  const user = await requireUser();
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
