import { createClient } from "@/lib/supabase/server";

export const revalidate = 0;

export default async function AdminPage() {
  const supabase = createClient();

  const [{ data: ingresos }, { data: alumnos }, { count: totalAlumnos }] = await Promise.all([
    supabase.from("v_ingresos_por_curso").select("*"),
    supabase.from("v_alumnos_recientes").select("*"),
    supabase.from("students").select("*", { count: "exact", head: true }),
  ]);

  const totalIngresos = ingresos?.reduce((sum, r) => sum + Number(r.ingresos_usd ?? 0), 0) ?? 0;
  const totalInscritos = ingresos?.reduce((sum, r) => sum + Number(r.inscritos ?? 0), 0) ?? 0;

  return (
    <div className="max-w-5xl mx-auto px-6 py-10">
      <h1 className="text-2xl font-bold text-white mb-8">Dashboard Admin</h1>

      {/* KPIs */}
      <div className="grid grid-cols-3 gap-4 mb-10">
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
          <p className="text-gray-500 text-sm mb-1">Alumnos registrados</p>
          <p className="text-3xl font-bold text-white">{totalAlumnos ?? 0}</p>
        </div>
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
          <p className="text-gray-500 text-sm mb-1">Inscripciones totales</p>
          <p className="text-3xl font-bold text-white">{totalInscritos}</p>
        </div>
        <div className="bg-orange-950 border border-orange-800 rounded-xl p-5">
          <p className="text-orange-400 text-sm mb-1">Ingresos totales (demo)</p>
          <p className="text-3xl font-bold text-orange-300">${totalIngresos.toFixed(2)} USD</p>
        </div>
      </div>

      {/* Ingresos por curso */}
      <div className="mb-10">
        <h2 className="text-lg font-semibold text-white mb-4">Inscripciones por curso</h2>
        <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead className="border-b border-gray-800">
              <tr className="text-gray-500 text-left">
                <th className="px-5 py-3 font-medium">Curso</th>
                <th className="px-5 py-3 font-medium text-right">Precio</th>
                <th className="px-5 py-3 font-medium text-right">Inscritos</th>
                <th className="px-5 py-3 font-medium text-right">Ingresos</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800">
              {ingresos?.map((r) => (
                <tr key={r.slug} className="text-gray-300 hover:bg-gray-800 transition-colors">
                  <td className="px-5 py-3 text-white font-medium">{r.name}</td>
                  <td className="px-5 py-3 text-right text-gray-400">${r.price_usd}</td>
                  <td className="px-5 py-3 text-right">{r.inscritos}</td>
                  <td className="px-5 py-3 text-right text-orange-400 font-medium">
                    ${Number(r.ingresos_usd ?? 0).toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Inscripciones recientes */}
      <div>
        <h2 className="text-lg font-semibold text-white mb-4">Inscripciones recientes</h2>
        <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead className="border-b border-gray-800">
              <tr className="text-gray-500 text-left">
                <th className="px-5 py-3 font-medium">Alumno</th>
                <th className="px-5 py-3 font-medium">Email</th>
                <th className="px-5 py-3 font-medium">Curso</th>
                <th className="px-5 py-3 font-medium text-right">Fecha</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800">
              {alumnos?.map((a, i) => (
                <tr key={i} className="text-gray-300 hover:bg-gray-800 transition-colors">
                  <td className="px-5 py-3 text-white font-medium">{a.full_name}</td>
                  <td className="px-5 py-3 text-gray-400">{a.email}</td>
                  <td className="px-5 py-3">{a.curso}</td>
                  <td className="px-5 py-3 text-right text-gray-500 text-xs">
                    {new Date(a.enrolled_at).toLocaleString("es-MX", {
                      dateStyle: "short",
                      timeStyle: "short",
                    })}
                  </td>
                </tr>
              ))}
              {(!alumnos || alumnos.length === 0) && (
                <tr>
                  <td colSpan={4} className="px-5 py-8 text-center text-gray-600">
                    Sin inscripciones aún
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
