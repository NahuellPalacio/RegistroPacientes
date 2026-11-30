import "server-only";
import { db } from "@/lib/db";

export async function getAppointment(userId: string, id: string) {
  return db.appointment.findFirst({
    where: { id, userId },
    include: { patient: { select: { id: true, firstName: true, lastName: true } } },
  });
}
