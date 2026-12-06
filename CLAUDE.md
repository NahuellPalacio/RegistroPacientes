@AGENTS.md

# PagitoPacientes

App web (PWA) para que una psicóloga registre pacientes, sesiones y pagos, y vea quién le debe. Un solo usuario por cuenta, uso principal desde el celular. Interfaz en español rioplatense; código en inglés.

## Stack

Next.js 16.4 (App Router, `cacheComponents` activado) · React 19 · TypeScript · Tailwind v4 + shadcn/ui (estilo `base-nova`, sobre Base UI) · Prisma 7 + Postgres (Neon en producción) · Better Auth (email + contraseña) · Zod 4 · Vitest.

## Comandos

```bash
npm run dev            # servidor de desarrollo (antes regenera el cliente de Prisma)
npm test               # tests (Vitest)
npm run typecheck      # tsc
npm run lint
npm run build
npm run db:local       # levanta Postgres local (prisma dev) en el puerto 51214
npm run db:migrate     # crea/aplica migraciones en desarrollo (después: npx prisma generate y reiniciar dev)
npm run db:seed        # datos demo: demo@sistemaile.local / demo-demo-123 (solo localhost)
npm run user -- create | password | list       # cuentas en la base LOCAL (no hay registro público)
npm run user:prod -- create | password | list  # lo mismo en PRODUCCIÓN: pide pegar la DATABASE_URL de Neon
```

## Estructura

- `src/features/<dominio>/`: `schema.ts` (Zod), `queries.ts` (lecturas, `server-only`), `actions.ts` (Server Actions), `components/`. Dominios: `patients`, `appointments` (= "sesiones" en la UI), `payments`, `balances`, `auth`.
- `src/features/balances/allocate.ts`: lógica pura de saldos, con tests. Saldo = Σ sesiones cobrables − Σ pagos (cuenta corriente). Los pagos no se atan a una sesión. Para mostrar qué sesiones siguen impagas (`allocatePayments`): un pago con mes asignado (`Payment.forMonth`) cubre primero las sesiones de ese mes; lo que sobra y los pagos sin mes van a las sesiones más viejas primero. El saldo total no depende del reparto.
- `src/features/balances/monthly.ts`: resumen mes a mes de un paciente (`summarizeByMonth`): total de las sesiones del mes, cuánto está pagado (según la asignación anterior), cuánto falta y los pagos del mes (los asignados a ese mes, o recibidos en el mes si no tienen mes).
- `src/features/patients/fees.ts`: lógica pura del historial de valores (`feeOn`: valor vigente en una fecha). Se usa también en el formulario de sesión.
- `src/features/patients/month-colors.ts`: paleta de colores para los meses de la ficha (`PatientMonthColor`, uno por paciente y mes; sin fila = sin color). Se eligen con `MonthColorPicker` y se guardan con `setMonthColor` (optimista, sin aviso).
- `src/lib/`: `db.ts` (Prisma singleton), `auth.ts`, `session.ts` (`requireUser()`), `money.ts`, `dates.ts`, `form.ts`, `flash.ts` (avisos después de guardar), `transitions.ts` (tipos de transición para los links), `rate-limit.ts` + `rate-limit-policy.ts` (límite de intentos de login; la política es pura y tiene tests).
- `src/components/`: piezas compartidas de la interfaz (`PageTransition`, `ConfirmActionButton`, `ChoiceGroup`, `EmptyState`, `PatientAvatar`, `Toaster`…). `components/ui/` es de shadcn.
- `src/app/(app)/`: páginas privadas. `src/app/(auth)/login`: login.

## Reglas del dominio

