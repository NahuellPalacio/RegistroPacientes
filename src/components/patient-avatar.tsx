import { cn } from "@/lib/utils";

// Colores suaves para distinguir pacientes de un vistazo (decorativo: el nombre siempre está al lado).
const TONES = [
  "bg-teal-100 text-teal-800",
  "bg-sky-100 text-sky-800",
  "bg-violet-100 text-violet-800",
  "bg-amber-100 text-amber-800",
  "bg-rose-100 text-rose-800",
  "bg-emerald-100 text-emerald-800",
  "bg-indigo-100 text-indigo-800",
  "bg-orange-100 text-orange-800",
];

function initials(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const first = words[0]?.[0] ?? "";
  const last = words.length > 1 ? words[words.length - 1][0] : "";
  return (first + last).toUpperCase();
}

function toneFor(id: string) {
  let hash = 0;
  for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) | 0;
  return TONES[Math.abs(hash) % TONES.length];
}

/** Círculo con las iniciales del paciente; el color sale del id, así que siempre es el mismo. */
export function PatientAvatar({ id, name, size = "md" }: { id: string; name: string; size?: "md" | "lg" }) {
  return (
    <span
      aria-hidden
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full font-semibold",
        size === "lg" ? "size-12 text-lg" : "size-10 text-sm",
        toneFor(id),
      )}
    >
      {initials(name)}
    </span>
  );
}
