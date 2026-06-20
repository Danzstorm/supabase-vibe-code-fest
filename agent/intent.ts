import { ChatOpenAI } from "@langchain/openai";

const llm = new ChatOpenAI({ model: "gpt-4o-mini", temperature: 0.2 });

export type FunnelStage =
  | "discovery"
  | "exploration"
  | "pricing"
  | "objection"
  | "commitment";

export type IntentResult = {
  stage: FunnelStage;
  confidence: "high" | "medium" | "low";
  topics: string[];
};

const DEFAULT_INTENT: IntentResult = {
  stage: "discovery",
  confidence: "medium",
  topics: [],
};

export async function clasificarIntencion(mensaje: string, historial: number = 0): Promise<IntentResult> {
  const r = await llm.invoke([
    {
      role: "system",
      content:
        "Clasificá la intención del usuario en este mensaje de chat de ventas de cursos.\n" +
        "Respondé SOLO JSON:\n" +
        '{\n  "stage": "discovery"|"exploration"|"pricing"|"objection"|"commitment",\n' +
        '  "confidence": "high"|"medium"|"low",\n' +
        '  "topics": ["tema1", "tema2"]\n}\n\n' +
        "Etapas:\n" +
        "- discovery: saludo, qué tienen, qué cursos ofrecen, presentación. SIN tecnología específica aún.\n" +
        "- exploration: preguntó por un curso/tecnología específica. n8n, databricks, claude, IA, etc. Quiere detalles.\n" +
        "- pricing: preguntó o mencionó precios, presupuesto, caro, barato, cuánto cuesta, económico, plata, dinero.\n" +
        "- objection: dijo lo voy a pensar, no sé, no estoy seguro, es caro, no tengo tiempo, después vuelvo, necesito pensarlo.\n" +
        "- commitment: quiere inscribirse, comprar, pagar, registrarse. Pidió link, nombre y email, darse de alta.\n\n" +
        "topics: extraé 1-3 temas clave del mensaje (tecnologías, conceptos, objetivos). Vacío si no hay.",
    },
    { role: "user", content: mensaje },
  ]);

  try {
    const parsed = JSON.parse(String(r.content));
    return {
      stage: parsed.stage ?? DEFAULT_INTENT.stage,
      confidence: parsed.confidence ?? DEFAULT_INTENT.confidence,
      topics: Array.isArray(parsed.topics) ? parsed.topics : [],
    };
  } catch {
    return DEFAULT_INTENT;
  }
}
