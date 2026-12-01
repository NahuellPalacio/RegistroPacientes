import type { Metadata } from "next";
import { NoPatients } from "@/components/no-patients";
import { PageHeader } from "@/components/page-header";
import { PageTransition } from "@/components/page-transition";
import { listPatientOptions } from "@/features/patients/queries";
import { createPayment } from "@/features/payments/actions";
import { PaymentForm } from "@/features/payments/components/payment-form";
import { todayISO } from "@/lib/dates";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Registrar pago" };

export default async function NewPaymentPage(props: PageProps<"/pagos/nuevo">) {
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
      <PageHeader title="Registrar pago" back={back} />
      {patients.length === 0 ? (
        <NoPatients />
      ) : (
        <PaymentForm
          action={createPayment}
          patients={patients}
          defaults={{ patientId: preselected?.id, date: todayISO() }}
          cancelHref={back.href}
          submitLabel="Guardar pago"
          suggestBalance
          today={todayISO()}
        />
      )}
    </PageTransition>
  );
}
