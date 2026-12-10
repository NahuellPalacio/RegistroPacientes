"use client";

import { useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { ArchiveIcon, Loader2Icon, Trash2Icon } from "lucide-react";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { notifyFlash } from "@/components/toaster";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * Botón que pide confirmación en un diálogo antes de ejecutar una Server Action.
 * Pensado para eliminar, archivar o reactivar.
 */
export function ConfirmActionButton({
  action,
  title,
  description,
  confirmLabel,
  destructive = true,
  children,
  variant = "destructive",
  className,
  label,
  icon,
}: {
  action: () => Promise<void>;
  /** Pregunta del diálogo, por ejemplo "¿Eliminar esta sesión?". */
  title: string;
  /** Qué pasa si confirma. */
  description?: string;
  /** Texto del botón que confirma ("Eliminar"). */
  confirmLabel: string;
  /** Acción que borra algo: diálogo y botón en rojo. */
  destructive?: boolean;
  children: React.ReactNode;
  variant?: "destructive" | "outline" | "ghost";
  /** Reemplaza el tamaño por defecto (botón grande, ancho completo en el celular). */
  className?: string;
  /** Texto para lectores de pantalla, si el botón es solo un ícono. */
  label?: string;
  /**
   * Ícono del diálogo, ya armado: `icon={<MonitorSmartphoneIcon aria-hidden />}`. Va como elemento y no
   * como componente porque este botón es de cliente y una página de servidor no le puede pasar funciones.
   * Por defecto: tacho si es destructivo, caja si no.
   */
  icon?: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger
        render={<Button variant={variant} aria-label={label} className={cn("h-11 w-full sm:w-auto", className)} />}
      >
        {children}
      </AlertDialogTrigger>
      <AlertDialogContent className="shadow-float data-[size=default]:max-w-[min(24rem,calc(100%-2rem))]">
        <AlertDialogHeader>
          <AlertDialogMedia className={destructive ? "bg-destructive/10 text-destructive" : "bg-primary/10 text-primary"}>
            {icon ?? (destructive ? <Trash2Icon aria-hidden /> : <ArchiveIcon aria-hidden />)}
          </AlertDialogMedia>
          <AlertDialogTitle className="text-lg">{title}</AlertDialogTitle>
          {description ? <AlertDialogDescription className="text-base">{description}</AlertDialogDescription> : null}
        </AlertDialogHeader>
        <form action={action}>
          <AlertDialogFooter>
            <AlertDialogCancel className="h-11 sm:h-10">Cancelar</AlertDialogCancel>
            <ConfirmSubmit
              destructive={destructive}
              onDone={() => {
                setOpen(false);
                notifyFlash();
              }}
            >
              {confirmLabel}
            </ConfirmSubmit>
          </AlertDialogFooter>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function ConfirmSubmit({
  children,
  destructive,
  onDone,
}: {
  children: React.ReactNode;
  destructive: boolean;
  onDone: () => void;
}) {
  const { pending } = useFormStatus();
  const wasPending = useRef(false);
  // Cuando la acción termina (pending pasa de true a false), se cierra el diálogo.
  useEffect(() => {
    if (wasPending.current && !pending) onDone();
    wasPending.current = pending;
  }, [pending, onDone]);

  return (
    <Button type="submit" disabled={pending} aria-busy={pending || undefined}
      className={cn("h-11 disabled:opacity-80 sm:h-10", destructive && "bg-destructive text-white hover:bg-destructive/90")}>
      {pending ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
      {pending ? "Procesando…" : children}
    </Button>
  );
}
