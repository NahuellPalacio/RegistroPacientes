import type { Metadata } from "next";
import { NoPatients } from "@/components/no-patients";
import { PageHeader } from "@/components/page-header";
import { PageTransition } from "@/components/page-transition";
import { createAppointment } from "@/features/appointments/actions";
import { AppointmentForm } from "@/features/appointments/components/appointment-form";
import { listPatientOptions } from "@/features/patients/queries";
import { todayISO } from "@/lib/dates";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Registrar sesión" };

export default async function NewAppointmentPage(props: PageProps<"/sesiones/nueva">) {
  const user = await requireUser();
  const { paciente } = await props.searchParams;
  const requested = typeof paciente === "string" ? paciente : undefined;
  const patients = await listPatientOptions(user.id, requested ? [requested] : []);
  const preselected = patients.find((p) => p.id === requested);
  const back = preselected
    ? { href: `/pacientes/${preselected.id}`, label: preselected.name }
    : { href: "/", label: "Inicio" };

  return (
    <PageTransition>
      <PageHeader title="Registrar sesión" back={back} />
      {patients.length === 0 ? (
        <NoPatients />
      ) : (
        <AppointmentForm
          action={createAppointment}
          patients={patients}
          defaults={{ patientId: preselected?.id, date: todayISO() }}
          cancelHref={back.href}
          submitLabel="Guardar sesión"
        />
      )}
    </PageTransition>
  );
}
