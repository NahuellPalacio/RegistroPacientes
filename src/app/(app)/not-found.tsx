import { FileQuestionIcon } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { LinkButton } from "@/components/link-button";

export default function NotFound() {
  return (
    <EmptyState
      icon={FileQuestionIcon}
      title="No encontrado"
      description="Lo que buscás no existe o fue eliminado."
      action={
        <LinkButton href="/pacientes" variant="outline" className="h-11 w-full sm:w-auto">
          Ir a pacientes
        </LinkButton>
      }
    />
  );
}
