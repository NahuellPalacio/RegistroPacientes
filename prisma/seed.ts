// Datos de ejemplo para desarrollo local. NO correr contra la base de producción.
//   npx prisma db seed
//
// Crea la cuenta demo@sistemaile.local / demo-demo-123 con algunos pacientes,
// sesiones y pagos. Si la cuenta ya existe, borra sus datos y los vuelve a crear.
import "dotenv/config";
import { betterAuth } from "better-auth";
import { baseAuthOptions } from "../src/lib/auth-options";
import { createPrismaClient } from "../src/lib/prisma-client";

const DEMO_EMAIL = "demo@sistemaile.local";
const DEMO_PASSWORD = "demo-demo-123";

// Solo contra una base local: se mira el host de la URL, no el texto entero (que podría tener
// "localhost" en la contraseña o en el nombre de la base).
let host = "";
try {
  host = new URL(process.env.DATABASE_URL ?? "").hostname;
} catch {
  host = "";
}
if (!["localhost", "127.0.0.1", "[::1]"].includes(host)) {
  console.error("✖ El seed solo se corre contra una base local (DATABASE_URL con host localhost).");
  process.exit(1);
}

const prisma = createPrismaClient();
const base = baseAuthOptions(prisma);
const auth = betterAuth({ ...base, emailAndPassword: { ...base.emailAndPassword, disableSignUp: false } });

const day = (iso: string) => new Date(`${iso}T00:00:00.000Z`);
const pesos = (n: number) => n * 100;

async function main() {
  let user = await prisma.user.findUnique({ where: { email: DEMO_EMAIL } });
  if (!user) {
    await auth.api.signUpEmail({ body: { name: "Ile Demo", email: DEMO_EMAIL, password: DEMO_PASSWORD } });
    user = await prisma.user.findUniqueOrThrow({ where: { email: DEMO_EMAIL } });
  }
  await prisma.patient.deleteMany({ where: { userId: user.id } }); // borra en cascada valores, sesiones y pagos
  const userId = user.id;

  // Crea un paciente con su historial de valores por sesión (el último es el vigente).
  const createPatient = (
    data: { firstName: string; lastName: string; phone?: string; email?: string },
    fees: [validFrom: string, pesos: number][],
  ) =>
    prisma.patient.create({
      data: {
        ...data,
        userId,
        sessionFee: pesos(fees.at(-1)![1]),
        fees: { create: fees.map(([validFrom, fee]) => ({ userId, validFrom: day(validFrom), fee: pesos(fee) })) },
      },
    });

  // Octubre pagado completo; en noviembre debe 2 sesiones
  const ana = await createPatient({ firstName: "Ana", lastName: "García", phone: "11 5555-0001" }, [
    ["2026-08-01", 30000],
  ]);
  await prisma.appointment.createMany({
    data: [
      { userId, patientId: ana.id, date: day("2026-10-07"), fee: pesos(30000) },
      { userId, patientId: ana.id, date: day("2026-10-14"), fee: pesos(30000) },
      { userId, patientId: ana.id, date: day("2026-10-21"), fee: pesos(30000) },
      { userId, patientId: ana.id, date: day("2026-10-28"), fee: pesos(30000) },
      { userId, patientId: ana.id, date: day("2026-11-04"), fee: pesos(30000) },
      { userId, patientId: ana.id, date: day("2026-11-11"), fee: pesos(30000) },
      { userId, patientId: ana.id, date: day("2026-11-18"), fee: pesos(30000), status: "CANCELLED" },
      { userId, patientId: ana.id, date: day("2026-11-25"), fee: pesos(30000) },
    ],
  });
  await prisma.payment.createMany({
    data: [
      { userId, patientId: ana.id, date: day("2026-10-31"), amount: pesos(120000), method: "TRANSFER" },
      { userId, patientId: ana.id, date: day("2026-11-04"), amount: pesos(30000), method: "TRANSFER" },
    ],
  });

  // Al día, con dos aumentos de honorarios
  const bruno = await createPatient({ firstName: "Bruno", lastName: "Fernández" }, [
    ["2026-06-01", 28000],
    ["2026-09-01", 32000],
    ["2026-11-01", 35000],
  ]);
  await prisma.appointment.createMany({
    data: [
      { userId, patientId: bruno.id, date: day("2026-10-28"), fee: pesos(32000) },
      { userId, patientId: bruno.id, date: day("2026-11-12"), fee: pesos(35000) },
    ],
  });
  await prisma.payment.create({
    data: { userId, patientId: bruno.id, date: day("2026-11-12"), amount: pesos(67000), method: "MERCADO_PAGO" },
  });

  // Pago parcial y ausencia que se cobra
  const carla = await createPatient({ firstName: "Carla", lastName: "López", email: "carla@example.com" }, [
    ["2026-09-15", 28000],
  ]);
  await prisma.appointment.createMany({
    data: [
      { userId, patientId: carla.id, date: day("2026-11-06"), fee: pesos(28000) },
      { userId, patientId: carla.id, date: day("2026-11-13"), fee: pesos(28000), status: "NO_SHOW_CHARGED" },
    ],
  });
  await prisma.payment.create({
    data: { userId, patientId: carla.id, date: day("2026-11-20"), amount: pesos(40000), method: "CASH" },
  });

  console.log(`✔ Datos de ejemplo cargados. Ingresar con ${DEMO_EMAIL} / ${DEMO_PASSWORD}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
