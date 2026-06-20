import { createClient } from "@/lib/supabase/server";
import CourseCard from "@/components/CourseCard";
import Button from "@/components/Button";
import FeaturesSection from "@/components/FeaturesSection";

export default async function HomePage() {
  const supabase = createClient();
  const { data: courses } = await supabase
    .from("courses")
    .select("slug, name, description, level, duration_hours, price_usd")
    .eq("is_published", true)
    .order("price_usd");

  return (
    <div className="max-w-6xl mx-auto px-6 py-12">
      {/* Hero */}
      <div className="text-center mb-16">
        <h1 className="text-4xl md:text-5xl font-bold text-white mb-4 tracking-tight">
          Cursos que te llevan de
          <span className="text-orange-400 block">cero a producción en datos e IA</span>
        </h1>
        <p className="text-gray-400 text-lg max-w-2xl mx-auto leading-relaxed">
          No cursos grabados hace 3 años. Aprendé con proyectos reales, IA como aliada
          y contenido actualizado al 2026. Desde automatización sin código hasta agentes con LangGraph.
        </p>
        <div className="mt-8 flex gap-4 justify-center">
          <Button href="/chat" variant="primary">
            Asesoría personalizada gratis
          </Button>
          <Button href="#catalogo" variant="secondary">
            Ver catálogo
          </Button>
        </div>
      </div>

      <FeaturesSection />

      {/* Catalog */}
      <div id="catalogo" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {courses?.map((c) => (
          <CourseCard key={c.slug} {...c} />
        ))}
      </div>

      {/* CTA final */}
      <div className="text-center mt-16 py-12 border-t border-gray-800">
        <h2 className="text-2xl font-bold text-white mb-3">No sabés por dónde arrancar?</h2>
        <p className="text-gray-400 mb-6 max-w-lg mx-auto">
          Decime qué querés lograr y te recomiendo el curso exacto en 30 segundos.
        </p>
        <Button href="/chat" variant="primary">
          Hablar con el asistente
        </Button>
      </div>
    </div>
  );
}
