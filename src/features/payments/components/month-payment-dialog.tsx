"use client";

import { useActionState, useCallback, useEffect, useRef, useState } from "react";
import { WalletIcon } from "lucide-react";
import { ChoiceGroup } from "@/components/choice-group";
import { FormField } from "@/components/form-field";
import { FormMessage } from "@/components/form-message";
import { SubmitButton } from "@/components/submit-button";
import { notifyFlash } from "@/components/toaster";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { formatMonth, formatMonthName } from "@/lib/dates";
import { initialFormState, type FormState } from "@/lib/form";
import { centsToInput, formatARS } from "@/lib/money";
import { createMonthPayment } from "../actions";
import { METHOD_CHOICES } from "../method-choices";

type Props = {
  patientId: string;
  /** "YYYY-MM" */
  month: string;
  /** Lo que falta pagar del mes, en centavos. Si es 0, no se muestra el botón. */
  pending: number;
  /** Σ pagos del mes. Cambia con cada pago nuevo del mes: así se sabe que la ficha ya se actualizó. */
  received: number;
  /** Hoy ("YYYY-MM-DD"): fecha sugerida del pago. */
  today: string;
};

/** Si los datos nuevos tardan (algo raro), el diálogo se cierra igual pasado este tiempo. */
const MAX_WAIT_MS = 3000;

/**
 * Botón "Registrar pago de noviembre" en un mes de la ficha del paciente. Abre un diálogo
 * con el monto que falta ya cargado; el pago queda asignado a ese mes y no cambia de pantalla.
 */
export function MonthPaymentDialog({ patientId, month, pending, received, today }: Props) {
  const [open, setOpen] = useState(false);
  // Lo que faltaba al abrir: el texto no cambia mientras el diálogo se cierra con los datos nuevos.
  const [due, setDue] = useState(pending);
  const close = useCallback(() => setOpen(false), []);
  const name = formatMonthName(month);

  return (
    // El diálogo queda montado aunque el mes se termine de pagar (y el botón desaparezca),
    // para que se cierre con su animación.
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next) setDue(pending);
        setOpen(next);
      }}
    >
      {pending > 0 ? (
        <div className="px-4 pb-4">
          <DialogTrigger render={<Button variant="outline" className="h-11 w-full text-base sm:w-auto" />}>
            <WalletIcon aria-hidden />
            Registrar pago de {name}
          </DialogTrigger>
        </div>
      ) : null}
      <DialogContent showCloseButton={false}
        className="max-h-[calc(100dvh-2rem)] gap-5 overflow-y-auto text-base shadow-float sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-lg font-semibold">Pago de {formatMonth(month).toLowerCase()}</DialogTitle>
          <DialogDescription className="text-base">
            Falta pagar <strong className="font-semibold text-foreground tabular-nums">{formatARS(due)}</strong> de {name}.
            El pago cubre primero las sesiones de este mes.
          </DialogDescription>
        </DialogHeader>
        <MonthPaymentForm patientId={patientId} month={month} due={due} received={received} today={today}
          onDone={close} />
      </DialogContent>
    </Dialog>
  );
}

function MonthPaymentForm({
  patientId,
  month,
  due,
  received,
  today,
  onDone,
}: Omit<Props, "pending"> & { due: number; onDone: () => void }) {
  // `received` antes de guardar. Se lee y se escribe solo dentro de la acción y del efecto.
  const receivedBefore = useRef(received);
  const latestReceived = useRef(received);
  useEffect(() => {
    latestReceived.current = received;
  }, [received]);

  const [state, formAction] = useActionState(async (prev: FormState, formData: FormData) => {
    receivedBefore.current = latestReceived.current;
    return createMonthPayment(prev, formData);
  }, initialFormState);
  const saved = state.status === "success";

  // La acción responde un instante antes de que la ficha se vuelva a dibujar con el pago.
  // Se cierra (y se avisa "Pago registrado") recién cuando los números de atrás ya cambiaron.
  useEffect(() => {
    if (!saved) return;
    const finish = () => {
      onDone();
      notifyFlash();
    };
    if (received !== receivedBefore.current) {
      finish();
      return;
    }
    const timer = setTimeout(finish, MAX_WAIT_MS);
    return () => clearTimeout(timer);
  }, [saved, received, onDone]);

  const errors = state.fieldErrors;
  const value = (name: string, fallback: string) => state.values?.[name] ?? fallback;
  // Ids propios del diálogo: puede haber otros formularios de pago montados (ocultos) en la app.
  const id = (name: string) => `month-payment-${name}`;
  const a11y = (name: string) => ({
    "aria-invalid": errors?.[name] ? true : undefined,
    "aria-describedby": errors?.[name] ? `${id(name)}-error` : undefined,
  });

  return (
    <form action={formAction} className="grid gap-5" noValidate>
      <input type="hidden" name="patientId" value={patientId} />
      <input type="hidden" name="forMonth" value={month} />
      <FormMessage state={state} />

      <FormField label="Monto ($)" htmlFor={id("amount")} errors={errors?.amount}>
        <Input id={id("amount")} name="amount" inputMode="decimal" placeholder="30.000" required
          defaultValue={value("amount", due > 0 ? centsToInput(due) : "")} {...a11y("amount")} />
      </FormField>

      <ChoiceGroup legend="Medio de pago" name="method" choices={METHOD_CHOICES} columns={2}
        defaultValue={value("method", "TRANSFER")} errors={errors?.method} />

      <FormField label="Fecha del pago" htmlFor={id("date")} errors={errors?.date} hint="El día en que te pagaron.">
        <Input id={id("date")} name="date" type="date" required defaultValue={value("date", today)} {...a11y("date")} />
      </FormField>

      <DialogFooter className="bg-transparent">
        <DialogClose render={<Button type="button" variant="outline" className="h-12 w-full text-base sm:h-11 sm:w-auto" />}>
          Cancelar
        </DialogClose>
        {/* Ya guardado, sigue en "Guardando…" hasta que la ficha muestre el pago. */}
        <SubmitButton busy={saved}>Registrar pago</SubmitButton>
      </DialogFooter>
    </form>
  );
}
