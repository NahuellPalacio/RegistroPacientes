import { z } from "zod";
import { AppointmentStatus } from "@/generated/prisma/enums";
import { idField, isoDateField, moneyField, optionalText } from "@/lib/form";

export const appointmentSchema = z.object({
  patientId: idField,
  date: isoDateField,
  // Una sesión puede valer $0 (por ejemplo, una entrevista inicial sin cargo).
  fee: moneyField({ allowZero: true }),
  status: z.enum(AppointmentStatus, { error: "Elegí un estado" }),
  notes: optionalText(500),
});
