import { cn } from "@/lib/utils";

/** Marca de la app (el mismo "$" del ícono de la pantalla de inicio). */
export function BrandMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "inline-flex size-8 shrink-0 items-center justify-center rounded-[28%] bg-primary text-base font-bold text-primary-foreground shadow-xs",
        className,
      )}
    >
      $
    </span>
  );
}
