// Gestión de las cuentas de acceso (no hay registro público en la app).
//
//   Base LOCAL (la DATABASE_URL del .env):
//     npm run user -- create        crea una cuenta
//     npm run user -- password      cambia la contraseña de una cuenta
//     npm run user -- list          lista las cuentas
//
//   Base de PRODUCCIÓN (Neon, la que usa la app publicada en Vercel):
//     npm run user:prod -- create
//     npm run user:prod -- password
//     npm run user:prod -- list
//   Pide que pegues la DATABASE_URL de Neon (no la guarda en ningún lado).
//
// Antes de escribir, siempre muestra en qué base va a trabajar y pide confirmación.
// Después de crear o cambiar algo, lo vuelve a leer de la base para confirmar que quedó.
import "dotenv/config";
import { stdin as input, stdout as output } from "node:process";
import { createInterface } from "node:readline/promises";
import { betterAuth } from "better-auth";
import type { PrismaClient } from "../src/generated/prisma/client";
import { baseAuthOptions } from "../src/lib/auth-options";
import { createPrismaClient } from "../src/lib/prisma-client";

const args = process.argv.slice(2);
const production = args.includes("--prod");
const skipConfirm = args.includes("--yes");
const command = args.find((arg) => !arg.startsWith("--"));
const npmCommand = production ? "npm run user:prod" : "npm run user";

type Target = { label: string; host: string; database: string };

async function ask(question: string) {
  const rl = createInterface({ input, output });
  const answer = (await rl.question(question)).trim();
  rl.close();
  return answer;
}

/** Pregunta sin mostrar lo que se escribe (contraseñas). Sin terminal interactiva, pregunta normal. */
async function askHidden(question: string) {
  if (!input.isTTY) return ask(question);
  output.write(question);
  return new Promise<string>((resolve, reject) => {
    const wasRaw = input.isRaw;
    input.setRawMode(true);
    input.resume();
    input.setEncoding("utf8");
    let value = "";
    const done = () => {
      input.off("data", onData);
      input.setRawMode(wasRaw);
      input.pause();
      output.write("\n");
    };
    const onData = (chunk: string) => {
      for (const ch of chunk) {
        if (ch === "\r" || ch === "\n") {
          done();
          resolve(value.trim());
          return;
        }
        if (ch === "\u0003") {
          done();
          reject(new Error("Cancelado. No se modificó nada."));
          return;
        }
        if (ch === "\u007f" || ch === "\b") value = value.slice(0, -1);
        else value += ch;
      }
    };
    input.on("data", onData);
  });
}

async function confirm(question: string) {
  if (skipConfirm) return;
  const answer = (await ask(`${question} (s/n): `)).toLowerCase();
  if (!["s", "si", "sí"].includes(answer)) throw new Error("Cancelado. No se modificó nada.");
}

/** Acepta lo que se copie de Vercel: con o sin "DATABASE_URL=", con o sin comillas. */
function cleanUrl(raw: string) {
  return raw.trim().replace(/^DATABASE_URL\s*=\s*/, "").replace(/^["']|["']$/g, "").trim();
}

function parseUrl(url: string) {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "postgres:" && parsed.protocol !== "postgresql:") return null;
    return {
      host: parsed.port ? `${parsed.hostname}:${parsed.port}` : parsed.hostname,
      database: decodeURIComponent(parsed.pathname.slice(1)) || "(sin nombre)",
      local: ["localhost", "127.0.0.1", "[::1]"].includes(parsed.hostname),
    };
  } catch {
    return null;
  }
}

/** Decide en qué base se trabaja y deja esa URL en DATABASE_URL (la lee createPrismaClient). */
async function resolveTarget(): Promise<Target> {
  if (production) {
    console.log("Base de PRODUCCIÓN (Neon).");
    console.log("Copiá la DATABASE_URL en Vercel → tu proyecto → Storage → la base de Neon → pestaña .env.local → Show secret.\n");
    const url = cleanUrl(process.env.PROD_DATABASE_URL ?? (await ask("Pegá la DATABASE_URL de Neon y apretá Enter: ")));
    const info = parseUrl(url);
    if (!info) throw new Error("Eso no es una connection string de Postgres. Tiene que empezar con postgresql://");
    if (info.local) throw new Error("Esa es la base local de tu compu, no la de producción. Copiá la de Neon desde Vercel.");
    process.env.DATABASE_URL = url;
    delete process.env.DATABASE_POOL_MAX; // es solo para la base local
    return { label: "PRODUCCIÓN (Neon)", ...info };
  }

  const info = parseUrl(process.env.DATABASE_URL ?? "");
  if (!info) throw new Error("Falta una DATABASE_URL válida en el .env.");
  if (!info.local) {
    throw new Error("La DATABASE_URL del .env no es local. Para una base remota usá --prod, que pide la URL y confirma antes de escribir.");
  }
  return { label: "LOCAL (tu compu)", ...info };
}

