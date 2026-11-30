"use client";

import { useActionState } from "react";
import { errorProps, FormField } from "@/components/form-field";
import { FormMessage } from "@/components/form-message";
import { SubmitButton } from "@/components/submit-button";
import { LinkButton } from "@/components/link-button";
import { Input } from "@/components/ui/input";
import { initialFormState, type FormState } from "@/lib/form";
import { NAV_BACK } from "@/lib/transitions";

/** Formulario para cargar un valor por sesión nuevo (actualización de honorarios). */
export function FeeForm({
  action,
  today,
  cancelHref,
}: {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  /** Hoy ("YYYY-MM-DD"): fecha sugerida y máxima. */
  today: string;
  cancelHref: string;
}) {
  const [state, formAction] = useActionState(action, initialFormState);
  const errors = state.fieldErrors;
  const value = (name: string, fallback = "") => state.values?.[name] ?? fallback;

  return (
    <form action={formAction} className="grid gap-5" noValidate>
      <FormMessage state={state} />

      <div className="grid gap-5 sm:grid-cols-2">
        <FormField label="Nuevo valor por sesión ($)" htmlFor="fee" errors={errors?.fee}>
          <Input id="fee" name="fee" inputMode="decimal" required
            defaultValue={value("fee")} {...errorProps("fee", errors)} />
        </FormField>
        <FormField label="Rige desde" htmlFor="validFrom" errors={errors?.validFrom}>
          <Input id="validFrom" name="validFrom" type="date" max={today} required
            defaultValue={value("validFrom", today)} {...errorProps("validFrom", errors)} />
        </FormField>
      </div>

      <p className="text-sm text-muted-foreground">
        Las sesiones que ya cargaste no cambian. Al registrar una sesión, se sugiere el valor que regía en esa fecha.
      </p>

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <LinkButton href={cancelHref} transitionTypes={NAV_BACK} variant="outline" className="h-12 w-full text-base sm:h-11 sm:w-auto">
          Cancelar
        </LinkButton>
        <SubmitButton>Guardar nuevo valor</SubmitButton>
      </div>
    </form>
  );
}
