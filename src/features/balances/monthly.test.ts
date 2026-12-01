import { describe, expect, it } from "vitest";
import type { AppointmentStatus } from "@/generated/prisma/enums";
import { allocatePayments } from "./allocate";
import { summarizeByMonth } from "./monthly";

const FEE = 3_000_000; // $30.000

const day = (iso: string) => new Date(`${iso}T00:00:00Z`);
const appt = (id: string, date: string, status: AppointmentStatus = "ATTENDED", fee = FEE) => ({
  id,
  date: day(date),
  fee,
  status,
});
const pay = (date: string, amount: number) => ({ date: day(date), amount });

describe("summarizeByMonth", () => {
  it("separa cada mes con su total, lo pagado y lo que falta", () => {
    const appointments = [
      appt("o1", "2026-10-07"),
      appt("o2", "2026-10-21"),
      appt("n1", "2026-11-04"),
      appt("n2", "2026-11-11", "CANCELLED"),
      appt("n3", "2026-11-18"),
    ];
    // Un solo pago en noviembre: cubre octubre completo y una sesión de noviembre.
    const payments = [pay("2026-11-05", 3 * FEE)];
    const { items } = allocatePayments(appointments, payments);

    const [nov, oct] = summarizeByMonth(items, payments);

    expect(nov).toMatchObject({
      month: "2026-11",
      chargedSessions: 2,
      cancelledSessions: 1,
      charged: 2 * FEE,
      covered: FEE,
      pending: FEE,
      received: 3 * FEE,
    });
    expect(oct).toMatchObject({
      month: "2026-10",
      chargedSessions: 2,
      cancelledSessions: 0,
      charged: 2 * FEE,
      covered: 2 * FEE,
      pending: 0,
      received: 0,
    });
    expect(nov.appointments.map((a) => a.id)).toEqual(["n1", "n2", "n3"]);
    expect(nov.payments).toHaveLength(1);
  });

  it("ordena del mes más nuevo al más viejo, también entre años", () => {
    const { items } = allocatePayments([appt("a", "2026-12-15"), appt("b", "2027-01-05")], []);
    expect(summarizeByMonth(items, []).map((m) => m.month)).toEqual(["2027-01", "2026-12"]);
  });

  it("un mes con solo pagos (pago adelantado) aparece sin sesiones", () => {
    const [month] = summarizeByMonth([], [pay("2026-12-01", FEE)]);
    expect(month).toMatchObject({ month: "2026-12", chargedSessions: 0, charged: 0, received: FEE });
  });

  it("un pago asignado a un mes se muestra y se aplica en ese mes, aunque llegue después", () => {
    const appointments = [appt("o1", "2026-10-07"), appt("n1", "2026-11-04")];
    // Pagó en diciembre la sesión de noviembre; octubre sigue debiendo.
    const payments = [{ ...pay("2026-12-02", FEE), forMonth: "2026-11" }];
    const { items } = allocatePayments(appointments, payments);

    const [nov, oct] = summarizeByMonth(items, payments);
    expect(nov).toMatchObject({ month: "2026-11", covered: FEE, pending: 0, received: FEE });
    expect(nov.payments).toHaveLength(1);
    expect(oct).toMatchObject({ month: "2026-10", covered: 0, pending: FEE, received: 0 });
  });

  it("sin movimientos no hay meses", () => {
    expect(summarizeByMonth([], [])).toEqual([]);
  });
});
