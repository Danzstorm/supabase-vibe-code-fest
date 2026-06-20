"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { List, X, Books, ChatCircle, GearSix } from "@phosphor-icons/react";

const LINKS = [
  { href: "/", label: "Cursos", icon: Books },
  { href: "/chat", label: "Asistente IA", icon: ChatCircle },
  { href: "/admin", label: "Admin", icon: GearSix },
];

export default function NavBar() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="border-b border-gray-800 px-6 py-4 flex items-center justify-between h-16">
      <Link
        href="/"
        className="text-xl font-bold text-orange-400 hover:text-orange-300 transition-colors tracking-tight"
      >
        DataHackers Academy
      </Link>

      {/* Desktop nav */}
      <nav className="hidden md:flex items-center gap-6 text-sm text-gray-400">
        {LINKS.map((link) => {
          const active = pathname === link.href;
          return (
            <Link
              key={link.href}
              href={link.href}
              className={`flex items-center gap-1.5 hover:text-white transition-colors ${
                active ? "text-white" : ""
              }`}
            >
              <link.icon className="w-4 h-4" weight={active ? "fill" : "regular"} />
              {link.label}
            </Link>
          );
        })}
      </nav>

      {/* Mobile toggle */}
      <button
        className="md:hidden text-gray-400 hover:text-white transition-colors"
        onClick={() => setMenuOpen(!menuOpen)}
        aria-label={menuOpen ? "Cerrar menú" : "Abrir menú"}
      >
        {menuOpen ? <X className="w-6 h-6" /> : <List className="w-6 h-6" />}
      </button>

      {/* Mobile menu */}
      {menuOpen && (
        <div className="absolute top-16 left-0 right-0 bg-gray-950 border-b border-gray-800 md:hidden z-50 animate-fade-in">
          <nav className="flex flex-col px-6 py-4 gap-3">
            {LINKS.map((link) => {
              const active = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMenuOpen(false)}
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg transition-colors ${
                    active
                      ? "bg-gray-800 text-white"
                      : "text-gray-400 hover:text-white hover:bg-gray-800/50"
                  }`}
                >
                  <link.icon className="w-5 h-5" weight={active ? "fill" : "regular"} />
                  {link.label}
                </Link>
              );
            })}
          </nav>
        </div>
      )}
    </header>
  );
}
