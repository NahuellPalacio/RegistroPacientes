import type { MetadataRoute } from "next";

// Permite "instalar" la app en la pantalla de inicio del celular.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "PagitoPacientes",
    short_name: "PagitoPacientes",
    description: "Seguimiento de sesiones y pagos de pacientes",
    lang: "es-AR",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#1f6f74",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
