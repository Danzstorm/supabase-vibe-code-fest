import { createClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (req.method !== "POST") {
    return new Response("Method not allowed", { status: 405, headers: corsHeaders });
  }

  const { email, nombre, course_slug } = await req.json();
  if (!email || !nombre || !course_slug) {
    return new Response(
      JSON.stringify({ error: "Faltan datos: email, nombre y course_slug son requeridos" }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  // service_role injected by Supabase runtime — bypasea RLS
  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
  );

  // 1) Buscar curso por slug
  const { data: course, error: e1 } = await supabase
    .from("courses")
    .select("id, name, price_usd")
    .eq("slug", course_slug)
    .eq("is_published", true)
    .single();

  if (e1 || !course) {
    return new Response(
      JSON.stringify({ error: `Curso "${course_slug}" no encontrado` }),
      { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  // 2) Crear o recuperar alumno (upsert por email)
  const { data: student, error: e2 } = await supabase
    .from("students")
    .upsert({ email, full_name: nombre }, { onConflict: "email" })
    .select("id")
    .single();

  if (e2 || !student) {
    return new Response(
      JSON.stringify({ error: e2?.message ?? "Error al crear alumno" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  // 3) Inscribir
  const { error: e3 } = await supabase.from("enrollments").insert({
    student_id: student.id,
    course_id: course.id,
    price_paid: course.price_usd,
  });

  if (e3) {
    const msg = e3.code === "23505"
      ? `${nombre} ya está inscrito en ${course.name}`
      : e3.message;
    return new Response(
      JSON.stringify({ error: msg }),
      { status: 409, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  // 4) Registrar pago simulado
  await supabase.from("payments").insert({
    enrollment_id: (
      await supabase
        .from("enrollments")
        .select("id")
        .eq("student_id", student.id)
        .eq("course_id", course.id)
        .single()
    ).data!.id,
    amount_usd: course.price_usd,
    status: "paid",
    provider: "demo",
  });

  return new Response(
    JSON.stringify({
      ok: true,
      mensaje: `¡${nombre} inscrito en ${course.name}! (${course.price_usd} USD)`,
    }),
    { headers: { ...corsHeaders, "Content-Type": "application/json" } }
  );
});
