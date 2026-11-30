import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Trash2Icon } from "lucide-react";
import { ConfirmActionButton } from "@/components/confirm-action-button";
import { PageHeader } from "@/components/page-header";
import { PageTransition } from "@/components/page-transition";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { addPatientFee, deletePatientFee } from "@/features/patients/actions";
import { FeeForm } from "@/features/patients/components/fee-form";
import { feeChange, formatChange } from "@/features/patients/fees";
import { fullName, getPatient, getPatientFees } from "@/features/patients/queries";
import { dateToISO, formatDate, timeSince, todayISO } from "@/lib/dates";
import { formatARS } from "@/lib/money";
import { requireUser } from "@/lib/session";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Valor por sesión" };

export default async function PatientFeesPage(props: PageProps<"/pacientes/[id]/honorarios">) {
  const user = await requireUser();
  const { id } = await props.params;
  const [patient, fees] = await Promise.all([getPatient(user.id, id), getPatientFees(user.id, id)]);
  if (!patient) notFound();
  const backHref = `/pacientes/${id}`;

  return (
    <PageTransition className="grid gap-6">
      <div>
        <PageHeader
          title="Valor por sesión"
          description={`${fullName(patient)} · hoy: ${formatARS(patient.sessionFee)}`}
          back={{ href: backHref, label: fullName(patient) }}
        />
        <FeeForm action={addPatientFee.bind(null, id)} today={todayISO()} cancelHref={backHref} />
      </div>

      <Card className="pb-0">
        <CardHeader>
          <CardTitle>Historial de valores</CardTitle>
        </CardHeader>
        <CardContent className="px-0">
          <ul className="divide-y border-t">
            {fees.map((entry, index) => {
              const previous = fees[index + 1];
              const change = previous ? feeChange(previous.fee, entry.fee) : null;
              return (
                <li key={entry.id} className="flex items-center justify-between gap-3 px-4 py-3">
                  <span className="grid gap-0.5">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="text-base font-medium tabular-nums">{formatARS(entry.fee)}</span>
                      {index === 0 ? (
                        <span className="rounded-full bg-paid-soft px-2 py-0.5 text-xs font-medium text-paid-strong">
                          Vigente
                        </span>
                      ) : null}
                      {change !== null ? (
                        <span className={cn("text-sm font-medium tabular-nums", change > 0 ? "text-paid-strong" : "text-muted-foreground")}>
                          {formatChange(change)}
                        </span>
                      ) : null}
                    </span>
                    <span className="text-sm text-muted-foreground">
                      Desde el {formatDate(entry.validFrom)} · {timeSince(dateToISO(entry.validFrom))}
                    </span>
                  </span>
                  {fees.length > 1 ? (
                    <ConfirmActionButton
                      action={deletePatientFee.bind(null, entry.id)}
                      title={`¿Borrar el valor de ${formatARS(entry.fee)}?`}
                      description={`Es el que rige desde el ${formatDate(entry.validFrom)}. Las sesiones ya cargadas no cambian.`}
                      confirmLabel="Borrar"
                      variant="ghost"
                      label={`Borrar el valor de ${formatARS(entry.fee)}`}
                      className="size-11 w-11 shrink-0 text-muted-foreground hover:text-destructive sm:w-11"
                    >
                      <Trash2Icon aria-hidden />
                    </ConfirmActionButton>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </CardContent>
      </Card>
    </PageTransition>
  );
}
