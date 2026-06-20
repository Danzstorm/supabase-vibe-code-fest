import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

export default async function GraciasPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const supabase = createClient();
  const { data: course } = await supabase
    .from("courses")
    .select("name, price_usd")
    .eq("slug", slug)
    .single();

  return (
    <div className="max-w-lg mx-auto px-6 py-20 text-center">
      <div className="text-6xl mb-6">🎉</div>
      <h1 className="text-3xl font-bold text-white mb-3">¡Inscripción completada!</h1>
      {course && (
        <p className="text-gray-400 mb-2">
          Quedaste inscrito en <span className="text-orange-400 font-medium">{course.name}</span>
        </p>
      )}
      <p className="text-gray-500 text-sm mb-10">
        (Demo — datos guardados en Supabase ✓)
      </p>

      <div className="flex gap-4 justify-center">
        <Link
          href="/"
          className="bg-gray-800 hover:bg-gray-700 text-white px-6 py-3 rounded-lg transition-colors"
        >
          Ver más cursos
        </Link>
        <Link
          href="/chat"
          className="bg-orange-500 hover:bg-orange-400 text-white font-semibold px-6 py-3 rounded-lg transition-colors"
        >
          Hablar con el Asistente
        </Link>
      </div>
    </div>
  );
}
