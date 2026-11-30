import "server-only";
import { db } from "@/lib/db";

export async function getPayment(userId: string, id: string) {
  return db.payment.findFirst({
    where: { id, userId },
    include: { patient: { select: { id: true, firstName: true, lastName: true } } },
  });
}
