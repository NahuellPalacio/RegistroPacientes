import Link from "next/link";
import { ArrowDownLeftIcon, CalendarDaysIcon, CalendarIcon, ChevronDownIcon, ChevronRightIcon } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { APPOINTMENT_STATUS_SHORT, COVERAGE_LABELS } from "@/features/appointments/labels";
import { MonthColorFrame, MonthColorPicker } from "@/features/patients/components/month-color";
import type { MonthColor } from "@/features/patients/month-colors";
import { MonthPaymentDialog } from "@/features/payments/components/month-payment-dialog";
import { PAYMENT_METHOD_LABELS } from "@/features/payments/labels";
import { formatDate, formatMonth, monthKey, todayISO } from "@/lib/dates";
import { formatARS } from "@/lib/money";
import { NAV_FORWARD } from "@/lib/transitions";
import { cn } from "@/lib/utils";
import type { getPatientLedger } from "../queries";

type Months = Awaited<ReturnType<typeof getPatientLedger>>["months"];
type Month = Months[number];

/**
 * Cuenta del paciente separada por mes: total de cada mes, lo pagado, lo que falta y sus movimientos.
 * Cada mes se puede pintar de un color y tiene su botón para registrar un pago de ese mes.
 */
export function MonthlyHistory({
  patientId,
  months,
  colors,
}: {
  patientId: string;
  months: Months;
  /** "YYYY-MM" → color elegido. */
  colors: Record<string, MonthColor>;
}) {
  if (months.length === 0) {
    return (
      <EmptyState icon={CalendarDaysIcon} title="Todavía no hay movimientos"
        description="Cuando registres sesiones o pagos, acá vas a ver el total de cada mes." />
    );
  }
  const today = todayISO();
  return (
    <div className="grid gap-3">
      {months.map((month, index) => (
        <MonthCard key={month.month} patientId={patientId} month={month} color={colors[month.month] ?? null}
          today={today} defaultOpen={index === 0} />
      ))}
    </div>
  );
}

