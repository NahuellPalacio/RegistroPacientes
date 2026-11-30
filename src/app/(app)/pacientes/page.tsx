import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { ChevronRightIcon, PlusIcon, SearchIcon, SearchXIcon, UsersIcon } from "lucide-react";
import { BalanceBadge } from "@/components/balance-badge";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { LinkButton } from "@/components/link-button";
import { PageTransition } from "@/components/page-transition";
import { PatientAvatar } from "@/components/patient-avatar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { fullName, listPatients } from "@/features/patients/queries";
import { timeSince } from "@/lib/dates";
import { formatARS } from "@/lib/money";
import { requireUser } from "@/lib/session";
import { NAV_FORWARD } from "@/lib/transitions";

export const metadata: Metadata = { title: "Pacientes" };

export default async function PatientsPage(props: PageProps<"/pacientes">) {
  const user = await requireUser();
  const searchParams = await props.searchParams;
  const query = typeof searchParams.q === "string" ? searchParams.q : "";
  const includeArchived = searchParams.archivados === "1";
  const patients = await listPatients(user.id, { query, includeArchived });

  return (
    <PageTransition>
      <PageHeader
        title="Pacientes"
        actions={
          <LinkButton href="/pacientes/nuevo" transitionTypes={NAV_FORWARD} className="h-10">
            <PlusIcon aria-hidden />
            Nuevo paciente
          </LinkButton>
        }
      />

      <Form action="/pacientes" className="mb-4 grid gap-3">
        <div className="flex gap-2">
          <Input name="q" type="search" placeholder="Buscar por nombre o apellido" defaultValue={query}
            aria-label="Buscar paciente" />
          <Button type="submit" variant="outline" className="size-11" aria-label="Buscar">
            <SearchIcon aria-hidden />
          </Button>
        </div>
        <label className="flex w-fit cursor-pointer items-center gap-2 py-1 text-sm text-muted-foreground">
          <input type="checkbox" name="archivados" value="1" defaultChecked={includeArchived} className="size-4 accent-primary" />
          Incluir archivados
        </label>
      </Form>

      {patients.length === 0 ? (
        query ? (
          <EmptyState icon={SearchXIcon} title="Sin resultados" description={`No hay pacientes que coincidan con «${query}».`} />
        ) : (
          <EmptyState icon={UsersIcon} title="Todavía no cargaste pacientes"
            description="Cargá el primero para empezar a registrar sesiones y pagos."
            action={
              <LinkButton href="/pacientes/nuevo" transitionTypes={NAV_FORWARD} className="h-11 w-full">
                <PlusIcon aria-hidden />
                Nuevo paciente
              </LinkButton>
            } />
        )
      ) : (
        <Card className="py-0">
          <ul className="divide-y">
            {patients.map((p) => (
              <li key={p.id}>
                <Link href={`/pacientes/${p.id}`} transitionTypes={NAV_FORWARD}
                  className="flex items-center gap-3 px-4 py-3 transition-colors duration-150 hover:bg-muted/60 active:bg-muted">
                  <PatientAvatar id={p.id} name={fullName(p)} />
                  <span className="grid min-w-0 flex-1 gap-0.5">
                    <span className="flex items-center justify-between gap-2">
                      <span className="min-w-0 font-medium">
                        {fullName(p)}
                        {!p.active ? <span className="ml-2 text-sm font-normal text-muted-foreground">(archivado)</span> : null}
                      </span>
                      <BalanceBadge balance={p.balance} />
                    </span>
                    <span className="text-sm text-muted-foreground tabular-nums">
                      {formatARS(p.sessionFee)} por sesión
                      {p.feeSince ? ` · desde ${timeSince(p.feeSince)}` : null}
                    </span>
                  </span>
                  <ChevronRightIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </PageTransition>
  );
}
