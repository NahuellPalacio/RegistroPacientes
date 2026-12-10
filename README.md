# PagitoPacientes

App para registrar pacientes, sesiones y pagos de un consultorio de psicología, y ver de un vistazo quién debe y cuánto. Funciona en el celular (se instala en la pantalla de inicio) y en la compu.

## Qué hace hoy

- **Pacientes**: alta, edición, búsqueda y archivado (sin perder el historial).
- **Valor por sesión**: cada paciente tiene su valor y su historial de actualizaciones. La ficha muestra cuánto se le cobra hoy, la fecha de la última actualización y el valor anterior (con el % de aumento).
- **Sesiones**: se registran con fecha, valor (sugerido según el valor que regía en esa fecha) y estado: asistió, ausente sin aviso (se cobra) o cancelada (no se cobra).
- **Pagos**: monto sugerido igual al saldo pendiente, medio de pago (transferencia, efectivo, Mercado Pago u otro) y, si se quiere, el mes al que corresponde. Se aceptan pagos parciales o pagos que cubren varias sesiones.
- **Saldos**: cuenta corriente por paciente. Muestra qué sesiones están impagas o pagadas en parte, y el saldo a favor si pagó de más. Un pago con mes cubre primero las sesiones de ese mes; los pagos sin mes van a la deuda más vieja.
- **Mes a mes**: en la ficha de cada paciente, el total de cada mes, cuánto está pagado, cuánto falta y los pagos del mes, con el detalle de sus movimientos. Cada mes con deuda tiene su botón para registrar el pago de ese mes, y cada mes se puede pintar de un color para distinguirlo.
- **Inicio**: total por cobrar, lo cobrado y las sesiones del mes, y la lista de pacientes con deuda.
- **Pensada para el celular**: botones y campos grandes, avisos al guardar ("Sesión registrada"), confirmación antes de borrar o archivar, y animaciones suaves al cambiar de pantalla (se desactivan si el celular tiene activado "reducir movimiento").

## Desarrollo local

Requisitos: Node 22+.

```bash
npm install
cp .env.example .env          # y completar BETTER_AUTH_SECRET (ver el comentario en el archivo)
npm run db:local              # levanta una base Postgres local (queda corriendo en segundo plano)
npm run db:migrate            # crea las tablas
npm run db:seed               # carga datos de ejemplo (opcional)
npm run dev                   # http://localhost:3000
```

Con los datos de ejemplo se entra con `demo@sistemaile.local` / `demo-demo-123`.

Otros comandos: `npm test`, `npm run typecheck`, `npm run lint`, `npm run build`, `npm run db:studio` (explorar la base).

## Publicar (Vercel + Neon, ambos gratis)

1. Subir el repo a GitHub (privado).
2. En [vercel.com](https://vercel.com), importar el repo.
3. En el proyecto de Vercel, **Storage → Neon → Create**. Eso crea la base y configura `DATABASE_URL` (la usa la app) y `DATABASE_URL_UNPOOLED` (conexión directa, la usan las migraciones).
4. En **Settings → Environment Variables** agregar:
   - `BETTER_AUTH_SECRET`: un valor nuevo (no el de desarrollo). Generarlo con `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`.
   - `BETTER_AUTH_URL`: la URL de la app, por ejemplo `https://sistema-ile.vercel.app`.
   - `PRODUCTION_DB_HOST`: el host de la base de producción, sin usuario ni contraseña (lo que va entre `@` y `/` en `DATABASE_URL_UNPOOLED`, algo como `ep-….neon.tech`), con alcance **Production y Preview**. Lo usa `scripts/migrate-deploy.mjs`: si un deploy de preview apunta a esa base, el build se corta en vez de migrarla.
   - **No** definir `DATABASE_POOL_MAX` (es solo para la base local).
5. Deployar. El script `vercel-build` aplica las migraciones automáticamente en producción. En un preview migra solo si tiene su propia base; sin `PRODUCTION_DB_HOST` no migra.
6. Crear la cuenta de acceso **en la base de producción** (desde la carpeta del proyecto, en cualquier terminal):
   ```bash
   npm run user:prod -- create
   ```
   Pide que pegues la `DATABASE_URL` de Neon (Vercel → proyecto → **Storage** → la base → pestaña **.env.local** → **Show secret**). No la guarda en ningún lado. Antes de crear la cuenta muestra en qué base va a escribir (tiene que decir `PRODUCCIÓN (Neon) → ep-….neon.tech`) y pide confirmación. Al final verifica que la cuenta haya quedado guardada.
7. Abrir la URL en el celular → menú del navegador → **Agregar a pantalla de inicio**.

Para ver las cuentas o cambiar la contraseña más adelante: `npm run user:prod -- list` y `npm run user:prod -- password`. Sin `:prod` (`npm run user -- …`), los mismos comandos trabajan sobre la base local.

## Privacidad

La app guarda solo datos administrativos y de cobro: nombre, contacto, montos y fechas. **No cargar información clínica** en las notas. Los datos de salud son sensibles según la Ley 25.326.
