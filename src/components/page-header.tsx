import Link from "next/link";
import { ChevronLeftIcon } from "lucide-react";
import type { ReactNode } from "react";
import { NAV_BACK } from "@/lib/transitions";

export function PageHeader({
  title,
  description,
  back,
  actions,
  leading,
}: {
  title: string;
  description?: ReactNode;
  back?: { href: string; label: string };
  actions?: ReactNode;
  /** Algo a la izquierda del título (por ejemplo, las iniciales del paciente). */
  leading?: ReactNode;
}) {
  return (
    <header className="mb-6 grid gap-2">
      {back ? (
        <Link
          href={back.href}
          transitionTypes={NAV_BACK}
          className="-ml-2 inline-flex h-9 w-fit items-center gap-1 rounded-lg pr-3 pl-1 text-[15px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground active:bg-muted"
        >
          <ChevronLeftIcon className="size-5" aria-hidden />
          {back.label}
        </Link>
      ) : null}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          {leading}
          <div className="grid min-w-0 gap-0.5">
            <h1 className="text-2xl leading-tight font-semibold tracking-tight text-balance">{title}</h1>
            {description ? <div className="text-muted-foreground">{description}</div> : null}
          </div>
        </div>
        {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
      </div>
    </header>
  );
}
