import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ConfirmActionButton } from "@/components/confirm-action-button";
import { PageHeader } from "@/components/page-header";
import { PageTransition } from "@/components/page-transition";
import { deleteAppointment, updateAppointment } from "@/features/appointments/actions";
import { AppointmentForm } from "@/features/appointments/components/appointment-form";
import { getAppointment } from "@/features/appointments/queries";
import { fullName, listPatientOptions } from "@/features/patients/queries";
import { dateToISO } from "@/lib/dates";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Editar sesión" };

export default async function EditAppointmentPage(props: PageProps<"/sesiones/[id]/editar">) {
  const user = await requireUser();
  const { id } = await props.params;
  const appointment = await getAppointment(user.id, id);
  if (!appointment) notFound();
  const patients = await listPatientOptions(user.id, [appointment.patientId]);
  const backHref = `/pacientes/${appointment.patientId}`;

  return (
    <PageTransition className="grid gap-8">
      <div>
        <PageHeader title="Editar sesión" back={{ href: backHref, label: fullName(appointment.patient) }} />
        <AppointmentForm
          action={updateAppointment.bind(null, id)}
          patients={patients}
          defaults={{
            patientId: appointment.patientId,
            date: dateToISO(appointment.date),
            fee: appointment.fee,
            status: appointment.status,
            notes: appointment.notes,
          }}
          cancelHref={backHref}
          submitLabel="Guardar cambios"
        />
      </div>
      <div className="border-t pt-6">
        <ConfirmActionButton action={deleteAppointment.bind(null, id)} title="¿Eliminar esta sesión?"
          description="Se borra del historial y el saldo del paciente se recalcula. No se puede deshacer." confirmLabel="Eliminar">
          Eliminar sesión
        </ConfirmActionButton>
      </div>
    </PageTransition>
  );
}
