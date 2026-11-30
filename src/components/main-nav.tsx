"use client";

import { ViewTransition } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarPlusIcon, HouseIcon, UsersIcon, WalletIcon } from "lucide-react";
import { cn } from "@/lib/utils";

const ITEMS = [
  { href: "/", label: "Inicio", icon: HouseIcon, match: (p: string) => p === "/" },
  { href: "/pacientes", label: "Pacientes", icon: UsersIcon, match: (p: string) => p.startsWith("/pacientes") },
  { href: "/sesiones/nueva", label: "Sesión", icon: CalendarPlusIcon, match: (p: string) => p.startsWith("/sesiones") },
  { href: "/pagos/nuevo", label: "Pago", icon: WalletIcon, match: (p: string) => p.startsWith("/pagos") },
] as const;

type Variant = "top" | "bottom";

/** Navegación con la sección actual resaltada. Usa usePathname: va dentro de <Suspense>. */
export function MainNav({ variant }: { variant: Variant }) {
  const pathname = usePathname();
  return <NavLinks variant={variant} pathname={pathname} />;
}

/**
 * Marca de la sección activa. Tiene un nombre de View Transition, así que al cambiar
 * de sección se desliza desde el ítem anterior hasta el nuevo.
 */
function ActivePill({ variant }: { variant: Variant }) {
  return (
    <ViewTransition name={`nav-pill-${variant}`} share="nav-pill" default="none">
      <span aria-hidden className={cn("absolute inset-0 bg-primary/12", variant === "top" ? "rounded-lg" : "rounded-full")} />
    </ViewTransition>
  );
}

/** Misma navegación sin resaltar (fallback mientras se resuelve la ruta). */
export function NavLinks({ variant, pathname }: { variant: Variant; pathname?: string }) {
  if (variant === "top") {
    return (
      <nav aria-label="Principal" className="hidden items-center gap-1 md:flex">
        {ITEMS.map(({ href, label, icon: Icon, match }) => {
          const active = pathname ? match(pathname) : false;
          return (
            <Link key={href} href={href} aria-current={active ? "page" : undefined}
              className={cn(
                "relative inline-flex h-9 items-center gap-2 rounded-lg px-3 text-sm font-medium text-muted-foreground transition-colors duration-150 hover:bg-muted hover:text-foreground",
                active && "text-primary hover:bg-transparent hover:text-primary",
              )}>
              {active ? <ActivePill variant="top" /> : null}
              <Icon className="relative size-4" aria-hidden />
              <span className="relative">{label}</span>
            </Link>
          );
        })}
      </nav>
    );
  }

  return (
    <nav aria-label="Principal" style={{ viewTransitionName: "bottom-nav" }}
      className="fixed inset-x-0 bottom-0 z-40 border-t bg-background/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-lg md:hidden">
      <ul className="mx-auto grid max-w-md grid-cols-4">
        {ITEMS.map(({ href, label, icon: Icon, match }) => {
          const active = pathname ? match(pathname) : false;
          return (
            <li key={href}>
              <Link href={href} aria-current={active ? "page" : undefined}
                className={cn(
                  "group flex h-16 flex-col items-center justify-center gap-1 text-xs font-medium text-muted-foreground transition-colors duration-150",
                  active && "font-semibold text-primary",
                )}>
                <span className="relative flex h-8 w-14 items-center justify-center transition-[scale] duration-150 ease-out group-active:scale-90">
                  {active ? <ActivePill variant="bottom" /> : null}
                  <Icon className="relative size-5" aria-hidden />
                </span>
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
