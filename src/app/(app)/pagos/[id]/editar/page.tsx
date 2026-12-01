import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ConfirmActionButton } from "@/components/confirm-action-button";
import { PageHeader } from "@/components/page-header";
import { PageTransition } from "@/components/page-transition";
import { fullName, listPatientOptions } from "@/features/patients/queries";
import { deletePayment, updatePayment } from "@/features/payments/actions";
import { PaymentForm } from "@/features/payments/components/payment-form";
import { getPayment } from "@/features/payments/queries";
import { dateToISO, todayISO } from "@/lib/dates";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Editar pago" };

export default async function EditPaymentPage(props: PageProps<"/pagos/[id]/editar">) {
  const user = await requireUser();
  const { id } = await props.params;
  const payment = await getPayment(user.id, id);
  if (!payment) notFound();
  const patients = await listPatientOptions(user.id, [payment.patientId]);
  const backHref = `/pacientes/${payment.patientId}`;

  return (
    <PageTransition className="grid gap-8">
      <div>
        <PageHeader title="Editar pago" back={{ href: backHref, label: fullName(payment.patient) }} />
        <PaymentForm
          action={updatePayment.bind(null, id)}
          patients={patients}
          defaults={{
            patientId: payment.patientId,
            date: dateToISO(payment.date),
            amount: payment.amount,
            method: payment.method,
            forMonth: payment.forMonth,
            notes: payment.notes,
          }}
          cancelHref={backHref}
          submitLabel="Guardar cambios"
          suggestBalance={false}
          today={todayISO()}
        />
      </div>
      <div className="border-t pt-6">
        <ConfirmActionButton action={deletePayment.bind(null, id)} title="¿Eliminar este pago?"
          description="Se borra del historial y el saldo del paciente se recalcula. No se puede deshacer." confirmLabel="Eliminar">
          Eliminar pago
        </ConfirmActionButton>
      </div>
    </PageTransition>
  );
}
