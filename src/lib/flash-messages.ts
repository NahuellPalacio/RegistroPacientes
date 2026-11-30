// Avisos breves que se muestran después de guardar ("Sesión registrada", etc.).
// La Server Action guarda el código en una cookie (ver flash.ts) y <FlashToasts>
// la lee en el navegador al llegar a la pantalla siguiente.

export const FLASH_COOKIE = "flash";

/** Evento para revisar la cookie sin cambiar de pantalla (acciones que no redirigen). */
export const FLASH_EVENT = "app:flash";

export const FLASH_MESSAGES = {
  "appointment-created": "Sesión registrada",
  "appointment-updated": "Sesión actualizada",
  "appointment-deleted": "Sesión eliminada",
  "payment-created": "Pago registrado",
  "payment-updated": "Pago actualizado",
  "payment-deleted": "Pago eliminado",
  "patient-created": "Paciente creado",
  "patient-updated": "Datos del paciente guardados",
  "patient-archived": "Paciente archivado",
  "patient-restored": "Paciente reactivado",
  "fee-added": "Nuevo valor por sesión guardado",
  "fee-deleted": "Valor borrado del historial",
} as const;

export type FlashCode = keyof typeof FLASH_MESSAGES;

export function isFlashCode(value: string): value is FlashCode {
  return Object.hasOwn(FLASH_MESSAGES, value);
}
