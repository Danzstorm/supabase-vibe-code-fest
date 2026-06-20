import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export default async function CursoPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const supabase = createClient();

  const { data: course } = await supabase
    .from("courses")
    .select("id, slug, name, description, level, duration_hours, price_usd, value_prop, outcomes, ideal_for, prerequisites")
    .eq("slug", slug)
    .single();

  if (!course) notFound();

  const { data: modules } = await supabase
    .from("modules")
    .select("position, title, summary")
    .eq("course_id", course.id)
    .order("position");

  return (
    <div className="max-w-3xl mx-auto px-6 py-12">
      <Link href="/" className="text-gray-500 hover:text-gray-300 text-sm mb-8 inline-block">
        ← Volver al catálogo
      </Link>

      <div className="mb-2 flex gap-2 items-center">
        <span className="text-xs bg-gray-800 text-gray-300 px-2 py-1 rounded-full">{course.level}</span>
        <span className="text-gray-500 text-sm">{course.duration_hours} horas</span>
      </div>

      <h1 className="text-3xl font-bold text-white mt-3 mb-4">{course.name}</h1>
      <p className="text-gray-400 mb-6">{course.description}</p>

      {course.value_prop && (
        <div className="bg-orange-950 border border-orange-800 rounded-lg p-4 mb-6">
          <p className="text-orange-200 font-medium">✦ {course.value_prop}</p>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        {course.ideal_for && (
          <div>
            <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-2">Ideal para</h3>
            <p className="text-gray-300 text-sm">{course.ideal_for}</p>
          </div>
        )}
        {course.prerequisites && (
          <div>
            <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-2">Requisitos</h3>
            <p className="text-gray-300 text-sm">{course.prerequisites}</p>
          </div>
        )}
      </div>

      {Array.isArray(course.outcomes) && course.outcomes.length > 0 && (
        <div className="mb-8">
          <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-3">Aprenderás</h3>
          <ul className="space-y-2">
            {(course.outcomes as string[]).map((o, i) => (
              <li key={i} className="flex gap-2 text-gray-300 text-sm">
                <span className="text-orange-400 mt-0.5">✓</span> {o}
              </li>
            ))}
          </ul>
        </div>
      )}

      {modules && modules.length > 0 && (
        <div className="mb-10">
          <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-3">
            Contenido ({modules.length} módulos)
          </h3>
          <div className="space-y-2">
            {modules.map((m) => (
              <div key={m.position} className="bg-gray-900 border border-gray-800 rounded-lg p-4">
                <div className="flex gap-3">
                  <span className="text-orange-500 font-mono text-sm min-w-[24px]">{m.position}.</span>
                  <div>
                    <p className="text-white text-sm font-medium">{m.title}</p>
                    {m.summary && <p className="text-gray-500 text-xs mt-1">{m.summary}</p>}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="sticky bottom-6 bg-gray-900 border border-gray-700 rounded-xl p-6 flex items-center justify-between">
        <div>
          <p className="text-gray-400 text-sm">Precio</p>
          <p className="text-orange-400 text-3xl font-bold">${course.price_usd} USD</p>
        </div>
        <Link
          href={`/cursos/${slug}/comprar`}
          className="bg-orange-500 hover:bg-orange-400 text-white font-semibold px-8 py-3 rounded-lg transition-colors"
        >
          Inscribirme →
        </Link>
      </div>
    </div>
  );
}
