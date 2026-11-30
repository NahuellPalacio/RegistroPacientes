import { z } from "zod";
import { PaymentMethod } from "@/generated/prisma/enums";
import { idField, isoDateField, moneyField, optionalText } from "@/lib/form";

export const paymentSchema = z.object({
  patientId: idField,
  date: isoDateField,
  amount: moneyField(),
  method: z.enum(PaymentMethod, { error: "Elegí un medio de pago" }),
  notes: optionalText(500),
});
