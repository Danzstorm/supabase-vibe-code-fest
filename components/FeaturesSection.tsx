"use client";

import { Robot, GraduationCap, Lightning } from "@phosphor-icons/react";

const FEATURES = [
  {
    icon: Lightning,
    title: "Proyectos reales",
    desc: "No theory. Construís algo que funciona desde el primer módulo.",
  },
  {
    icon: Robot,
    title: "IA como herramienta",
    desc: "No solo consumís IA — aprendés a crearla y ponerla en producción.",
  },
  {
    icon: GraduationCap,
    title: "De cero a producción",
    desc: "Desde principiante hasta construir pipelines y agentes que resuelven problemas reales.",
  },
];

export default function FeaturesSection() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-16">
      {FEATURES.map((f) => (
        <div key={f.title} className="bg-gray-900 border border-gray-800 rounded-xl p-5 text-center">
          <f.icon className="w-8 h-8 text-orange-400 mx-auto mb-3" weight="duotone" />
          <h3 className="text-white font-semibold mb-1">{f.title}</h3>
          <p className="text-gray-400 text-sm">{f.desc}</p>
        </div>
      ))}
    </div>
  );
}
