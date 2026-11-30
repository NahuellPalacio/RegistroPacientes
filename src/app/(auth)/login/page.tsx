import type { Metadata } from "next";
import { BrandMark } from "@/components/brand-mark";
import { Card, CardContent } from "@/components/ui/card";
import { LoginForm } from "@/features/auth/components/login-form";

export const metadata: Metadata = { title: "Ingresar" };

export default function LoginPage() {
  return (
    <main className="relative isolate flex min-h-dvh items-center justify-center overflow-hidden bg-background px-4 py-10">
      {/* Fondo: dos manchas suaves del color de la marca. */}
      <span aria-hidden className="absolute -top-40 -left-32 -z-10 size-[28rem] rounded-full bg-primary/10 blur-3xl" />
      <span aria-hidden className="absolute -right-32 -bottom-40 -z-10 size-[26rem] rounded-full bg-teal-200/30 blur-3xl" />

      <div className="grid w-full max-w-sm animate-in gap-6 duration-500 ease-out fade-in slide-in-from-bottom-4">
        <div className="grid justify-items-center gap-3 text-center">
          <BrandMark className="size-16 text-3xl shadow-float" />
          <div className="grid gap-1">
            <h1 className="text-2xl font-semibold tracking-tight">PagitoPacientes</h1>
            <p className="text-muted-foreground">Sesiones, pagos y saldos de tus pacientes</p>
          </div>
        </div>
        <Card>
          <CardContent>
            <LoginForm />
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
