import { createClient } from "@supabase/supabase-js";
import OpenAI from "openai";

const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
const oai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const query = process.argv[2] ?? "n8n";
const r = await oai.embeddings.create({ model: "text-embedding-3-small", input: query });
const { data, error } = await sb.rpc("match_courses", { query_embedding: r.data[0].embedding, match_count: 5 });
if (error) { console.error(error); process.exit(1); }
console.log(`Resultados para "${query}":`);
data.forEach(c => console.log(`  ${c.similarity.toFixed(3)} | ${c.name} | $${c.price_usd}`));
