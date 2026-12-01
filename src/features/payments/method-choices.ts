import { BanknoteIcon, CircleEllipsisIcon, LandmarkIcon, SmartphoneIcon } from "lucide-react";
import type { Choice } from "@/components/choice-group";
import type { PaymentMethod } from "@/generated/prisma/enums";
import { PAYMENT_METHOD_LABELS } from "./labels";

const METHOD_ICONS: Record<PaymentMethod, Choice["icon"]> = {
  TRANSFER: LandmarkIcon,
  CASH: BanknoteIcon,
  MERCADO_PAGO: SmartphoneIcon,
  OTHER: CircleEllipsisIcon,
};

/** Medios de pago para <ChoiceGroup>, con su ícono. */
export const METHOD_CHOICES: Choice[] = (Object.keys(PAYMENT_METHOD_LABELS) as PaymentMethod[]).map((method) => ({
  value: method,
  label: PAYMENT_METHOD_LABELS[method],
  icon: METHOD_ICONS[method],
}));