async function countUsers(prisma: PrismaClient) {
  try {
    return await prisma.user.count();
  } catch (error) {
    const code = (error as { code?: string }).code;
    const message = error instanceof Error ? error.message : String(error);
    // P2021: la tabla no existe (la base está vacía: todavía no se aplicaron las migraciones).
    if (code === "P2021" || /does not exist/i.test(message)) {
      throw new Error(
        "Esta base todavía no tiene las tablas de la app. En producción se crean solas en el deploy: " +
          "esperá a que un deploy de Vercel termine en estado Ready y volvé a probar.",
      );
    }
    // Los errores de Prisma traen el código del script antes del motivo: nos quedamos con la última línea.
    const reason = message.trim().split("\n").filter(Boolean).at(-1);
    throw new Error(
      `No se pudo conectar a la base: ${reason}\n` +
        "  Revisá haber copiado la DATABASE_URL completa, tal cual la muestra Vercel (empieza con postgresql://).",
    );
  }
}

function authFor(prisma: PrismaClient) {
  const base = baseAuthOptions(prisma);
  // Instancia solo para este script: con el registro habilitado y sin abrir una sesión.
  return betterAuth({
    ...base,
    emailAndPassword: { ...base.emailAndPassword, disableSignUp: false, autoSignIn: false },
  });
}

async function askEmail(question: string) {
  const email = (process.env.NEW_EMAIL ?? (await ask(question))).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error(`"${email}" no es un email válido.`);
  return email;
}

async function askPassword(prisma: PrismaClient) {
  const min = baseAuthOptions(prisma).emailAndPassword.minPasswordLength;
  const password = process.env.NEW_PASSWORD ?? (await askHidden(`Contraseña (mínimo ${min} caracteres): `));
  if (password.length < min) throw new Error(`La contraseña tiene que tener al menos ${min} caracteres.`);
  return password;
}

async function create(prisma: PrismaClient, target: Target) {
  const name = process.env.NEW_NAME ?? (await ask("Nombre: "));
  const email = await askEmail("Email: ");
  if (await prisma.user.findUnique({ where: { email } })) {
    throw new Error(`Ya existe una cuenta con ${email} en esta base. Para cambiarle la contraseña: ${npmCommand} -- password`);
  }
  const password = await askPassword(prisma);

  await confirm(`¿Crear la cuenta ${email} en la base ${target.label}?`);
  await authFor(prisma).api.signUpEmail({ body: { name, email, password } });

  const saved = await prisma.user.findUnique({ where: { email } });
  if (!saved) throw new Error("La cuenta no aparece en la base después de crearla. Avisá a quien mantiene la app.");
  console.log(`\n✔ Cuenta creada en ${target.label} (${target.host}): ${email}`);
  if (production) console.log("  Ya podés ingresar en la app publicada con ese email y esa contraseña.");
}

async function changePassword(prisma: PrismaClient, target: Target) {
  const email = await askEmail("Email de la cuenta: ");
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) throw new Error(`No existe una cuenta con ${email} en esta base. Para crearla: ${npmCommand} -- create`);
  const password = await askPassword(prisma);

  await confirm(`¿Cambiar la contraseña de ${email} en la base ${target.label}?`);
  const ctx = await authFor(prisma).$context;
  const hash = await ctx.password.hash(password);
  const { count } = await prisma.account.updateMany({
    where: { userId: user.id, providerId: "credential" },
    data: { password: hash },
  });
  if (count === 0) throw new Error("La cuenta no tiene contraseña cargada (no es una cuenta de email y contraseña).");
  // Cierra las sesiones abiertas para que haya que volver a ingresar.
  await prisma.session.deleteMany({ where: { userId: user.id } });
  console.log(`\n✔ Contraseña actualizada en ${target.label} (${target.host}) para ${email}`);
}

async function list(prisma: PrismaClient) {
  const users = await prisma.user.findMany({ orderBy: { createdAt: "asc" }, select: { email: true, name: true, createdAt: true } });
  if (users.length === 0) {
    console.log(`No hay cuentas en esta base. Para crear una: ${npmCommand} -- create`);
    return;
  }
  const when = new Intl.DateTimeFormat("es-AR", {
    timeZone: "America/Argentina/Buenos_Aires",
    dateStyle: "short",
    timeStyle: "short",
    hourCycle: "h23",
  });
  for (const u of users) console.log(`  • ${u.email} (${u.name}), creada el ${when.format(u.createdAt)}`);
}

const commands: Record<string, (prisma: PrismaClient, target: Target) => Promise<void>> = {
  create,
  password: changePassword,
  list,
};

async function main() {
  if (!command || !commands[command]) {
    console.log("Uso: npm run user -- create | password | list   (base local)");
    console.log("     npm run user:prod -- create | password | list   (base de producción, Neon)");
    process.exitCode = 1;
    return;
  }

  const target = await resolveTarget();
  const prisma = createPrismaClient();
  try {
    console.log(`\nBase: ${target.label} → ${target.host} / ${target.database}`);
    console.log(`Cuentas en esta base: ${await countUsers(prisma)}\n`);
    await commands[command](prisma, target);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error(`\n✖ ${error instanceof Error ? error.message : error}`);
  process.exitCode = 1;
});
