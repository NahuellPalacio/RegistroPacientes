"use client";

import { useActionState } from "react";
import { errorProps, FormField } from "@/components/form-field";
import { FormMessage } from "@/components/form-message";
import { SubmitButton } from "@/components/submit-button";
import { LinkButton } from "@/components/link-button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { initialFormState, type FormState } from "@/lib/form";
import { NAV_BACK } from "@/lib/transitions";

type PatientDefaults = {
  firstName: string;
  lastName: string;
  phone: string | null;
  email: string | null;
  notes: string | null;
};

/**
 * Alta (sin `patient`): pide también el valor por sesión inicial y desde cuándo rige.
 * Edición (con `patient`): solo los datos; el valor se actualiza desde la ficha.
 */
export function PatientForm({
  action,
  patient,
  today,
  cancelHref,
  submitLabel,
}: {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  patient?: PatientDefaults;
  /** Hoy ("YYYY-MM-DD"), para la fecha del valor inicial. Solo en el alta. */
  today?: string;
  cancelHref: string;
  submitLabel: string;
}) {
  const [state, formAction] = useActionState(action, initialFormState);
  const errors = state.fieldErrors;
  const value = (name: string, fallback?: string | null) =>
    state.values?.[name] ?? fallback ?? "";

  return (
    <form action={formAction} className="grid gap-5" noValidate>
      <FormMessage state={state} />

      <div className="grid gap-5 sm:grid-cols-2">
        <FormField label="Nombre" htmlFor="firstName" errors={errors?.firstName}>
          <Input id="firstName" name="firstName" autoComplete="off" required
            defaultValue={value("firstName", patient?.firstName)} {...errorProps("firstName", errors)} />
        </FormField>
        <FormField label="Apellido" htmlFor="lastName" errors={errors?.lastName}>
          <Input id="lastName" name="lastName" autoComplete="off" required
            defaultValue={value("lastName", patient?.lastName)} {...errorProps("lastName", errors)} />
        </FormField>
      </div>

      {patient ? null : (
        <div className="grid gap-5 sm:grid-cols-2">
          <FormField
            label="Valor por sesión ($)"
            htmlFor="sessionFee"
            errors={errors?.sessionFee}
            hint="Se sugiere al registrar cada sesión. Después lo podés actualizar desde la ficha."
          >
            <Input id="sessionFee" name="sessionFee" inputMode="decimal" placeholder="30.000" required
              defaultValue={value("sessionFee")} {...errorProps("sessionFee", errors)} />
          </FormField>
          <FormField
            label="Le cobrás este valor desde"
            htmlFor="feeValidFrom"
            errors={errors?.feeValidFrom}
            hint="Si ya es paciente, poné desde cuándo le cobrás este valor."
          >
            <Input id="feeValidFrom" name="feeValidFrom" type="date" max={today} required
              defaultValue={value("feeValidFrom", today)} {...errorProps("feeValidFrom", errors)} />
          </FormField>
        </div>
      )}

      <div className="grid gap-5 sm:grid-cols-2">
        <FormField label="Teléfono (opcional)" htmlFor="phone" errors={errors?.phone}>
          <Input id="phone" name="phone" type="tel" autoComplete="off"
            defaultValue={value("phone", patient?.phone)} {...errorProps("phone", errors)} />
        </FormField>
        <FormField label="Email (opcional)" htmlFor="email" errors={errors?.email}>
          <Input id="email" name="email" type="email" autoComplete="off"
            defaultValue={value("email", patient?.email)} {...errorProps("email", errors)} />
        </FormField>
      </div>

      <FormField
        label="Notas (opcional)"
        htmlFor="notes"
        errors={errors?.notes}
        hint="Solo datos administrativos (por ejemplo: «paga por transferencia a fin de mes»). No anotar información clínica."
      >
        <Textarea id="notes" name="notes" rows={3}
          defaultValue={value("notes", patient?.notes)} {...errorProps("notes", errors)} />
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
