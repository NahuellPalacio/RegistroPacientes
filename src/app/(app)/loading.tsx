// Suspense de todas las páginas privadas: se muestra mientras se valida la sesión
// y se leen los datos. Imita la forma de una pantalla (título, tarjeta principal, lista).
export default function Loading() {
  return (
    <div className="grid gap-6" aria-busy="true" aria-label="Cargando">
      <div className="grid gap-2">
        <div className="h-4 w-32 animate-pulse rounded-md bg-muted" />
        <div className="h-8 w-52 animate-pulse rounded-lg bg-muted" />
      </div>
      <div className="h-36 animate-pulse rounded-2xl bg-muted" />
      <div className="grid grid-cols-2 gap-3">
        <div className="h-14 animate-pulse rounded-lg bg-muted" />
        <div className="h-14 animate-pulse rounded-lg bg-muted" />
      </div>
      <div className="grid gap-px overflow-hidden rounded-xl">
        <div className="h-16 animate-pulse bg-muted" />
        <div className="h-16 animate-pulse bg-muted" />
        <div className="h-16 animate-pulse bg-muted" />
      </div>
    </div>
  );
}
