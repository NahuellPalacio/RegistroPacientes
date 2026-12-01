import { describe, expect, it } from "vitest";
import type { AppointmentStatus } from "@/generated/prisma/enums";
import { allocatePayments, computeBalance } from "./allocate";

const FEE = 3_000_000; // $30.000

function appt(id: string, date: string, status: AppointmentStatus = "ATTENDED", fee = FEE) {
  return { id, date: new Date(`${date}T00:00:00Z`), fee, status };
}

/** Un pago sin mes asignado (va a la deuda más vieja). */
const paid = (amount: number) => [{ amount }];

describe("computeBalance", () => {
  it("no cobra las sesiones canceladas", () => {
    const result = computeBalance(
      [appt("a", "2026-11-03"), appt("b", "2026-11-10", "CANCELLED"), appt("c", "2026-11-17")],
      [{ amount: 5_000_000 }],
    );
    expect(result).toEqual({ charged: 6_000_000, paid: 5_000_000, balance: 1_000_000 });
  });

  it("cobra las ausencias sin aviso", () => {
    const result = computeBalance([appt("a", "2026-11-03", "NO_SHOW_CHARGED")], []);
    expect(result.balance).toBe(FEE);
  });

  it("un pago de más deja saldo a favor (negativo)", () => {
    const result = computeBalance([appt("a", "2026-11-03")], [{ amount: 4_000_000 }]);
    expect(result.balance).toBe(-1_000_000);
  });
});

describe("allocatePayments", () => {
  it("aplica los pagos a la sesión más vieja primero", () => {
    // Llegan desordenadas a propósito
    const { items, credit } = allocatePayments(
      [appt("nueva", "2026-11-17"), appt("vieja", "2026-11-03"), appt("media", "2026-11-10")], paid(4_500_000));
    const byId = Object.fromEntries(items.map((i) => [i.id, i]));
    expect(byId.vieja).toMatchObject({ covered: FEE, pending: 0, coverage: "PAID" });
    expect(byId.media).toMatchObject({ covered: 1_500_000, pending: 1_500_000, coverage: "PARTIAL" });
    expect(byId.nueva).toMatchObject({ covered: 0, pending: FEE, coverage: "UNPAID" });
    expect(credit).toBe(0);
  });

  it("conserva el orden de entrada", () => {
    const { items } = allocatePayments([appt("b", "2026-11-10"), appt("a", "2026-11-03")], paid(0));
    expect(items.map((i) => i.id)).toEqual(["b", "a"]);
  });

  it("un pago que cubre varias sesiones las marca todas como pagas", () => {
    const { items, credit } = allocatePayments(
      [appt("a", "2026-11-03"), appt("b", "2026-11-10"), appt("c", "2026-11-17")], paid(3 * FEE));
    expect(items.every((i) => i.coverage === "PAID")).toBe(true);
    expect(credit).toBe(0);
  });

  it("las canceladas no consumen pagos", () => {
    const { items } = allocatePayments(
      [appt("a", "2026-11-03", "CANCELLED"), appt("b", "2026-11-10")], paid(FEE));
    expect(items[0]).toMatchObject({ coverage: "NOT_CHARGED", covered: 0, pending: 0 });
    expect(items[1]).toMatchObject({ coverage: "PAID" });
  });

  it("un pago adelantado queda como crédito", () => {
    const { items, credit } = allocatePayments([appt("a", "2026-11-03")], paid(5_000_000));
    expect(items[0].coverage).toBe("PAID");
    expect(credit).toBe(2_000_000);
  });

  it("caso de la verificación: 3 sesiones (1 cancelada) y un pago de $50.000", () => {
    const appointments = [
      appt("a", "2026-11-03"),
      appt("b", "2026-11-10", "CANCELLED"),
      appt("c", "2026-11-17"),
    ];
    const { balance } = computeBalance(appointments, [{ amount: 5_000_000 }]);
    const { items } = allocatePayments(appointments, paid(5_000_000));
    expect(balance).toBe(1_000_000); // $10.000
    expect(items[2]).toMatchObject({ coverage: "PARTIAL", pending: 1_000_000 });
  });
});

describe("allocatePayments con pagos asignados a un mes", () => {
  const octNov = () => [appt("oct", "2026-10-14"), appt("nov", "2026-11-11")];

  it("un pago de noviembre cubre noviembre aunque octubre siga impago", () => {
    const { items, credit } = allocatePayments(octNov(), [{ amount: FEE, forMonth: "2026-11" }]);
    expect(items[0]).toMatchObject({ id: "oct", coverage: "UNPAID", pending: FEE });
    expect(items[1]).toMatchObject({ id: "nov", coverage: "PAID", pending: 0 });
    expect(credit).toBe(0);
  });

  it("lo que sobra del mes pasa a la deuda más vieja", () => {
    const { items } = allocatePayments(octNov(), [{ amount: FEE + 1_000_000, forMonth: "2026-11" }]);
    expect(items[1]).toMatchObject({ id: "nov", coverage: "PAID" });
    expect(items[0]).toMatchObject({ id: "oct", coverage: "PARTIAL", covered: 1_000_000 });
  });

  it("un mes sin sesiones manda todo el pago a la deuda más vieja", () => {
    const { items } = allocatePayments(octNov(), [{ amount: FEE, forMonth: "2026-12" }]);
    expect(items[0]).toMatchObject({ id: "oct", coverage: "PAID" });
    expect(items[1]).toMatchObject({ id: "nov", coverage: "UNPAID" });
  });

  it("los pagos sin mes se aplican después, a lo que quedó pendiente", () => {
    const { items, credit } = allocatePayments(
      [...octNov(), appt("dic", "2026-12-02")],
      [{ amount: FEE }, { amount: FEE, forMonth: "2026-11" }],
    );
    // El pago sin mes no se gasta en noviembre (ya cubierto): va a octubre.
    expect(items.map((i) => i.coverage)).toEqual(["PAID", "PAID", "UNPAID"]);
    expect(credit).toBe(0);
  });

  it("dentro del mes, cubre primero la sesión más vieja y no toca las canceladas", () => {
    const { items } = allocatePayments(
      [appt("n2", "2026-11-18"), appt("n0", "2026-11-04", "CANCELLED"), appt("n1", "2026-11-11")],
      [{ amount: 1_000_000, forMonth: "2026-11" }],
    );
    const byId = Object.fromEntries(items.map((i) => [i.id, i]));
    expect(byId.n1).toMatchObject({ coverage: "PARTIAL", covered: 1_000_000 });
    expect(byId.n2).toMatchObject({ coverage: "UNPAID" });
    expect(byId.n0).toMatchObject({ coverage: "NOT_CHARGED" });
  });

  it("si se pagó de más, el sobrante queda como crédito igual que antes", () => {
    const { items, credit } = allocatePayments(octNov(), [{ amount: 3 * FEE, forMonth: "2026-10" }]);
    expect(items.every((i) => i.coverage === "PAID")).toBe(true);
    expect(credit).toBe(FEE);
  });
});