function MonthCard({
  patientId,
  month,
  color,
  today,
  defaultOpen,
}: {
  patientId: string;
  month: Month;
  color: MonthColor | null;
  today: string;
  defaultOpen: boolean;
}) {
  // Sesiones y pagos del mes en una sola lista, de lo más nuevo a lo más viejo.
  const movements = [
    ...month.appointments.map((a) => ({ kind: "appointment" as const, key: `a-${a.id}`, date: a.date, createdAt: a.createdAt, appointment: a })),
    ...month.payments.map((p) => ({ kind: "payment" as const, key: `p-${p.id}`, date: p.date, createdAt: p.createdAt, payment: p })),
  ].sort((a, b) => b.date.getTime() - a.date.getTime() || b.createdAt.getTime() - a.createdAt.getTime());
  const paidRatio = month.charged > 0 ? Math.min(month.covered / month.charged, 1) : 0;

  return (
    <MonthColorFrame patientId={patientId} month={month.month} color={color} defaultOpen={defaultOpen}
      className="animated-details group overflow-hidden rounded-xl bg-card text-sm shadow-card ring-1 ring-foreground/[0.06]">
      <summary className="grid cursor-pointer list-none gap-2.5 px-4 py-3 transition-colors duration-150 select-none hover:bg-muted/50 active:bg-muted [&::-webkit-details-marker]:hidden">
        <span className="flex items-center justify-between gap-3">
          <span className="grid gap-0.5">
            <span className="text-base font-medium">{formatMonth(month.month)}</span>
            <span className="text-muted-foreground tabular-nums">{sessionsLabel(month)}</span>
          </span>
          <span className="flex items-center gap-2">
            <MonthStatus month={month} />
            <ChevronDownIcon className="size-4 text-muted-foreground transition-transform duration-300 ease-out group-open:rotate-180" aria-hidden />
          </span>
        </span>
        {month.charged > 0 ? (
          // Barra de cuánto del mes está pagado (el número exacto está en el detalle y en la etiqueta).
          <span aria-hidden className="h-1.5 overflow-hidden rounded-full bg-muted">
            <span
              className={cn("block h-full origin-left rounded-full animate-[progress-grow_700ms_var(--ease-out)_both]", paidRatio >= 1 ? "bg-paid" : "bg-debt")}
              style={{ width: `${Math.max(paidRatio * 100, paidRatio > 0 ? 4 : 0)}%` }}
            />
          </span>
        ) : null}
      </summary>

      <div className="border-t">
        <dl className="grid grid-cols-2 gap-x-4 gap-y-3 px-4 py-3 sm:grid-cols-4">
          <Stat label="Total del mes" value={month.charged} strong />
          <Stat label="Pagado" value={month.covered} />
          <Stat label="Falta pagar" value={month.pending} tone={month.pending > 0 ? "text-debt-strong" : undefined} />
          <Stat label="Pagos del mes" value={month.received} />
        </dl>
        {month.received !== month.covered ? (
          <p className="px-4 pb-3 text-muted-foreground">
            Los pagos sin mes asignado (y lo que sobra de un mes) se aplican a la deuda más vieja, por eso los pagos del mes pueden no coincidir con lo pagado.
          </p>
        ) : null}
        <MonthPaymentDialog patientId={patientId} month={month.month} pending={month.pending} received={month.received} today={today} />

        <ul className="divide-y border-t">
          {movements.map((m) =>
            m.kind === "appointment" ? (
              <li key={m.key}>
                <Link href={`/sesiones/${m.appointment.id}/editar`} transitionTypes={NAV_FORWARD}
                  className="flex items-center gap-3 px-4 py-3 transition-colors duration-150 hover:bg-muted/50 active:bg-muted">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground">
                    <CalendarIcon className="size-4" aria-hidden />
                  </span>
                  <span className="grid min-w-0 flex-1 gap-0.5">
                    <span className="text-base font-medium wrap-anywhere hyphens-auto">Sesión · {APPOINTMENT_STATUS_SHORT[m.appointment.status]}</span>
                    <span className="flex flex-wrap items-center gap-2 text-muted-foreground">
                      {formatDate(m.date)}
                      {m.appointment.coverage !== "PAID" ? (
                        <span className={cn("rounded-full px-2 py-0.5 text-xs font-medium", COVERAGE_LABELS[m.appointment.coverage].tone)}>
                          {COVERAGE_LABELS[m.appointment.coverage].label}
                          {m.appointment.coverage === "PARTIAL" ? ` · falta ${formatARS(m.appointment.pending)}` : null}
                        </span>
                      ) : null}
                    </span>
                  </span>
                  <span className={cn("text-base font-medium tabular-nums", m.appointment.coverage === "NOT_CHARGED" && "text-muted-foreground line-through")}>
                    {formatARS(m.appointment.fee)}
                  </span>
                  <ChevronRightIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                </Link>
              </li>
            ) : (
              <li key={m.key}>
                <Link href={`/pagos/${m.payment.id}/editar`} transitionTypes={NAV_FORWARD}
                  className="flex items-center gap-3 px-4 py-3 transition-colors duration-150 hover:bg-muted/50 active:bg-muted">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-paid-soft text-paid-strong">
                    <ArrowDownLeftIcon className="size-4" aria-hidden />
                  </span>
                  <span className="grid min-w-0 flex-1 gap-0.5">
                    <span className="text-base font-medium wrap-anywhere hyphens-auto">Pago · {PAYMENT_METHOD_LABELS[m.payment.method]}</span>
                    <span className="text-muted-foreground">
                      {/* Pago asignado a este mes pero recibido en otro: se aclara. */}
                      {monthKey(m.date) !== month.month ? `Recibido el ${formatDate(m.date)}` : formatDate(m.date)}
                    </span>
                  </span>
                  <span className="text-base font-medium text-paid-strong tabular-nums">+{formatARS(m.payment.amount)}</span>
                  <ChevronRightIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                </Link>
              </li>
            ),
          )}
        </ul>
        <div className="border-t">
          <MonthColorPicker monthLabel={formatMonth(month.month)} />
        </div>
      </div>
    </MonthColorFrame>
  );
}

function sessionsLabel(month: Month) {
  const parts: string[] = [];
  if (month.chargedSessions > 0) {
    parts.push(month.chargedSessions === 1 ? "1 sesión" : `${month.chargedSessions} sesiones`);
    parts.push(formatARS(month.charged));
  }
  if (month.cancelledSessions > 0) {
    parts.push(month.cancelledSessions === 1 ? "1 cancelada" : `${month.cancelledSessions} canceladas`);
  }
  return parts.length > 0 ? parts.join(" · ") : "Sin sesiones";
}

function MonthStatus({ month }: { month: Month }) {
  if (month.pending > 0) {
    return (
      <span className="rounded-full bg-debt-soft px-2.5 py-0.5 text-sm font-medium whitespace-nowrap text-debt-strong tabular-nums">
        Debe {formatARS(month.pending)}
      </span>
    );
  }
  if (month.charged > 0) {
    return (
      <span className="rounded-full bg-paid-soft px-2.5 py-0.5 text-sm font-medium whitespace-nowrap text-paid-strong">
        Pagado
      </span>
    );
  }
  return null;
}

function Stat({ label, value, strong, tone }: { label: string; value: number; strong?: boolean; tone?: string }) {
  return (
    <div className="grid gap-0.5">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className={cn("tabular-nums", strong ? "text-base font-semibold" : "font-medium", tone)}>{formatARS(value)}</dd>
    </div>
  );
}
