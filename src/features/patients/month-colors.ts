// Colores que se pueden elegir para cada mes en la ficha del paciente ("Mes a mes").
// Son solo para distinguir los meses: no indican estado (para eso están debt/paid/credit,
// que siempre van con texto). Las clases van escritas completas para que Tailwind las genere.

export const MONTH_COLORS = {
  rose: { label: "Rosa", swatch: "bg-rose-400", card: "bg-rose-50 border-l-rose-400" },
  orange: { label: "Naranja", swatch: "bg-orange-400", card: "bg-orange-50 border-l-orange-400" },
  yellow: { label: "Amarillo", swatch: "bg-yellow-400", card: "bg-yellow-50 border-l-yellow-400" },
  green: { label: "Verde", swatch: "bg-green-500", card: "bg-green-50 border-l-green-500" },
  sky: { label: "Celeste", swatch: "bg-sky-400", card: "bg-sky-50 border-l-sky-400" },
  violet: { label: "Lila", swatch: "bg-violet-400", card: "bg-violet-50 border-l-violet-400" },
} as const;

export type MonthColor = keyof typeof MONTH_COLORS;

export const MONTH_COLOR_KEYS = Object.keys(MONTH_COLORS) as [MonthColor, ...MonthColor[]];

export function isMonthColor(value: unknown): value is MonthColor {
  return typeof value === "string" && Object.hasOwn(MONTH_COLORS, value);
}
