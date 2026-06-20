import type { Metadata } from "next";
import { Geist } from "next/font/google";
import NavBar from "@/components/NavBar";
import "./globals.css";

const geist = Geist({ subsets: ["latin"], variable: "--font-geist-sans" });

export const metadata: Metadata = {
  title: "DataHackers Academy",
  description: "Cursos de datos e IA para el mundo hispanohablante",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={`${geist.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-gray-950 text-gray-100">
        <NavBar />
        <main className="flex-1">{children}</main>
        <footer className="border-t border-gray-800 px-6 py-4 text-center text-xs text-gray-600">
          © 2026 DataHackers Academy · Construido con Claude Code + Supabase
        </footer>
      </body>
    </html>
  );
}
