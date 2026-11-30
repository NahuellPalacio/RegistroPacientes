import Link from "next/link";
import { Suspense } from "react";
import { LogOutIcon } from "lucide-react";
import { BrandMark } from "@/components/brand-mark";
import { MainNav, NavLinks } from "@/components/main-nav";
import { FlashToasts, Toaster } from "@/components/toaster";
import { Button } from "@/components/ui/button";
import { logout } from "@/features/auth/actions";

// Este layout es estático (no lee la sesión) para que la estructura aparezca al instante.
// Cada página llama a requireUser() dentro del <Suspense> que crea loading.tsx.
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-dvh flex-col">
      {/* viewTransitionName: el encabezado queda quieto mientras cambia la pantalla (ver globals.css). */}
      <header style={{ viewTransitionName: "site-header" }}
        className="sticky top-0 z-30 border-b bg-background/90 pt-[env(safe-area-inset-top)] backdrop-blur-lg">
        <div className="mx-auto flex h-14 max-w-3xl items-center justify-between gap-4 px-4">
          <Link href="/" className="-ml-1 flex items-center gap-2.5 rounded-lg px-1 py-1 font-semibold tracking-tight">
            <BrandMark />
            PagitoPacientes
          </Link>
          <Suspense fallback={<NavLinks variant="top" />}>
            <MainNav variant="top" />
          </Suspense>
          <form action={logout}>
            <Button type="submit" variant="ghost" className="h-10 px-3 text-muted-foreground">
              <LogOutIcon aria-hidden />
              Salir
            </Button>
          </form>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 pt-6 pb-28 md:pb-12">{children}</main>

      <Suspense fallback={<NavLinks variant="bottom" />}>
        <MainNav variant="bottom" />
      </Suspense>

      <Toaster />
      <Suspense fallback={null}>
        <FlashToasts />
      </Suspense>
    </div>
  );
}
