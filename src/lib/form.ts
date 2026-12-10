// Utilidades compartidas por los formularios (Server Actions + useActionState).
import { z } from "zod";
import { todayISO } from "./dates";
import { parseARS } from "./money";

/** Estado que devuelve una Server Action a su formulario. */
export type FormState = {
  /** "success" solo lo usan las acciones que no redirigen (por ejemplo, desde un diálogo). */
  status: "idle" | "error" | "success";
  message?: string;
  fieldErrors?: Record<string, string[] | undefined>;
  /** Lo que envió el usuario, para no perderlo si hay errores. */
  values?: Record<string, string>;
};

export const initialFormState: FormState = { status: "idle" };

/** FormData → objeto plano de strings (ignora los campos internos de React). */
export function formValues(formData: FormData): Record<string, string> {
  const values: Record<string, string> = {};
  for (const [key, value] of formData.entries()) {
    if (typeof value === "string" && !key.startsWith("$ACTION")) values[key] = value;
  }
  return values;
}

export function validationError(error: z.ZodError, values: Record<string, string>): FormState {
  return {
    status: "error",
    message: "Revisá los campos marcados.",
    fieldErrors: z.flattenError(error).fieldErrors as Record<string, string[] | undefined>,
    values,
  };
}

// Tope del tipo Int de Postgres (centavos): ~21 millones de pesos por registro.
const MAX_CENTS = 2_000_000_000;

/** Monto escrito en pesos ("30.000", "45.000,50") → centavos. */
export function moneyField({ allowZero = false } = {}) {
  return z.string({ error: "Ingresá un monto" }).transform((value, ctx) => {
    const cents = parseARS(value);
    if (cents === null) {
      ctx.addIssue({ code: "custom", message: "Monto inválido. Ejemplo: 30.000" });
      return z.NEVER;
    }
    if (!allowZero && cents === 0) {
      ctx.addIssue({ code: "custom", message: "El monto tiene que ser mayor a 0" });
      return z.NEVER;
    }
    if (cents > MAX_CENTS) {
      ctx.addIssue({ code: "custom", message: "El monto es demasiado alto" });
      return z.NEVER;
    }
    return cents;
  });
}

/** Texto opcional: vacío → null. */
export function optionalText(max = 500) {
  return z
    .string()
    .trim()
    .max(max, `Máximo ${max} caracteres`)
    .optional()
    .transform((v) => (v ? v : null));
}

/** Fecha de un input type="date" ("YYYY-MM-DD"). */
export const isoDateField = z.iso.date({ error: "Fecha inválida" });

/** Fecha de hoy o anterior (hoy según Argentina). */
export const notFutureDateField = isoDateField.refine((date) => date <= todayISO(), {
  error: "No puede ser una fecha futura",
});

export const idField = z.string().min(1, "Elegí una opción");

/**
 * Id (cuid) que llega como argumento de una Server Action, por ejemplo con `.bind`.
 * Lo manda el navegador, así que puede ser cualquier cosa (hasta un objeto con operadores
 * de Prisma): antes de usarlo en un `where`, confirmar que es un id de verdad.
 */
export function isId(value: unknown): value is string {
  return z.cuid().safeParse(value).success;
}

/** Mes como "YYYY-MM". */
export const monthField = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Mes inválido");

/** Mes opcional: vacío → null. */
export const optionalMonthField = z
  .union([z.literal(""), monthField])
  .optional()
  .transform((v) => v || null);
