"use client";

import { useFormStatus } from "react-dom";
import { Loader2Icon } from "lucide-react";
import { Button } from "@/components/ui/button";

export function SubmitButton({
  children,
  pendingText = "Guardando…",
  busy = false,
}: {
  children: React.ReactNode;
  pendingText?: string;
  /** Mantiene el estado "Guardando…" después de que la acción terminó (por ejemplo, mientras se cierra un diálogo). */
  busy?: boolean;
}) {
  const { pending: submitting } = useFormStatus();
  const pending = submitting || busy;
  return (
    <Button type="submit" disabled={pending} aria-busy={pending || undefined}
      className="h-12 w-full text-base disabled:opacity-80 sm:h-11 sm:w-auto sm:px-6">
      {pending ? (
        <>
          <Loader2Icon className="size-4 animate-spin" aria-hidden />
          {pendingText}
        </>
      ) : (
        children
      )}
    </Button>
  );
}
