import type { ReactNode } from "react";
import { Label } from "@/components/ui/label";

export function FormField({
  label,
  htmlFor,
  errors,
  hint,
  children,
}: {
  label: string;
  htmlFor: string;
  errors?: string[];
  hint?: ReactNode;
  children: ReactNode;
}) {
  const error = errors?.[0];
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={htmlFor} className="text-[15px]">{label}</Label>
      {children}
      {error ? (
        <FieldError id={`${htmlFor}-error`}>{error}</FieldError>
      ) : hint ? (
        <p className="text-sm text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  );
}

export function FieldError({ id, children }: { id: string; children: ReactNode }) {
  return (
    <p id={id} className="animate-in text-sm font-medium text-destructive duration-200 fade-in slide-in-from-top-1">
      {children}
    </p>
  );
}

/** Props de accesibilidad para un input con posible error. */
export function errorProps(name: string, errors?: Record<string, string[] | undefined>) {
  const hasError = Boolean(errors?.[name]?.length);
  return {
    "aria-invalid": hasError || undefined,
    "aria-describedby": hasError ? `${name}-error` : undefined,
  };
}
