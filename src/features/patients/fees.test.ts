import { describe, expect, it } from "vitest";
import { feeChange, feeOn, formatChange, type FeeEntry } from "./fees";

// Llegan desordenadas a propósito
const history: FeeEntry[] = [
  { validFrom: "2026-11-01", fee: 3_500_000 },
  { validFrom: "2026-07-01", fee: 3_000_000 },
  { validFrom: "2026-09-15", fee: 3_200_000 },
];

describe("feeOn", () => {
  it("devuelve el valor vigente en cada fecha", () => {
    expect(feeOn(history, "2026-08-20")).toBe(3_000_000);
    expect(feeOn(history, "2026-09-15")).toBe(3_200_000); // rige desde ese mismo día
    expect(feeOn(history, "2026-10-31")).toBe(3_200_000);
    expect(feeOn(history, "2026-11-28")).toBe(3_500_000);
  });

  it("antes del historial usa el primer valor conocido", () => {
    expect(feeOn(history, "2026-01-10")).toBe(3_000_000);
  });

  it("sin historial no sugiere nada", () => {
    expect(feeOn([], "2026-11-28")).toBeUndefined();
  });
});

describe("feeChange / formatChange", () => {
  it("calcula y formatea el aumento", () => {
    const change = feeChange(3_200_000, 3_500_000)!;
    expect(formatChange(change)).toBe("+9,4 %");
  });

  it("formatea bajas", () => {
    expect(formatChange(feeChange(4_000_000, 3_600_000)!)).toBe("-10 %");
  });

  it("no divide por cero", () => {
    expect(feeChange(0, 3_000_000)).toBeNull();
  });
});
