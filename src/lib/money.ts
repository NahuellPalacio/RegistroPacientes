// Los montos se guardan como enteros en centavos para evitar errores de redondeo.
// La interfaz muestra y acepta pesos con formato argentino ("45.000,50").

const arsWithCents = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "ARS",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const arsWhole = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "ARS",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

/** Formatea centavos como pesos: 3000000 → "$ 30.000"; 4550 → "$ 45,50". */
export function formatARS(cents: number): string {
  const pesos = cents / 100;
  return Number.isInteger(pesos) ? arsWhole.format(pesos) : arsWithCents.format(pesos);
}

/**
 * Convierte lo que escribe el usuario a centavos. Devuelve null si no es un monto válido.
 *
 * Acepta formato argentino: "45000", "45.000", "45.000,50", "$ 45.000".
 * La coma es siempre decimal. El punto es separador de miles solo si separa
 * grupos de 3 dígitos ("45.000"); si no, se toma como decimal ("45.5" → 45,50).
 */
export function parseARS(input: string): number | null {
  const raw = input.replace(/[$\s ]/g, "");
  if (raw === "") return null;

  let normalized: string;
  if (raw.includes(",")) {
    // "45.000,50" → "45000.50"
    if (!/^\d{1,3}(\.\d{3})*,\d{1,2}$|^\d+,\d{1,2}$/.test(raw)) return null;
    normalized = raw.replace(/\./g, "").replace(",", ".");
  } else if (/^\d{1,3}(\.\d{3})+$/.test(raw)) {
    // "45.000" o "1.200.000" → separadores de miles
    normalized = raw.replace(/\./g, "");
  } else if (/^\d+(\.\d{1,2})?$/.test(raw)) {
    // "45000" o "45.5"
    normalized = raw;
  } else {
    return null;
  }

  const cents = Math.round(Number(normalized) * 100);
  return Number.isSafeInteger(cents) ? cents : null;
}

/** Centavos → texto editable para un input ("3000000" → "30.000", "4550" → "45,50"). */
export function centsToInput(cents: number): string {
  const pesos = cents / 100;
  return new Intl.NumberFormat("es-AR", {
    minimumFractionDigits: Number.isInteger(pesos) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(pesos);
}
