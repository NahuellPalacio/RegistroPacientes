"use client";

import { createContext, use, useOptimistic, useTransition } from "react";
import { CheckIcon } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { setMonthColor } from "../actions";
import { MONTH_COLOR_KEYS, MONTH_COLORS, type MonthColor } from "../month-colors";

type MonthColorState = { color: MonthColor | null; choose: (color: MonthColor | null) => void };

const MonthColorContext = createContext<MonthColorState | null>(null);

/**
 * La tarjeta (<details>) de un mes en "Mes a mes", pintada con el color elegido.
 * El color cambia al instante (optimista) y se guarda en el servidor.
 */
export function MonthColorFrame({
  patientId,
  month,
  color,
  defaultOpen,
  className,
  children,
}: {
  patientId: string;
  /** "YYYY-MM" */
  month: string;
  color: MonthColor | null;
  defaultOpen: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  const [shown, setShown] = useOptimistic(color);
  const [, startTransition] = useTransition();

  const choose = (next: MonthColor | null) => {
    if (next === shown) return;
    startTransition(async () => {
      setShown(next);
      try {
        await setMonthColor(patientId, month, next);
      } catch {
        toast.error("No se pudo guardar el color. Probá de nuevo.");
      }
    });
  };

  return (
    <MonthColorContext value={{ color: shown, choose }}>
      <details open={defaultOpen} data-month-color={shown ?? undefined}
        className={cn(className, shown && `border-l-[6px] ${MONTH_COLORS[shown].card}`)}>
        {children}
      </details>
    </MonthColorContext>
  );
}

/** Paleta para elegir el color del mes (va dentro de <MonthColorFrame>). */
export function MonthColorPicker({ monthLabel }: { monthLabel: string }) {
  const state = use(MonthColorContext);
  if (!state) throw new Error("MonthColorPicker va dentro de MonthColorFrame");
  const { color, choose } = state;

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2">
      <span aria-hidden className="text-muted-foreground">Color del mes</span>
      <div role="group" aria-label={`Color de ${monthLabel}`} className="-mx-1 flex flex-wrap">
        <Swatch label="Sin color" selected={color === null} onClick={() => choose(null)}>
          {/* Sin color: círculo vacío con una raya. */}
          <span aria-hidden className="h-0.5 w-5 rotate-45 rounded-full bg-muted-foreground/50" />
        </Swatch>
        {MONTH_COLOR_KEYS.map((key) => (
          <Swatch key={key} label={MONTH_COLORS[key].label} selected={color === key}
            className={MONTH_COLORS[key].swatch} onClick={() => choose(key)} />
        ))}
      </div>
    </div>
  );
}

function Swatch({
  label,
  selected,
  onClick,
  className,
  children,
}: {
  label: string;
  selected: boolean;
  onClick: () => void;
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    // 44 px de área táctil; el círculo visible es más chico.
    <button type="button" onClick={onClick} aria-pressed={selected} aria-label={label} title={label}
      className="group/swatch flex size-11 cursor-pointer items-center justify-center rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
      <span
        className={cn(
          "relative flex size-7 items-center justify-center rounded-full bg-card ring-1 ring-foreground/15",
          "transition-[scale,box-shadow] duration-150 ease-out group-active/swatch:scale-90",
          className,
          selected && "ring-2 ring-foreground ring-offset-2 ring-offset-card",
        )}
      >
        {selected ? <CheckIcon className="size-4 text-foreground" strokeWidth={3} aria-hidden /> : children}
      </span>
    </button>
  );
}
