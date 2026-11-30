import { TagIcon, TrendingDownIcon, TrendingUpIcon } from "lucide-react";
import { LinkButton } from "@/components/link-button";
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { dateToISO, formatDate, timeSince } from "@/lib/dates";
import { formatARS } from "@/lib/money";
import { NAV_FORWARD } from "@/lib/transitions";
import { feeChange, formatChange } from "../fees";

type Fee = { fee: number; validFrom: Date };

/** Apartado de la ficha: cuánto se le cobra hoy, desde cuándo y cuál era el valor anterior. */
export function FeeCard({ patientId, fees }: { patientId: string; fees: Fee[] }) {
  // `fees` viene del más nuevo al más viejo.
  const [current, previous] = fees;
  const change = current && previous ? feeChange(previous.fee, current.fee) : null;
  const TrendIcon = change !== null && change < 0 ? TrendingDownIcon : TrendingUpIcon;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Valor por sesión</CardTitle>
        <CardAction>
          <LinkButton href={`/pacientes/${patientId}/honorarios`} transitionTypes={NAV_FORWARD} variant="outline" className="h-10">
            <TagIcon aria-hidden />
            Actualizar
          </LinkButton>
        </CardAction>
      </CardHeader>
      <CardContent className="grid gap-1">
        {current ? (
          <>
            <span className="text-3xl font-semibold tracking-tight tabular-nums">{formatARS(current.fee)}</span>
            <span className="text-muted-foreground">
              {`${previous ? "Última actualización" : "Vigente desde"}: ${formatDate(current.validFrom)} (${timeSince(dateToISO(current.validFrom))})`}
            </span>
            {previous ? (
              <span className="inline-flex flex-wrap items-center gap-x-2 text-muted-foreground">
                Antes: {formatARS(previous.fee)}
                {change !== null ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-sm font-medium text-foreground tabular-nums">
                    <TrendIcon className="size-3.5" aria-hidden />
                    {formatChange(change)}
                  </span>
                ) : null}
              </span>
            ) : null}
          </>
        ) : (
          <span className="text-muted-foreground">Sin valor cargado.</span>
        )}
      </CardContent>
    </Card>
  );
}
