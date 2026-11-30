import { cn } from "@/lib/utils";
import { formatARS } from "@/lib/money";

/** Muestra el saldo de un paciente: debe / al día / a favor. */
export function BalanceBadge({ balance, className }: { balance: number; className?: string }) {
  const [label, tone] =
    balance > 0
      ? [`Debe ${formatARS(balance)}`, "bg-debt-soft text-debt-strong"]
      : balance < 0
        ? [`A favor ${formatARS(-balance)}`, "bg-credit-soft text-credit-strong"]
        : ["Al día", "bg-paid-soft text-paid-strong"];
  return (
    <span className={cn("inline-flex items-center rounded-full px-2.5 py-0.5 text-sm font-medium whitespace-nowrap tabular-nums", tone, className)}>
      {label}
    </span>
  );
}
