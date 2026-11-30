"use client";

import { useEffect, type CSSProperties } from "react";
import { usePathname } from "next/navigation";
import { CircleAlertIcon, CircleCheckIcon } from "lucide-react";
import { Toaster as Sonner, toast } from "sonner";
import { FLASH_COOKIE, FLASH_EVENT, FLASH_MESSAGES, isFlashCode } from "@/lib/flash-messages";

/** Contenedor de los avisos (arriba, debajo del encabezado, para no tapar el menú de abajo). */
export function Toaster() {
  return (
    <Sonner
      position="top-center"
      offset={{ top: 68 }}
      mobileOffset={{ top: 68, left: 16, right: 16 }}
      duration={3500}
      theme="light"
      icons={{
        success: <CircleCheckIcon className="size-5 text-paid" aria-hidden />,
        error: <CircleAlertIcon className="size-5 text-destructive" aria-hidden />,
      }}
      toastOptions={{ className: "!rounded-xl !shadow-float !text-[15px] !font-medium !gap-3 !py-3.5" }}
      style={
        {
          "--normal-bg": "var(--popover)",
          "--normal-text": "var(--popover-foreground)",
          "--normal-border": "var(--border)",
        } as CSSProperties
      }
    />
  );
}

function readFlash() {
  const entry = document.cookie.split("; ").find((c) => c.startsWith(`${FLASH_COOKIE}=`));
  const code = entry?.slice(FLASH_COOKIE.length + 1);
  return code && isFlashCode(code) ? code : null;
}

function showFlash() {
  const code = readFlash();
  if (!code) return;
  document.cookie = `${FLASH_COOKIE}=; path=/; max-age=0`;
  toast.success(FLASH_MESSAGES[code], { id: code });
}

/**
 * Muestra el aviso que dejó la última Server Action (ver lib/flash.ts).
 * Revisa al cambiar de pantalla y cuando alguien dispara FLASH_EVENT.
 * Usa usePathname: va dentro de <Suspense>.
 */
export function FlashToasts() {
  const pathname = usePathname();
  useEffect(() => {
    showFlash();
  }, [pathname]);
  useEffect(() => {
    window.addEventListener(FLASH_EVENT, showFlash);
    return () => window.removeEventListener(FLASH_EVENT, showFlash);
  }, []);
  return null;
}

/** Para acciones que no cambian de pantalla: revisar si dejaron un aviso. */
export function notifyFlash() {
  window.dispatchEvent(new Event(FLASH_EVENT));
}