- **Montos en centavos (`Int`).** Usar `formatARS` / `parseARS` / `centsToInput` de `src/lib/money.ts`. Nunca floats.
- **Fechas de sesión y pago son `DATE`** (medianoche UTC). Usar `src/lib/dates.ts`. "Hoy" se calcula en `America/Argentina/Buenos_Aires`.
- **Cada sesión guarda su `fee`.** Actualizar el valor de un paciente no modifica sesiones ya cargadas.
- **Historial de valores en `PatientFee`** (`fee`, `validFrom`; nunca una fecha futura; único por paciente y fecha). El alta de paciente crea el primero. `Patient.sessionFee` es una copia del más reciente: las actions que tocan el historial la recalculan en la misma transacción (`syncSessionFee`). El valor se cambia desde `/pacientes/[id]/honorarios`, no desde la edición del paciente.
- `CANCELLED` no se cobra; `ATTENDED` y `NO_SHOW_CHARGED` sí.
- **Pago de un mes**: `Payment.forMonth` ("YYYY-MM", opcional). Desde la ficha, cada mes con deuda tiene "Registrar pago de <mes>" (`MonthPaymentDialog` → `createMonthPayment`). En el formulario de pago, el campo "¿A qué mes corresponde?" arranca en automático (null).
- **No guardar información clínica** (datos de salud, Ley 25.326). Solo datos administrativos y de cobro.

## Convenciones de código

- **Toda consulta filtra por `userId`.** Las páginas y actions llaman a `requireUser()`. Las mutaciones usan `updateMany` / `deleteMany` con `{ id, userId }` para no tocar datos ajenos. Las queries reciben `userId` explícito.
- **Un id que llega como argumento de una Server Action (`.bind`) se valida con `isId()`** (`src/lib/form.ts`) antes de usarlo en un `where`: lo manda el navegador y puede ser cualquier cosa, hasta un objeto con operadores de Prisma (`{ not: "" }` borraría todo lo de la cuenta).
- **Server Actions**: `requireUser()` → validar con Zod (`formValues` + `validationError`) → Prisma → `revalidateAll()` → `await flash("código")` → `redirect`. Devuelven `FormState` para `useActionState`. Los textos de los avisos están en `src/lib/flash-messages.ts`; `<FlashToasts>` los muestra en la pantalla siguiente. Las acciones que se usan desde un diálogo no redirigen: devuelven `{ status: "success" }` y el cliente llama a `notifyFlash()` (ver `MonthPaymentDialog`).
- **Cache Components**: leer sesión, `params` o `searchParams` solo dentro de un `<Suspense>`. Las páginas de `(app)` quedan cubiertas por `(app)/loading.tsx`; el layout `(app)/layout.tsx` es estático y no debe leer la sesión. Un componente con `usePathname` va dentro de `<Suspense>` (ver `MainNav`).
- **Error boundaries** (`error.tsx`) reciben `{ error: unknown, retry }` (ya no `reset`).
- **Prisma 7**: el config es `prisma7.config.ts`. El cliente se genera en `src/generated/prisma` (no se versiona; `postinstall` lo genera). Importar de `@/generated/prisma/client`. Los enums de `@/generated/prisma/enums` se pueden usar en Client Components.
- **shadcn base-nova**: `Button` no tiene `asChild`. Para links con estilo de botón usar `LinkButton` (`src/components/link-button.tsx`), no `buttonVariants` directo en un `Link` (rompe el borde de `outline`).
- `proxy.ts` (ex-middleware) solo hace una redirección rápida mirando la cookie; el control real es `requireUser()`.
- **No hay ruta HTTP de Better Auth** (`/api/auth`): login, logout y lectura de sesión van por `auth.api` en el servidor. Por eso el límite de intentos de login es propio (`src/lib/rate-limit.ts`, tabla `login_attempt`, por email y por IP): el de Better Auth solo corre en su router HTTP y en serverless un contador en memoria no sirve.
- **Headers de seguridad** en `next.config.ts` (CSP chica: `frame-ancestors`, `base-uri`, `form-action`, `object-src`; sin nonce porque choca con Cache Components).

## Interfaz y movimiento

