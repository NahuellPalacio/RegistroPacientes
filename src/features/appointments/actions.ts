"use server";

import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { isoToDate } from "@/lib/dates";
import { formValues, isId, validationError, type FormState } from "@/lib/form";
import { flash } from "@/lib/flash";
import { revalidateAll } from "@/lib/revalidate";
import { requireUser } from "@/lib/session";
import { appointmentSchema } from "./schema";

async function patientBelongsTo(userId: string, patientId: string) {
  return (await db.patient.count({ where: { id: patientId, userId } })) > 0;
}

export async function createAppointment(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const values = formValues(formData);
  const parsed = appointmentSchema.safeParse(values);
  if (!parsed.success) return validationError(parsed.error, values);

  const { patientId, date, ...rest } = parsed.data;
  if (!(await patientBelongsTo(user.id, patientId))) {
    return { status: "error", message: "No se encontró el paciente.", values };
  }

  await db.appointment.create({
    data: { ...rest, patientId, date: isoToDate(date), userId: user.id },
  });

  revalidateAll();
  await flash("appointment-created");
  redirect(`/pacientes/${patientId}`);
}

export async function updateAppointment(
  id: string,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireUser();
  const values = formValues(formData);
  const parsed = appointmentSchema.safeParse(values);
  if (!parsed.success) return validationError(parsed.error, values);

  const { patientId, date, ...rest } = parsed.data;
  if (!(await patientBelongsTo(user.id, patientId))) {
    return { status: "error", message: "No se encontró el paciente.", values };
  }

  if (!isId(id)) return { status: "error", message: "No se encontró la sesión.", values };
  const { count } = await db.appointment.updateMany({
    where: { id, userId: user.id },
    data: { ...rest, patientId, date: isoToDate(date) },
  });
  if (count === 0) return { status: "error", message: "No se encontró la sesión.", values };

  revalidateAll();
  await flash("appointment-updated");
  redirect(`/pacientes/${patientId}`);
}

export async function deleteAppointment(id: string): Promise<void> {
  const user = await requireUser();
  if (!isId(id)) redirect("/pacientes");
  const appointment = await db.appointment.findFirst({
    where: { id, userId: user.id },
    select: { patientId: true },
  });
  if (!appointment) redirect("/pacientes");

  await db.appointment.deleteMany({ where: { id, userId: user.id } });

  revalidateAll();
  await flash("appointment-deleted");
  redirect(`/pacientes/${appointment.patientId}`);
}
