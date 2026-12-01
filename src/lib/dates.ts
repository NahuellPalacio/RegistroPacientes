// Las fechas de sesiones y pagos son "días" sin hora (columna DATE en Postgres).
// Se representan como Date a medianoche UTC y se muestran siempre en UTC para que
// no se corran un día por la zona horaria.

export const TIME_ZONE = "America/Argentina/Buenos_Aires";

const isoInTz = new Intl.DateTimeFormat("en-CA", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const display = new Intl.DateTimeFormat("es-AR", {
  timeZone: "UTC",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

const monthName = new Intl.DateTimeFormat("es-AR", { timeZone: "UTC", month: "long" });

const longDate = new Intl.DateTimeFormat("es-AR", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long" });

/** Fecha de hoy en Argentina como "YYYY-MM-DD". */
export function todayISO(now: Date = new Date()): string {
  return isoInTz.format(now);
}

/** "YYYY-MM-DD" → Date a medianoche UTC (para guardar en una columna DATE). */
export function isoToDate(iso: string): Date {
  return new Date(`${iso}T00:00:00.000Z`);
}

/** Date (DATE de Postgres) → "YYYY-MM-DD", para inputs type="date". */
export function dateToISO(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** Date (DATE de Postgres) → "27/11/2026". */
export function formatDate(date: Date): string {
  return display.format(date);
}

/** "2026-11-30" → "Lunes 30 de noviembre". */
export function formatLongDate(iso: string): string {
  const text = longDate.format(isoToDate(iso)).replace(",", "");
  return `${text.charAt(0).toUpperCase()}${text.slice(1)}`;
}

/** Date (DATE de Postgres) → "YYYY-MM", para agrupar por mes. */
export function monthKey(date: Date): string {
  return dateToISO(date).slice(0, 7);
}

/** "2026-11" → "Noviembre 2026". */
export function formatMonth(key: string): string {
  const name = monthName.format(isoToDate(`${key}-01`));
  return `${name.charAt(0).toUpperCase()}${name.slice(1)} ${key.slice(0, 4)}`;
}

/** "2026-11" → "noviembre" (para frases como "Pago de noviembre"). */
export function formatMonthName(key: string): string {
  return monthName.format(isoToDate(`${key}-01`));
}

/**
 * Meses alrededor de una fecha, del más nuevo al más viejo: `ahead` meses después,
 * el mes de la fecha y `back` meses antes. "2026-11-30", 1, 2 → ["2026-12", "2026-11", "2026-10", "2026-09"].
 */
export function monthsAround(iso: string, ahead: number, back: number): string[] {
  const [year, month] = iso.split("-").map(Number);
  const keys: string[] = [];
  for (let offset = ahead; offset >= -back; offset--) {
    keys.push(monthKey(new Date(Date.UTC(year, month - 1 + offset, 1))));
  }
  return keys;
}

/**
 * Tiempo transcurrido entre dos días ("YYYY-MM-DD"), en meses calendario:
 * "hoy", "ayer", "hace 12 días", "hace 3 meses", "hace 1 año y 2 meses".
 */
export function timeSince(fromISO: string, toISO: string = todayISO()): string {
  const [fy, fm, fd] = fromISO.split("-").map(Number);
  const [ty, tm, td] = toISO.split("-").map(Number);
  let months = (ty - fy) * 12 + (tm - fm) - (td < fd ? 1 : 0);

  if (months <= 0) {
    const days = Math.round((Date.UTC(ty, tm - 1, td) - Date.UTC(fy, fm - 1, fd)) / 86_400_000);
    if (days <= 0) return "hoy";
    if (days === 1) return "ayer";
    return `hace ${days} días`;
  }

  const years = Math.floor(months / 12);
  months %= 12;
  const parts: string[] = [];
  if (years > 0) parts.push(years === 1 ? "1 año" : `${years} años`);
  if (months > 0) parts.push(months === 1 ? "1 mes" : `${months} meses`);
  return `hace ${parts.join(" y ")}`;
}

/** Primer día del mes actual y del siguiente (en Argentina), para filtrar "este mes". */
export function currentMonthRange(now: Date = new Date()): { start: Date; end: Date; label: string } {
  const [year, month] = todayISO(now).split("-").map(Number);
  const start = new Date(Date.UTC(year, month - 1, 1));
  const end = new Date(Date.UTC(year, month, 1));
  return { start, end, label: monthName.format(start) };
}
