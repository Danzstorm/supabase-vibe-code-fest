import { createClient } from "@supabase/supabase-js";

const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

// Test 1: OR filter with claude + code
const { data: d1, error: e1 } = await sb
  .from("courses")
  .select("slug, name")
  .or("name.ilike.%claude%,description.ilike.%claude%,name.ilike.%code%,description.ilike.%code%")
  .eq("is_published", true)
  .limit(3);

console.log("OR filter result:", d1, e1);

// Test 2: Direct ilike on name
const { data: d2 } = await sb.from("courses").select("slug, name").ilike("name", "%claude%");
console.log("Direct ilike 'claude':", d2);

// Test 3: All courses
const { data: d3 } = await sb.from("courses").select("slug, name").order("price_usd");
console.log("All courses:", d3);
