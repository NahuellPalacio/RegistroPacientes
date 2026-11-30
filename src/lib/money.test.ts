import { describe, expect, it } from "vitest";
import { centsToInput, formatARS, parseARS } from "./money";

// Intl usa un espacio no separable entre "$" y el número.
const normalize = (s: string) => s.replace(/ /g, " ");

describe("formatARS", () => {
  it("muestra montos enteros sin decimales", () => {
    expect(normalize(formatARS(3_000_000))).toBe("$ 30.000");
  });

  it("muestra los centavos cuando los hay", () => {
    expect(normalize(formatARS(4_550))).toBe("$ 45,50");
  });

  it("formatea negativos (saldo a favor)", () => {
    expect(normalize(formatARS(-1_000_000))).toBe("-$ 10.000");
  });
});

describe("parseARS", () => {
  it.each([
    ["45000", 4_500_000],
    ["45.000", 4_500_000],
    ["1.200.000", 120_000_000],
    ["45.000,50", 4_500_050],
    ["45000,5", 4_500_050],
    ["$ 45.000", 4_500_000],
    ["45.5", 4_550],
    ["  30000 ", 3_000_000],
    ["0", 0],
  ])("%s → %i centavos", (input, expected) => {
    expect(parseARS(input)).toBe(expected);
  });

  it.each(["", "abc", "45,000.50", "-100", "45.00.0", "1,2,3", "45,123"])(
    "rechaza %s",
    (input) => {
      expect(parseARS(input)).toBeNull();
    },
  );
});

describe("centsToInput", () => {
  it("devuelve un texto que parseARS vuelve a leer igual", () => {
    for (const cents of [3_000_000, 4_550, 0, 120_000_000]) {
      expect(parseARS(centsToInput(cents))).toBe(cents);
    }
  });
});
