"use client";

import { useActionState, useState } from "react";
import { CalendarXIcon, UserCheckIcon, UserXIcon } from "lucide-react";
import { ChoiceGroup, type Choice } from "@/components/choice-group";
import { errorProps, FormField } from "@/components/form-field";
import { FormMessage } from "@/components/form-message";
import { SubmitButton } from "@/components/submit-button";
import { LinkButton } from "@/components/link-button";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import type { AppointmentStatus } from "@/generated/prisma/enums";
import { feeOn } from "@/features/patients/fees";
import type { PatientOption } from "@/features/patients/queries";
import { initialFormState, type FormState } from "@/lib/form";
import { centsToInput } from "@/lib/money";
import { NAV_BACK } from "@/lib/transitions";

const STATUS_CHOICES: (Choice & { value: AppointmentStatus })[] = [
  { value: "ATTENDED", label: "Asistió", description: "Se cobra", icon: UserCheckIcon },
  { value: "NO_SHOW_CHARGED", label: "Ausente sin aviso", description: "Se cobra igual", icon: UserXIcon },
  { value: "CANCELLED", label: "Cancelada", description: "No se cobra", icon: CalendarXIcon },
];

type Defaults = {
  patientId?: string;
  date: string;
  fee?: number;
  status?: AppointmentStatus;
  notes?: string | null;
};

export function AppointmentForm({
  action,
  patients,
  defaults,
  cancelHref,
  submitLabel,
}: {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  patients: Pick<PatientOption, "id" | "name" | "fees">[];
  defaults: Defaults;
  cancelHref: string;
  submitLabel: string;
}) {
  const [state, formAction] = useActionState(action, initialFormState);
  const errors = state.fieldErrors;
  const value = (name: string, fallback?: string | null) => state.values?.[name] ?? fallback ?? "";

  // El valor se completa con el que regía para ese paciente en la fecha de la sesión,
  // pero se puede editar. Si se edita a mano, cambiar la fecha ya no lo pisa.
  const suggestedFee = (patientId: string, date: string) => {
    const p = patients.find((p) => p.id === patientId);
    const cents = p ? feeOn(p.fees, date) : undefined;
    return cents === undefined ? "" : centsToInput(cents);
  };
  const [patientId, setPatientId] = useState(value("patientId", defaults.patientId));
  const [date, setDate] = useState(value("date", defaults.date));
  const [fee, setFee] = useState(() =>
    defaults.fee !== undefined ? centsToInput(defaults.fee) : suggestedFee(patientId, date),
  );
  const [feeEdited, setFeeEdited] = useState(defaults.fee !== undefined);

  return (
    <form action={formAction} className="grid gap-5" noValidate>
      <FormMessage state={state} />

      <FormField label="Paciente" htmlFor="patientId" errors={errors?.patientId}>
        <NativeSelect id="patientId" name="patientId" className="w-full" required
          defaultValue={value("patientId", defaults.patientId)}
          onChange={(e) => {
            setPatientId(e.target.value);
            setFee(suggestedFee(e.target.value, date));
            setFeeEdited(false);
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
            defaultValue={value("date", defaults.date)}
            onChange={(e) => {
              setDate(e.target.value);
              if (!feeEdited && e.target.value) setFee(suggestedFee(patientId, e.target.value));
            }}
            {...errorProps("date", errors)} />
        </FormField>
        <FormField label="Valor ($)" htmlFor="fee" errors={errors?.fee}
          hint={defaults.fee === undefined ? "Se completa con el valor del paciente para esa fecha." : undefined}>
          <Input id="fee" name="fee" inputMode="decimal" placeholder="30.000" required
            value={fee}
            onChange={(e) => {
              setFee(e.target.value);
              setFeeEdited(true);
            }}
            {...errorProps("fee", errors)} />
        </FormField>
      </div>

      <ChoiceGroup legend="¿Cómo fue la sesión?" name="status" choices={STATUS_CHOICES}
        defaultValue={value("status", defaults.status ?? "ATTENDED")} errors={errors?.status} />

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
