"use client";

import { use, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function ComprarPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params); // React 19 — unwrap Promise sin useState hack
  const router = useRouter();
  const [nombre, setNombre] = useState("");
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/enroll-student`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY}`,
          },
          body: JSON.stringify({ email, nombre, course_slug: slug }),
        }
      );

      const data = await res.json();
      if (!res.ok || data.error) {
        setError(data.error ?? "Error al procesar la inscripción");
      } else {
        router.push(`/cursos/${slug}/gracias`);
      }
    } catch {
      setError("Error de conexión. Intenta de nuevo.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-md mx-auto px-6 py-16">
      <Link href={`/cursos/${slug}`} className="text-gray-500 hover:text-gray-300 text-sm mb-8 inline-block">
        ← Volver al curso
      </Link>

      <h1 className="text-2xl font-bold text-white mb-2">Inscribirme al curso</h1>
      <p className="text-gray-400 text-sm mb-8">
        Inscripción demo — sin cobro real. Los datos se guardan en Supabase.
      </p>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label className="block text-sm text-gray-400 mb-1">Nombre completo</label>
          <input
            type="text"
            required
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            className="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-3 text-white placeholder-gray-600 focus:outline-none focus:border-orange-500 transition-colors"
            placeholder="Ana Torres"
          />
        </div>
        <div>
          <label className="block text-sm text-gray-400 mb-1">Email</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-3 text-white placeholder-gray-600 focus:outline-none focus:border-orange-500 transition-colors"
            placeholder="ana@correo.com"
          />
        </div>

        {error && (
          <div className="bg-red-950 border border-red-800 rounded-lg px-4 py-3 text-red-300 text-sm">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-orange-500 hover:bg-orange-400 disabled:bg-gray-700 disabled:text-gray-500 text-white font-semibold py-3 rounded-lg transition-colors"
        >
          {loading ? "Procesando..." : "Completar inscripción (demo)"}
        </button>
      </form>
    </div>
  );
}
