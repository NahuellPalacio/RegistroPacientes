import { CheckIcon, type LucideIcon } from "lucide-react";
import { FieldError } from "@/components/form-field";
import { cn } from "@/lib/utils";

export type Choice = {
  value: string;
  label: string;
  description?: string;
  icon?: LucideIcon;
};

/**
 * Opciones a la vista (radio buttons con forma de tarjeta) en lugar de un desplegable:
 * con pocas opciones se ve todo de un vistazo y se elige con un solo toque.
 * Funciona sin JavaScript (el estilo de la elegida sale de :checked).
 */
export function ChoiceGroup({
  legend,
  name,
  choices,
  defaultValue,
  errors,
  columns = 1,
}: {
  legend: string;
  name: string;
  choices: Choice[];
  defaultValue?: string;
  errors?: string[];
  /** Columnas en el celular (en pantallas grandes se usan todas las que entren). */
  columns?: 1 | 2;
}) {
  const error = errors?.[0];
  const errorId = `${name}-error`;
  return (
    <fieldset className="grid gap-1.5" aria-describedby={error ? errorId : undefined}>
      <legend className="mb-1.5 text-[15px] leading-none font-medium">{legend}</legend>
      <div className={cn("grid gap-2.5", columns === 2 ? "grid-cols-2" : "grid-cols-1", choices.length >= 3 && "sm:grid-cols-3", choices.length >= 4 && "sm:grid-cols-4")}>
        {choices.map(({ value, label, description, icon: Icon }) => (
          <label
            key={value}
            className={cn(
              "relative flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border bg-card px-3 py-2.5 shadow-xs select-none",
              "transition-[background-color,border-color,box-shadow,scale] duration-150 ease-out active:scale-[0.98]",
              "hover:border-primary/40 has-checked:border-primary has-checked:bg-primary/[0.06] has-checked:ring-1 has-checked:ring-primary",
              "has-focus-visible:ring-3 has-focus-visible:ring-ring/50",
            )}
          >
            <input type="radio" name={name} value={value} defaultChecked={value === defaultValue} className="peer sr-only" />
            {Icon ? (
              <Icon className="size-5 shrink-0 text-muted-foreground transition-colors peer-checked:text-primary" aria-hidden />
            ) : null}
            <span className="grid min-w-0 gap-0.5">
              <span className="leading-tight font-medium">{label}</span>
              {description ? <span className="text-sm leading-tight text-muted-foreground">{description}</span> : null}
            </span>
            {/* Insignia de "elegida" en la esquina: no le quita lugar al texto. */}
            <span aria-hidden
              className="absolute -top-2 -right-2 flex size-5 scale-50 items-center justify-center rounded-full bg-primary text-primary-foreground opacity-0 shadow-xs transition-[opacity,scale] duration-200 ease-out peer-checked:scale-100 peer-checked:opacity-100">
              <CheckIcon className="size-3.5" strokeWidth={3} />
            </span>
          </label>
        ))}
      </div>
      {error ? <FieldError id={errorId}>{error}</FieldError> : null}
    </fieldset>
  );
}
