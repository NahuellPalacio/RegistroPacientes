// @ts-check
import { spawnSync } from "node:child_process";

/**
 * Guardia de migraciones para los deploys de Vercel.
 *
 * Vercel corre `vercel-build` igual en producción que en los previews. La integración
 * de Neon le da a cada preview su propia rama, pero las variables del proyecto
 * (DATABASE_URL y compañía) tienen alcance "Production and Preview" con un único
 * valor: el de producción. Si por lo que sea la integración no llega a pisarlas,
 * el preview queda apuntando a la base real y `prisma migrate deploy` la migra.
 *
 * La regla: migrar siempre, EXCEPTO cuando un deploy que no es de producción
 * apunta a la base de producción. En ese caso el build se corta.
 *
 *   PRODUCTION_DB_HOST  host de la base de producción (sin usuario ni contraseña).
 *                       Se configura en Vercel con alcance Production y Preview.
 *                       Sin esta variable no se puede verificar nada y, por las
 *                       dudas, no se migra.
 *
 * Está en .mjs a propósito: es parte del build y así no depende de tsx.
 */

const PREFIX = "[migraciones]";

/** La base que tocan las migraciones es la de prisma7.config.ts. */
function targetHost() {
  const url = process.env["DATABASE_URL_UNPOOLED"] ?? process.env["DATABASE_URL"];
  if (!url) return null;
  try {
    return new URL(url).hostname;
  } catch {
    return null;
  }
}

/** Neon publica el mismo endpoint con pooler y sin pooler: son la misma base. */
function normalize(host) {
  return host.trim().toLowerCase().replace(/-pooler(?=\.|$)/, "");
}

function migrate() {
  const result = spawnSync("npm", ["run", "db:deploy"], { stdio: "inherit", shell: true });
  if (result.error) {
    console.error(`${PREFIX} No se pudo ejecutar \`npm run db:deploy\`:`, result.error.message);
    process.exit(1);
  }
  process.exit(result.status ?? 1);
}

const vercelEnv = process.env["VERCEL_ENV"];

if (!vercelEnv) {
  console.log(`${PREFIX} Sin VERCEL_ENV: no es un deploy de Vercel, no se migra.`);
  console.log(`${PREFIX} Para aplicar migraciones a mano está \`npm run db:deploy\`.`);
  process.exit(0);
}

const target = targetHost();

if (!target) {
  console.error(`${PREFIX} No hay DATABASE_URL_UNPOOLED ni DATABASE_URL válida. No se puede migrar.`);
  process.exit(1);
}

const productionHost = process.env["PRODUCTION_DB_HOST"];
const branch = process.env["VERCEL_GIT_COMMIT_REF"] ?? "desconocida";

if (vercelEnv === "production") {
  if (productionHost && normalize(target) !== normalize(productionHost)) {
    console.warn(
      `${PREFIX} AVISO: es un deploy de producción pero la base no coincide con\n` +
        `${PREFIX} PRODUCTION_DB_HOST. Si rotaste las credenciales de Neon, actualizá\n` +
        `${PREFIX} esa variable en Vercel. Se migra igual.`,
    );
  }
  console.log(`${PREFIX} Deploy de producción: aplicando migraciones pendientes.`);
  migrate();
}

if (!productionHost) {
  console.warn(
    `${PREFIX} VERCEL_ENV="${vercelEnv}" y falta PRODUCTION_DB_HOST: no hay con qué\n` +
      `${PREFIX} comprobar si esta base es la de producción, así que NO se migra.\n` +
      `${PREFIX} Cargá PRODUCTION_DB_HOST en Vercel (alcance Production y Preview).`,
  );
  process.exit(0);
}

if (normalize(target) === normalize(productionHost)) {
  console.error(
    `\n${PREFIX} BUILD CORTADO: este deploy NO es de producción pero apunta a la\n` +
      `${PREFIX} base de PRODUCCIÓN.\n\n` +
      `${PREFIX}   VERCEL_ENV: ${vercelEnv}\n` +
      `${PREFIX}   rama git:   ${branch}\n\n` +
      `${PREFIX} Migrar desde acá modificaría los datos reales de los pacientes.\n` +
      `${PREFIX} La rama de Neon del preview no se creó o no pisó la DATABASE_URL.\n` +
      `${PREFIX} Revisá la integración de Neon en Vercel antes de volver a deployar.\n`,
  );
  process.exit(1);
}

console.log(
  `${PREFIX} VERCEL_ENV="${vercelEnv}" (rama "${branch}") sobre una base propia,\n` +
    `${PREFIX} distinta de la de producción: aplicando migraciones.`,
);
migrate();
