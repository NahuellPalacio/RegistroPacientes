import { z } from "zod";
import { PaymentMethod } from "@/generated/prisma/enums";
import { idField, isoDateField, moneyField, optionalMonthField, optionalText } from "@/lib/form";

export const paymentSchema = z.object({
  patientId: idField,
  date: isoDateField,
  amount: moneyField(),
  method: z.enum(PaymentMethod, { error: "Elegí un medio de pago" }),
  /** Mes al que corresponde el pago. Vacío = se aplica a la deuda más vieja. */
  forMonth: optionalMonthField,
  notes: optionalText(500),
});
