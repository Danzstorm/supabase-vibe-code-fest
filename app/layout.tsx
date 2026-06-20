import type { Metadata } from "next";
import { Geist } from "next/font/google";
import Link from "next/link";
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
        <header className="border-b border-gray-800 px-6 py-4 flex items-center justify-between">
          <Link href="/" className="text-xl font-bold text-orange-400 hover:text-orange-300">
            DataHackers Academy
          </Link>
          <nav className="flex gap-6 text-sm text-gray-400">
            <Link href="/" className="hover:text-white transition-colors">Cursos</Link>
            <Link href="/chat" className="hover:text-white transition-colors">Asistente IA</Link>
            <Link href="/admin" className="hover:text-white transition-colors">Admin</Link>
          </nav>
        </header>
        <main className="flex-1">{children}</main>
        <footer className="border-t border-gray-800 px-6 py-4 text-center text-xs text-gray-600">
          © 2026 DataHackers Academy · Construido con Claude Code + Supabase
        </footer>
      </body>
    </html>
  );
}