- **Cada `page.tsx` de `(app)` envuelve su contenido en `<PageTransition>`** (View Transitions de React; no va en el layout porque los layouts no se desmontan). Los links que entran a algo más profundo llevan `transitionTypes={NAV_FORWARD}`; los de volver (el "‹" de `PageHeader`, Cancelar), `NAV_BACK`. Sin tipo, la pantalla aparece subiendo. Encabezado y menú de abajo tienen `viewTransitionName` y quedan quietos.
- **Colores de estado**: `debt` (debe), `paid` (pagado / al día), `credit` (a favor), cada uno con `-soft` (fondo) y `-strong` (texto): `bg-debt-soft text-debt-strong`. No usar `amber-*` / `emerald-*` / `sky-*` sueltos (la única excepción es la paleta decorativa de `month-colors.ts`, que no indica estado). El estado nunca se indica solo con color: siempre con texto (y en lo importante, ícono).
- **Confirmaciones**: `ConfirmActionButton` abre un diálogo (`title`, `description`, `confirmLabel`; `destructive={false}` para archivar). Nunca `window.confirm`.
- **Pocas opciones a elegir** (estado de la sesión, medio de pago): `ChoiceGroup` (radios con forma de tarjeta), no un desplegable.
- **Tamaños táctiles**: campos y botones de al menos 44 px y texto de 16 px (el iPhone hace zoom con menos).
- **Movimiento**: duraciones y curvas en `globals.css` (`--duration-*`, `--ease-out`); entradas 200–400 ms, salidas más cortas. Todo se apaga con "reducir movimiento" (`prefers-reduced-motion`).

## Trampas conocidas

- **Vitest en Windows**: falla con "failed to find the current suite" si el directorio actual empieza con `c:\` en minúscula (pasa en Git Bash). Correrlo desde `C:\...` (PowerShell lo hace bien).
- **Prisma 7 y el servidor de desarrollo**: `migrate dev` ya no regenera el cliente; correr `npx prisma generate`. Además `db` es un singleton en `globalThis`, así que después de cambiar el schema hay que reiniciar `npm run dev` (si no, sigue con el cliente viejo).
- **Migraciones locales**: la base de `prisma dev` es `template1`, así que la base sombra no puede crearse copiándola; `SHADOW_DATABASE_URL` apunta a la base sombra que trae `prisma dev` (puerto 51215).
- **Cuentas en producción**: usar siempre `npm run user:prod`. No pasar `DATABASE_URL` por la terminal: si la variable no llega (sintaxis de otra shell, otra ventana), el script usa la base local del `.env` y la cuenta queda en la compu, no en Neon (pasó el 30/11/2026).
- **Base local `prisma dev`** es PGlite: una sola base. Cualquier nombre de base en la URL apunta a la misma, y `CREATE DATABASE` no crea una base aparte de verdad.
- **Base local `prisma dev`**: corta conexiones con varias en paralelo; por eso `DATABASE_POOL_MAX=1` en `.env` local. Para `psql` usar `PGSSLMODE=disable`. Correr el seed con el servidor levantado puede cortarle las conexiones: reiniciar `next` si aparecen errores P1017.
- **Navegación con `<Activity>`**: Next mantiene montadas (ocultas) las páginas visitadas. En tests de navegador, usar selectores `:visible` también para botones, títulos y campos (`main:visible`, `button[type=submit]:visible`, `h1:visible`): si no, pueden agarrar los de una pantalla oculta.
- **Tests de navegador y carga inicial**: después de un `page.goto`, esperar `networkidle` antes de cambiar campos que disparan lógica (p. ej. la fecha de la sesión): si React todavía no hidrató, no se entera del cambio. Con animaciones (meses, transiciones), esperar ~500 ms antes de leer el texto.
- **Server Action y datos nuevos**: la acción resuelve un instante antes de que la pantalla se redibuje con lo revalidado, y Next no aplica los datos nuevos mientras la acción siga pendiente. No esperar dentro de la acción: terminarla y esperar en un efecto a que cambien las props (así cierra `MonthPaymentDialog`). Después de un `redirect`, la ficha puede mostrar ~1 s los datos anteriores.
- **Tests de navegador**: correrlos contra `npm run build` + `next start`. En desarrollo, el indicador de Next (con "Insight" de navegación instantánea) tapa el menú de abajo y la consola tiene avisos de validación que en producción no existen.
- **shadcn CLI**: `npx shadcn add <componente>` pregunta si pisar `button.tsx` (que está modificado): responder que no (en Git Bash: `printf 'n\n' | npx shadcn@latest add dialog`).
- **Montos en tests**: `Intl` en `es-AR` usa espacios especiales (U+00A0 / U+202F); normalizarlos con `/[  ]/g` (escrito con escapes, no pegando el carácter).
