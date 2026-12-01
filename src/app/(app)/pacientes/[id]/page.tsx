import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  CalendarPlusIcon,
  CircleAlertIcon,
  CircleCheckBigIcon,
  MailIcon,
  PencilIcon,
  PhoneIcon,
  PiggyBankIcon,
  WalletIcon,
} from "lucide-react";
import { ConfirmActionButton } from "@/components/confirm-action-button";
import { PageHeader } from "@/components/page-header";
import { LinkButton } from "@/components/link-button";
import { PageTransition } from "@/components/page-transition";
import { PatientAvatar } from "@/components/patient-avatar";
import { Card, CardContent } from "@/components/ui/card";
import { MonthlyHistory } from "@/features/balances/components/monthly-history";
import { getPatientLedger } from "@/features/balances/queries";
import { setPatientActive } from "@/features/patients/actions";
import { FeeCard } from "@/features/patients/components/fee-card";
import { fullName, getMonthColors, getPatient, getPatientFees } from "@/features/patients/queries";
import { formatARS } from "@/lib/money";
import { requireUser } from "@/lib/session";
import { NAV_FORWARD } from "@/lib/transitions";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Paciente" };

export default async function PatientPage(props: PageProps<"/pacientes/[id]">) {
  const user = await requireUser();
  const { id } = await props.params;
  const [patient, fees, ledger, monthColors] = await Promise.all([
    getPatient(user.id, id),
    getPatientFees(user.id, id),
    getPatientLedger(user.id, id),
    getMonthColors(user.id, id),
  ]);
  if (!patient) notFound();

  const name = fullName(patient);
  const { balance } = ledger.balance;
  // Color + ícono + texto: el estado se entiende aunque no se distingan los colores.
  const status =
    balance > 0
      ? { label: `Debe ${formatARS(balance)}`, icon: CircleAlertIcon, soft: "bg-debt-soft text-debt-strong", strong: "text-debt-strong" }
      : balance < 0
        ? { label: `A favor ${formatARS(-balance)}`, icon: PiggyBankIcon, soft: "bg-credit-soft text-credit-strong", strong: "text-credit-strong" }
        : { label: "Al día", icon: CircleCheckBigIcon, soft: "bg-paid-soft text-paid-strong", strong: "text-paid-strong" };
  const StatusIcon = status.icon;

  return (
    <PageTransition className="grid gap-6">
      <PageHeader
        title={name}
        leading={<PatientAvatar id={patient.id} name={name} size="lg" />}
        description={
          !patient.active ? (
            <span className="inline-flex rounded-full bg-muted px-2 py-0.5 text-sm font-medium">Archivado</span>
          ) : undefined
        }
        back={{ href: "/pacientes", label: "Pacientes" }}
        actions={
          <LinkButton href={`/pacientes/${id}/editar`} transitionTypes={NAV_FORWARD} variant="outline" className="h-10">
            <PencilIcon aria-hidden />
            Editar
          </LinkButton>
        }
      />

      <Card>
        <CardContent className="grid gap-4">
          <div className="flex items-start gap-3">
            <span className={cn("flex size-11 shrink-0 items-center justify-center rounded-full", status.soft)}>
              <StatusIcon className="size-6" aria-hidden />
            </span>
            <div className="grid gap-0.5">
              <span className="text-sm text-muted-foreground">Saldo</span>
              <span className={cn("text-3xl leading-tight font-semibold tracking-tight tabular-nums", status.strong)}>
                {status.label}
              </span>
              {ledger.unpaidCount > 0 ? (
                <span className="text-sm text-muted-foreground">
                  {ledger.unpaidCount === 1 ? "1 sesión pendiente de pago" : `${ledger.unpaidCount} sesiones pendientes de pago`}
                </span>
              ) : null}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <LinkButton href={`/sesiones/nueva?paciente=${id}`} transitionTypes={NAV_FORWARD} className="h-12 text-base">
              <CalendarPlusIcon className="size-5" aria-hidden />
              Registrar sesión
            </LinkButton>
            <LinkButton href={`/pagos/nuevo?paciente=${id}`} transitionTypes={NAV_FORWARD} variant="outline" className="h-12 text-base">
              <WalletIcon className="size-5" aria-hidden />
              Registrar pago
            </LinkButton>
          </div>
        </CardContent>
      </Card>

      <FeeCard patientId={id} fees={fees} />

      {patient.phone || patient.email || patient.notes ? (
        <Card size="sm">
          <CardContent className="grid gap-1 text-base">
            {patient.phone ? (
              <a href={`tel:${patient.phone}`}
                className="-mx-2 flex min-h-11 items-center gap-3 rounded-lg px-2 transition-colors hover:bg-muted/60 active:bg-muted">
                <PhoneIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden /> {patient.phone}
              </a>
            ) : null}
            {patient.email ? (
              <a href={`mailto:${patient.email}`}
                className="-mx-2 flex min-h-11 items-center gap-3 rounded-lg px-2 break-all transition-colors hover:bg-muted/60 active:bg-muted">
                <MailIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden /> {patient.email}
              </a>
            ) : null}
            {patient.notes ? <p className="py-1 whitespace-pre-line text-muted-foreground">{patient.notes}</p> : null}
          </CardContent>
        </Card>
      ) : null}

      <section className="grid gap-3" aria-labelledby="mes-a-mes">
        <h2 id="mes-a-mes" className="text-lg font-semibold tracking-tight">Mes a mes</h2>
        <MonthlyHistory patientId={id} months={ledger.months} colors={monthColors} />
      </section>

      <div className="flex justify-end">
        <ConfirmActionButton
          action={setPatientActive.bind(null, id, !patient.active)}
          variant="outline"
          destructive={false}
          title={patient.active ? `¿Archivar a ${name}?` : `¿Reactivar a ${name}?`}
          description={
            patient.active
              ? "Deja de aparecer en las listas, pero se conserva todo su historial. Lo podés reactivar cuando quieras."
              : "Vuelve a aparecer en las listas y al registrar sesiones y pagos."
          }
          confirmLabel={patient.active ? "Archivar" : "Reactivar"}
        >
          {patient.active ? "Archivar paciente" : "Reactivar paciente"}
        </ConfirmActionButton>
      </div>
    </PageTransition>
  );
}
