import "server-only";
import { cookies } from "next/headers";
import { FLASH_COOKIE, type FlashCode } from "./flash-messages";

/**
 * Deja un aviso para mostrar en la próxima pantalla. Llamarlo en la Server Action
 * antes de `redirect()`. La cookie no es httpOnly porque la lee (y borra) el navegador.
 */
export async function flash(code: FlashCode) {
  (await cookies()).set(FLASH_COOKIE, code, {
    path: "/",
    maxAge: 60,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  });
}
