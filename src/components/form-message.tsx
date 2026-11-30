"use client";

import { useEffect, useRef } from "react";
import { CircleAlertIcon } from "lucide-react";
import type { FormState } from "@/lib/form";

/**
 * Mensaje general de error del formulario. Cuando el servidor marca campos con error,
 * lleva el foco al primero (en el celular, además, lo deja a la vista).
 */
export function FormMessage({ state }: { state: FormState }) {
  const ref = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    if (state.status !== "error") return;
    const form = ref.current?.closest("form");
    form?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [state]);

  if (state.status !== "error" || !state.message) return null;
  return (
    <p
      ref={ref}
      role="alert"
      className="flex animate-in items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-sm text-destructive duration-200 fade-in slide-in-from-top-1"
    >
      <CircleAlertIcon className="mt-0.5 size-4 shrink-0" aria-hidden />
      {state.message}
    </p>
  );
}
