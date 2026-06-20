import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

const LEVEL_BADGE: Record<string, string> = {
  principiante: "bg-green-900 text-green-300",
  intermedio: "bg-yellow-900 text-yellow-300",
  avanzado: "bg-red-900 text-red-300",
};

export default async function HomePage() {
  const supabase = createClient();
  const { data: courses } = await supabase
    .from("courses")
    .select("slug, name, description, level, duration_hours, price_usd")
    .eq("is_published", true)
    .order("price_usd");

  return (
    <div className="max-w-6xl mx-auto px-6 py-12">
      <div className="text-center mb-12">
        <h1 className="text-4xl font-bold text-white mb-4">Cursos de Datos e IA</h1>
        <p className="text-gray-400 text-lg max-w-xl mx-auto">
          Aprende con proyectos reales. Desde cero hasta producción.
        </p>
        <Link
          href="/chat"
          className="inline-block mt-6 bg-orange-500 hover:bg-orange-400 text-white font-semibold px-6 py-3 rounded-lg transition-colors"
        >
          Habla con el Asistente IA →
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {courses?.map((c) => (
          <Link
            key={c.slug}
            href={`/cursos/${c.slug}`}
            className="group bg-gray-900 border border-gray-800 rounded-xl p-6 hover:border-orange-500 transition-colors"
          >
            <div className="flex items-start justify-between mb-3">
              <span
                className={`text-xs font-medium px-2 py-1 rounded-full ${
                  LEVEL_BADGE[c.level ?? "principiante"] ?? LEVEL_BADGE.principiante
                }`}
              >
                {c.level}
              </span>
              <span className="text-gray-500 text-sm">{c.duration_hours}h</span>
            </div>
            <h2 className="text-lg font-semibold text-white mb-2 group-hover:text-orange-300 transition-colors">
              {c.name}
            </h2>
            <p className="text-gray-400 text-sm line-clamp-3 mb-4">{c.description}</p>
            <div className="text-orange-400 font-bold text-xl">${c.price_usd} USD</div>
          </Link>
        ))}
      </div>
    </div>
  );
}
