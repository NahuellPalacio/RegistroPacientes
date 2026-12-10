"use client";

import { useActionState, useState } from "react";
import { ChoiceGroup } from "@/components/choice-group";
import { errorProps, FormField } from "@/components/form-field";
import { FormMessage } from "@/components/form-message";
import { SubmitButton } from "@/components/submit-button";
import { LinkButton } from "@/components/link-button";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import type { PaymentMethod } from "@/generated/prisma/enums";
import type { PatientOption } from "@/features/patients/queries";
import { formatMonth, monthsAround } from "@/lib/dates";
import { initialFormState, type FormState } from "@/lib/form";
import { centsToInput, formatARS } from "@/lib/money";
import { NAV_BACK } from "@/lib/transitions";
import { METHOD_CHOICES } from "../method-choices";

type Defaults = {
  patientId?: string;
  date: string;
  amount?: number;
  method?: PaymentMethod;
  forMonth?: string | null;
  notes?: string | null;
};

export function PaymentForm({
  action,
  patients,
  defaults,
  cancelHref,
  submitLabel,
  suggestBalance,
  today,
}: {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  patients: PatientOption[];
  defaults: Defaults;
  cancelHref: string;
  submitLabel: string;
  /** Al crear, sugiere como monto el saldo pendiente del paciente elegido. */
  suggestBalance: boolean;
  /** Hoy ("YYYY-MM-DD"), para armar la lista de meses. */
  today: string;
}) {
  const [state, formAction] = useActionState(action, initialFormState);
  const errors = state.fieldErrors;
  const value = (name: string, fallback?: string | null) => state.values?.[name] ?? fallback ?? "";

  const [patientId, setPatientId] = useState(value("patientId", defaults.patientId));
  const balanceOf = (id: string) => patients.find((p) => p.id === id)?.balance ?? 0;
  const suggested = (id: string) => {
    const balance = balanceOf(id);
    return suggestBalance && balance > 0 ? centsToInput(balance) : "";
  };
  const [amount, setAmount] = useState(() =>
    defaults.amount !== undefined ? centsToInput(defaults.amount) : suggested(patientId),
  );
  const balance = balanceOf(patientId);

  // Meses para asignar el pago: el que viene, este y los 12 anteriores (más el ya guardado, si es otro).
  const monthOptions = monthsAround(today, 1, 12);
  if (defaults.forMonth && !monthOptions.includes(defaults.forMonth)) monthOptions.push(defaults.forMonth);

  return (
    <form action={formAction} className="grid gap-5" noValidate>
      <FormMessage state={state} />

      <FormField label="Paciente" htmlFor="patientId" errors={errors?.patientId}>
        <NativeSelect id="patientId" name="patientId" className="w-full" required
          value={patientId}
          onChange={(e) => {
            setPatientId(e.target.value);
            if (suggestBalance) setAmount(suggested(e.target.value));
          }}
          {...errorProps("patientId", errors)}>
          <NativeSelectOption value="">Elegí un paciente…</NativeSelectOption>
          {patients.map((p) => (
            <NativeSelectOption key={p.id} value={p.id}>{p.name}</NativeSelectOption>
          ))}
        </NativeSelect>
      </FormField>

      <div className="grid gap-5 sm:grid-cols-2">
        <FormField label="Fecha" htmlFor="date" errors={errors?.date}>
          <Input id="date" name="date" type="date" required
            defaultValue={value("date", defaults.date)} {...errorProps("date", errors)} />
        </FormField>
        <FormField
          label="Monto ($)"
          htmlFor="amount"
          errors={errors?.amount}
          hint={suggestBalance && patientId && balance > 0 ? `Saldo pendiente: ${formatARS(balance)}` : undefined}
        >
          <Input id="amount" name="amount" inputMode="decimal" placeholder="30.000" required
            value={amount} onChange={(e) => setAmount(e.target.value)} {...errorProps("amount", errors)} />
        </FormField>
      </div>

      <FormField label="¿A qué mes corresponde?" htmlFor="forMonth" errors={errors?.forMonth}
        hint="Si elegís un mes, el pago cubre primero las sesiones de ese mes.">
        <NativeSelect id="forMonth" name="forMonth" className="w-full"
          defaultValue={value("forMonth", defaults.forMonth)} {...errorProps("forMonth", errors)}>
          <NativeSelectOption value="">Automático: a la deuda más vieja</NativeSelectOption>
          {monthOptions.map((key) => (
            <NativeSelectOption key={key} value={key}>{formatMonth(key)}</NativeSelectOption>
          ))}
        </NativeSelect>
      </FormField>

      <ChoiceGroup legend="Medio de pago" name="method" choices={METHOD_CHOICES} columns={2}
        defaultValue={value("method", defaults.method ?? "TRANSFER")} errors={errors?.method} />

      <FormField label="Notas (opcional)" htmlFor="notes" errors={errors?.notes}
        hint="Solo datos administrativos. No anotar información clínica.">
        <Textarea id="notes" name="notes" rows={2}
          defaultValue={value("notes", defaults.notes)} {...errorProps("notes", errors)} />
      </FormField>

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <LinkButton href={cancelHref} transitionTypes={NAV_BACK} variant="outline" className="h-12 w-full text-base sm:h-11 sm:w-auto">
          Cancelar
        </LinkButton>
        <SubmitButton>{submitLabel}</SubmitButton>
      </div>
    </form>
  );
}
