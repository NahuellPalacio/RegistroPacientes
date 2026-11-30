// Lógica pura del historial de valores por sesión (sin base de datos).
// Se usa también en Client Components: no importar nada de servidor acá.

export type FeeEntry = {
  /** Día desde el que rige el valor, "YYYY-MM-DD". */
  validFrom: string;
  /** Valor por sesión en centavos. */
  fee: number;
};

/**
 * Valor que regía un día dado ("YYYY-MM-DD"): el último con `validFrom` ≤ ese día.
 * Si el día es anterior a todo el historial, devuelve el primer valor conocido.
 */
export function feeOn(entries: FeeEntry[], date: string): number | undefined {
  const byOldest = [...entries].sort((a, b) => a.validFrom.localeCompare(b.validFrom));
  let fee = byOldest[0]?.fee;
  for (const entry of byOldest) {
    if (entry.validFrom > date) break;
    fee = entry.fee;
  }
  return fee;
}

/** Variación entre dos valores como proporción (0.094 = +9,4 %). `null` si el anterior es 0. */
export function feeChange(previous: number, current: number): number | null {
  return previous === 0 ? null : (current - previous) / previous;
}

const percent = new Intl.NumberFormat("es-AR", {
  style: "percent",
  maximumFractionDigits: 1,
  signDisplay: "exceptZero",
});

/** 0.09375 → "+9,4 %". */
export function formatChange(ratio: number): string {
  return percent.format(ratio).replace(/\s?%$/, " %");
}
