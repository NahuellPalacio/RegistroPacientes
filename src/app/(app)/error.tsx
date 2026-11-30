"use client"; // Los error boundaries tienen que ser Client Components

import { useEffect } from "react";
import { CloudOffIcon, RotateCwIcon } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";

// Se muestra si falla algo inesperado (por ejemplo, la base de datos no responde).
export default function AppError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div role="alert">
      <EmptyState
        icon={CloudOffIcon}
        title="Algo salió mal"
        description="No se pudo cargar esta pantalla. Puede ser un problema momentáneo de conexión."
        action={
          <Button onClick={() => retry()} className="h-11 w-full sm:w-auto sm:px-5">
            <RotateCwIcon aria-hidden />
            Reintentar
          </Button>
        }
      />
    </div>
  );
}
