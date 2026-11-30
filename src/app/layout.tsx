import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import "./globals.css";

const geist = Geist({ variable: "--font-sans", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "PagitoPacientes", template: "%s · PagitoPacientes" },
  description: "Seguimiento de sesiones y pagos de pacientes",
  applicationName: "PagitoPacientes",
  appleWebApp: { capable: true, title: "PagitoPacientes", statusBarStyle: "default" },
  icons: {
    icon: [{ url: "/icons/favicon-32.png", sizes: "32x32", type: "image/png" }],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
  // App privada: que no la indexen los buscadores.
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#1f6f74",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es-AR" className={`${geist.variable} h-full antialiased`}>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
