import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { PageTransition } from "@/components/page-transition";
import { createPatient } from "@/features/patients/actions";
import { PatientForm } from "@/features/patients/components/patient-form";
import { todayISO } from "@/lib/dates";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Nuevo paciente" };

export default async function NewPatientPage() {
  await requireUser();
  return (
    <PageTransition>
      <PageHeader title="Nuevo paciente" back={{ href: "/pacientes", label: "Pacientes" }} />
      <PatientForm action={createPatient} today={todayISO()} cancelHref="/pacientes" submitLabel="Guardar paciente" />
    </PageTransition>
  );
}
