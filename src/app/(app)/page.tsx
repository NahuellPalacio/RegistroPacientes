import Link from "next/link";
import { CalendarPlusIcon, ChevronRightIcon, CircleCheckBigIcon, MonitorSmartphoneIcon, WalletIcon } from "lucide-react";
import { BalanceBadge } from "@/components/balance-badge";
import { ConfirmActionButton } from "@/components/confirm-action-button";
import { EmptyState } from "@/components/empty-state";
import { LinkButton } from "@/components/link-button";
import { PageTransition } from "@/components/page-transition";
import { PatientAvatar } from "@/components/patient-avatar";
import { Card } from "@/components/ui/card";
import { logoutEverywhere } from "@/features/auth/actions";
import { getDashboardSummary } from "@/features/balances/queries";
import { fullName } from "@/features/patients/queries";
import { formatLongDate, todayISO } from "@/lib/dates";
import { formatARS } from "@/lib/money";
import { requireUser } from "@/lib/session";
import { NAV_FORWARD } from "@/lib/transitions";

export default async function HomePage() {
  const user = await requireUser();
  const summary = await getDashboardSummary(user.id);
  const firstName = user.name.split(" ")[0];
  const debtorCount = summary.debtors.length;

  return (
    <PageTransition className="grid gap-6">
      <header className="grid gap-0.5">
        <p className="text-sm font-medium text-muted-foreground">{formatLongDate(todayISO())}</p>
        <h1 className="text-2xl font-semibold tracking-tight">Hola, {firstName}</h1>
      </header>

      {/* Lo más importante de un vistazo: cuánto falta cobrar. */}
      <section aria-labelledby="por-cobrar"
        className="relative isolate overflow-hidden rounded-2xl bg-primary p-5 text-primary-foreground shadow-float">
        <span aria-hidden className="absolute -top-16 -right-12 -z-10 size-48 rounded-full bg-white/10" />
        <span aria-hidden className="absolute -right-4 -bottom-20 -z-10 size-40 rounded-full bg-white/5" />
        <h2 id="por-cobrar" className="text-sm font-medium text-primary-foreground/85">Por cobrar</h2>
        <p className="mt-1 text-4xl font-semibold tracking-tight tabular-nums">{formatARS(summary.totalOwed)}</p>
        <p className="mt-1 text-sm text-primary-foreground/85">
          {debtorCount === 0
            ? "Nadie tiene saldo pendiente"
            : debtorCount === 1
              ? "1 paciente con saldo pendiente"
              : `${debtorCount} pacientes con saldo pendiente`}
        </p>
        <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-white/20 pt-4">
          <div className="grid gap-0.5">
            <dt className="text-sm text-primary-foreground/85 first-letter:uppercase">Cobrado en {summary.monthLabel}</dt>
            <dd className="text-xl font-semibold tabular-nums">{formatARS(summary.collectedThisMonth)}</dd>
          </div>
          <div className="grid gap-0.5">
            <dt className="text-sm text-primary-foreground/85 first-letter:uppercase">Sesiones en {summary.monthLabel}</dt>
            <dd className="text-xl font-semibold tabular-nums">{summary.sessionsThisMonth}</dd>
          </div>
        </dl>
      </section>

      <div className="grid grid-cols-2 gap-3">
        <LinkButton href="/sesiones/nueva" transitionTypes={NAV_FORWARD} className="h-14 text-base">
          <CalendarPlusIcon className="size-5" aria-hidden />
          Registrar sesión
        </LinkButton>
        <LinkButton href="/pagos/nuevo" transitionTypes={NAV_FORWARD} variant="outline" className="h-14 text-base">
          <WalletIcon className="size-5" aria-hidden />
          Registrar pago
        </LinkButton>
      </div>

      <section className="grid gap-3" aria-labelledby="saldos">
        <h2 id="saldos" className="text-lg font-semibold tracking-tight">Saldos pendientes</h2>
        {debtorCount === 0 ? (
          <EmptyState icon={CircleCheckBigIcon} title="Nadie debe nada" description="Todos los pacientes están al día con sus pagos." />
        ) : (
          <Card className="py-0">
            <ul className="divide-y">
              {summary.debtors.map((p) => (
                <li key={p.id}>
                  <Link href={`/pacientes/${p.id}`} transitionTypes={NAV_FORWARD}
                    className="flex items-center gap-3 px-4 py-3 transition-colors duration-150 hover:bg-muted/60 active:bg-muted">
                    <PatientAvatar id={p.id} name={fullName(p)} />
                    <span className="min-w-0 flex-1 font-medium">
                      {fullName(p)}
                      {!p.active ? <span className="ml-2 text-sm font-normal text-muted-foreground">(archivado)</span> : null}
                    </span>
                    <BalanceBadge balance={p.balance} />
                    <ChevronRightIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
        )}
      </section>

      {/* Para un celular perdido o una compu ajena: cierra esta sesión y todas las demás. */}
      <section className="flex justify-center pt-2">
        <ConfirmActionButton
          action={logoutEverywhere}
          variant="ghost"
          destructive={false}
          icon={<MonitorSmartphoneIcon aria-hidden />}
          title="¿Cerrar sesión en todos los dispositivos?"
          description="Sirve si perdiste el celular o dejaste la sesión abierta en otra compu. Vas a tener que ingresar de nuevo en cada uno."
          confirmLabel="Cerrar todas"
          className="h-10 w-auto text-sm text-muted-foreground"
        >
          <MonitorSmartphoneIcon aria-hidden />
          Cerrar sesión en todos los dispositivos
        </ConfirmActionButton>
      </section>
    </PageTransition>
  );
}
