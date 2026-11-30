"use client";

import { useActionState } from "react";
import { FormField } from "@/components/form-field";
import { FormMessage } from "@/components/form-message";
import { SubmitButton } from "@/components/submit-button";
import { Input } from "@/components/ui/input";
import { initialFormState } from "@/lib/form";
import { login } from "../actions";

export function LoginForm() {
  const [state, formAction] = useActionState(login, initialFormState);
  return (
    <form action={formAction} className="grid gap-5">
      <FormMessage state={state} />
      <FormField label="Email" htmlFor="email">
        <Input id="email" name="email" type="email" autoComplete="email" required
          defaultValue={state.values?.email ?? ""} className="h-11 text-base" />
      </FormField>
      <FormField label="Contraseña" htmlFor="password">
        <Input id="password" name="password" type="password" autoComplete="current-password" required
          className="h-11 text-base" />
      </FormField>
      <SubmitButton pendingText="Ingresando…">Ingresar</SubmitButton>
    </form>
  );
}
