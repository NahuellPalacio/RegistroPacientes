import { ViewTransition, type ReactNode } from "react";

const DIRECTIONAL = { "nav-forward": "nav-forward", "nav-back": "nav-back" };

/**
 * Anima la entrada y salida de una pantalla (View Transitions; ver globals.css).
 * - Links con NAV_FORWARD / NAV_BACK: la pantalla se desliza hacia ese lado.
 * - Sin tipo (menú de abajo, redirección después de guardar, fin de la carga): aparece subiendo.
 * Va en cada page.tsx, no en el layout: los layouts no se desmontan al navegar.
 * Sin soporte del navegador, la app funciona igual sin animar.
 */
export function PageTransition({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <ViewTransition
      enter={{ ...DIRECTIONAL, default: "page-in" }}
      exit={{ ...DIRECTIONAL, default: "page-out" }}
      default="none"
    >
      <div className={className}>{children}</div>
    </ViewTransition>
  );
}
