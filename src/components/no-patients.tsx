import { UserPlusIcon } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { LinkButton } from "@/components/link-button";
import { NAV_FORWARD } from "@/lib/transitions";

export function NoPatients() {
  return (
    <EmptyState
      icon={UserPlusIcon}
      title="Primero cargá un paciente"
      description="Para registrar sesiones y pagos necesitás tener al menos un paciente."
      action={
        <LinkButton href="/pacientes/nuevo" transitionTypes={NAV_FORWARD} className="h-11 w-full">
          Cargar paciente
        </LinkButton>
      }
    />
  );
}
