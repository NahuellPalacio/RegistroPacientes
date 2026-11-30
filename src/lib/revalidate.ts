import "server-only";
import { revalidatePath } from "next/cache";

/**
 * Después de cualquier alta/edición/baja, refresca todas las pantallas.
 * La app es chica y casi todo depende de los saldos, así que no vale la pena
 * invalidar ruta por ruta.
 */
export function revalidateAll() {
  revalidatePath("/", "layout");
}
