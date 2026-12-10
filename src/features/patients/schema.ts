import { z } from "zod";
import { moneyField, notFutureDateField, optionalText } from "@/lib/form";

/** Datos del paciente (edición). El valor por sesión se cambia aparte, con `patientFeeSchema`. */
export const patientSchema = z.object({
  firstName: z.string().trim().min(1, "Ingresá el nombre").max(80, "Máximo 80 caracteres"),
  lastName: z.string().trim().min(1, "Ingresá el apellido").max(80, "Máximo 80 caracteres"),
  phone: optionalText(40),
  email: z
    .union([z.literal(""), z.email({ error: "Email inválido" }).max(254, "Email demasiado largo")])
    .optional()
    .transform((v) => (v ? v : null)),
  notes: optionalText(1000),
});

/** Alta de paciente: además de sus datos, el valor por sesión inicial y desde cuándo rige. */
export const newPatientSchema = patientSchema.extend({
  sessionFee: moneyField(),
  feeValidFrom: notFutureDateField,
});

/** Actualización del valor por sesión. */
export const patientFeeSchema = z.object({
  fee: moneyField(),
  validFrom: notFutureDateField,
});
