import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Toaster } from "sonner";

const inter = Inter({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    template: "%s | AsistApp",
    default: "AsistApp - Gestión de Asistencia Escolar",
  },
  description:
    "Sistema integral para el registro y control de asistencia escolar en tiempo real.",
  keywords: ["asistencia", "colegio", "gestión escolar", "registro de alumnos"],
  authors: [{ name: "Tu Nombre o Empresa" }],
  openGraph: {
    title: "AsistApp",
    description: "Moderniza el control de asistencia en tu institución.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className={`${inter.variable} h-full antialiased`} suppressHydrationWarning>
      <body className="min-h-full flex flex-col">
        {children}
        <Toaster
          position="bottom-right"
          richColors={false}
          closeButton={false}
          expand={false}
          toastOptions={{
            style: {
              background: "var(--color-bg-default)",
              color: "var(--color-text-default)",
              border: "1px solid var(--color-border-default)",
              boxShadow: "var(--shadow-md)",
              fontSize: "var(--text-sm)",
              borderRadius: "var(--radius-lg)",
              fontFamily: "var(--font-sans)",
            },
          }}
        />
      </body>
    </html>
  );
}
