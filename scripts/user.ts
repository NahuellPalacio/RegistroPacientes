// Gestión de la cuenta de acceso (no hay registro público en la app).
//
//   npm run user -- create      → crea una cuenta (pide nombre, email y contraseña)
//   npm run user -- password    → cambia la contraseña de una cuenta existente
//
// Usa la DATABASE_URL del .env: para producción, apuntarla a la base de Neon.
import "dotenv/config";
import { stdin as input, stdout as output } from "node:process";
import { createInterface } from "node:readline/promises";
import { betterAuth } from "better-auth";
import { baseAuthOptions } from "../src/lib/auth-options";
import { createPrismaClient } from "../src/lib/prisma-client";

const prisma = createPrismaClient();
const base = baseAuthOptions(prisma);
// Instancia solo para este script, con el registro habilitado.
const auth = betterAuth({ ...base, emailAndPassword: { ...base.emailAndPassword, disableSignUp: false } });

async function ask(question: string) {
  const rl = createInterface({ input, output });
  const answer = (await rl.question(question)).trim();
  rl.close();
  return answer;
}

async function askPassword() {
  const password = process.env.NEW_PASSWORD ?? (await ask("Contraseña (mínimo 10 caracteres): "));
  if (password.length < base.emailAndPassword.minPasswordLength) {
    throw new Error("La contraseña tiene que tener al menos 10 caracteres.");
  }
  return password;
}

async function create() {
  const name = process.env.NEW_NAME ?? (await ask("Nombre: "));
  const email = (process.env.NEW_EMAIL ?? (await ask("Email: "))).toLowerCase();
  const password = await askPassword();
  const result = await auth.api.signUpEmail({ body: { name, email, password } });
  console.log(`✔ Cuenta creada para ${result.user.email}`);
}

async function changePassword() {
  const email = (process.env.NEW_EMAIL ?? (await ask("Email de la cuenta: "))).toLowerCase();
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) throw new Error(`No existe una cuenta con el email ${email}.`);
  const password = await askPassword();
  const ctx = await auth.$context;
  const hash = await ctx.password.hash(password);
  await prisma.account.updateMany({ where: { userId: user.id, providerId: "credential" }, data: { password: hash } });
  // Cierra las sesiones abiertas para que haya que volver a ingresar.
  await prisma.session.deleteMany({ where: { userId: user.id } });
  console.log(`✔ Contraseña actualizada para ${email}`);
}

const command = process.argv[2];
const commands: Record<string, () => Promise<void>> = { create, password: changePassword };

if (!command || !commands[command]) {
  console.log("Uso: npm run user -- create | password");
  process.exit(1);
}

commands[command]()
  .catch((error) => {
    console.error(`✖ ${error instanceof Error ? error.message : error}`);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
