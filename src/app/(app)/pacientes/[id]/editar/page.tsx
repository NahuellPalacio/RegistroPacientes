import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/page-header";
import { PageTransition } from "@/components/page-transition";
import { updatePatient } from "@/features/patients/actions";
import { PatientForm } from "@/features/patients/components/patient-form";
import { fullName, getPatient } from "@/features/patients/queries";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Editar paciente" };

export default async function EditPatientPage(props: PageProps<"/pacientes/[id]/editar">) {
  const user = await requireUser();
  const { id } = await props.params;
  const patient = await getPatient(user.id, id);
  if (!patient) notFound();

  return (
    <PageTransition>
      <PageHeader title="Editar paciente" back={{ href: `/pacientes/${id}`, label: fullName(patient) }} />
      <PatientForm
        action={updatePatient.bind(null, id)}
        patient={{
          firstName: patient.firstName,
          lastName: patient.lastName,
          phone: patient.phone,
          email: patient.email,
          notes: patient.notes,
        }}
        cancelHref={`/pacientes/${id}`}
        submitLabel="Guardar cambios"
      />
    </PageTransition>
  );
}
