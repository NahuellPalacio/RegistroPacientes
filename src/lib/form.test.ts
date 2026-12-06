import { describe, expect, it } from "vitest";
import { isId } from "./form";

describe("isId", () => {
  it("acepta un cuid como los que genera Prisma", () => {
    expect(isId("cmj1abcdefghijklmnopqrstu")).toBe(true);
  });
  it("rechaza lo que no es un id: objetos con operadores de Prisma, vacío, otros formatos", () => {
    expect(isId({ not: "" })).toBe(false);
    expect(isId("")).toBe(false);
    expect(isId(null)).toBe(false);
    expect(isId(123)).toBe(false);
    expect(isId("tz4a98xxat96iws9zmbrgj3a")).toBe(false);
  });
});
