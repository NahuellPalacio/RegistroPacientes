import type { AppointmentStatus } from "@/generated/prisma/enums";
import type { CoverageState } from "@/features/balances/allocate";

export const APPOINTMENT_STATUS_LABELS: Record<AppointmentStatus, string> = {
  ATTENDED: "Asistió",
  NO_SHOW_CHARGED: "Ausente sin aviso (se cobra)",
  CANCELLED: "Cancelada (no se cobra)",
};

export const APPOINTMENT_STATUS_SHORT: Record<AppointmentStatus, string> = {
  ATTENDED: "Asistió",
  NO_SHOW_CHARGED: "Ausente",
  CANCELLED: "Cancelada",
};

export const COVERAGE_LABELS: Record<CoverageState, { label: string; tone: string }> = {
  PAID: { label: "Pagada", tone: "bg-paid-soft text-paid-strong" },
  PARTIAL: { label: "Pago parcial", tone: "bg-debt-soft text-debt-strong" },
  UNPAID: { label: "Impaga", tone: "bg-debt-soft text-debt-strong" },
  NOT_CHARGED: { label: "No se cobra", tone: "bg-muted text-muted-foreground" },
};
