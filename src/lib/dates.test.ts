import { describe, expect, it } from "vitest";
import { currentMonthRange, dateToISO, formatDate, formatLongDate, formatMonth, formatMonthName, isoToDate, monthKey, monthsAround, timeSince, todayISO } from "./dates";

describe("dates", () => {
  it("formatLongDate: día de la semana, día y mes", () => {
    expect(formatLongDate("2026-11-30")).toBe("Lunes 30 de noviembre");
    expect(formatLongDate("2026-01-01")).toBe("Jueves 1 de enero");
  });

  it("todayISO usa la hora de Argentina (UTC-3)", () => {
    // 1 de diciembre 01:30 UTC = 30 de noviembre 22:30 en Buenos Aires
    expect(todayISO(new Date("2026-12-01T01:30:00Z"))).toBe("2026-11-30");
  });

  it("isoToDate y dateToISO son inversas", () => {
    expect(dateToISO(isoToDate("2026-11-27"))).toBe("2026-11-27");
  });

  it("formatDate no corre el día", () => {
    expect(formatDate(isoToDate("2026-11-01"))).toBe("01/11/2026");
  });

  it("monthKey y formatMonth", () => {
    expect(monthKey(isoToDate("2026-11-30"))).toBe("2026-11");
    expect(formatMonth("2026-11")).toBe("Noviembre 2026");
    expect(formatMonth("2027-01")).toBe("Enero 2027");
  });

  it("timeSince cuenta días y meses calendario", () => {
    expect(timeSince("2026-11-28", "2026-11-28")).toBe("hoy");
    expect(timeSince("2026-11-27", "2026-11-28")).toBe("ayer");
    expect(timeSince("2026-11-12", "2026-11-28")).toBe("hace 16 días");
    // 31/1 → 28/2 todavía no es un mes completo
    expect(timeSince("2027-01-31", "2027-02-28")).toBe("hace 28 días");
    expect(timeSince("2026-10-28", "2026-11-28")).toBe("hace 1 mes");
    expect(timeSince("2026-08-01", "2026-11-28")).toBe("hace 3 meses");
    expect(timeSince("2025-11-28", "2026-11-28")).toBe("hace 1 año");
    expect(timeSince("2024-09-01", "2026-11-28")).toBe("hace 2 años y 2 meses");
  });

  it("currentMonthRange cubre el mes argentino", () => {
    const { start, end, label } = currentMonthRange(new Date("2026-12-01T01:30:00Z"));
    expect(dateToISO(start)).toBe("2026-11-01");
    expect(dateToISO(end)).toBe("2026-12-01");
    expect(label).toBe("noviembre");
  });

  it("formatMonthName da el nombre del mes en minúscula", () => {
    expect(formatMonthName("2026-11")).toBe("noviembre");
    expect(formatMonthName("2027-01")).toBe("enero");
  });

  it("monthsAround cruza los cambios de año", () => {
    expect(monthsAround("2026-12-15", 1, 2)).toEqual(["2027-01", "2026-12", "2026-11", "2026-10"]);
    expect(monthsAround("2027-01-31", 0, 1)).toEqual(["2027-01", "2026-12"]);
  });
});
