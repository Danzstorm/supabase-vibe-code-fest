import { ChatOpenAI } from "@langchain/openai";

const llm = new ChatOpenAI({ model: "gpt-4o-mini", temperature: 0.2 });

export type ToneProfile = {
  formality: "formal" | "neutral" | "casual";
  knowledge: "expert" | "intermediate" | "beginner";
  decision_style: "analytical" | "impulsive" | "cautious";
  summary: string;
};

const DEFAULT_TONE: ToneProfile = {
  formality: "neutral",
  knowledge: "intermediate",
  decision_style: "analytical",
  summary: "tono neutral, conocimiento intermedio",
};

export async function analizarTono(mensajes: string[]): Promise<ToneProfile> {
  if (mensajes.length === 0) return DEFAULT_TONE;

  const historial = mensajes.slice(-2).join("\n---\n");

  const r = await llm.invoke([
    {
      role: "system",
      content:
        "Analiza el tono del usuario en estos mensajes. Responde SOLO JSON sin explicación:\n" +
        '{\n  "formality": "formal"|"neutral"|"casual",\n  "knowledge": "expert"|"intermediate"|"beginner",\n' +
        '  "decision_style": "analytical"|"impulsive"|"cautious",\n' +
        '  "summary": "descripción breve en 5-10 palabras"\n}\n\n' +
        "formal: escribe completo, sin abreviaturas, estructurado.\n" +
        "casual: abrevia, usa slang, frases cortas.\n" +
        "expert: usa jerga técnica, específico.\n" +
        "beginner: preguntas generales, pide explicaciones.\n" +
        "analytical: hace preguntas comparativas, pide detalles.\n" +
        "impulsive: decisiones rápidas, frases cortas, va al grano.\n" +
        "cautious: duda, pregunta varias veces, pide confirmación.",
    },
    { role: "user", content: historial },
  ]);

  try {
    const parsed = JSON.parse(String(r.content));
    return {
      formality: parsed.formality ?? DEFAULT_TONE.formality,
      knowledge: parsed.knowledge ?? DEFAULT_TONE.knowledge,
      decision_style: parsed.decision_style ?? DEFAULT_TONE.decision_style,
      summary: parsed.summary ?? DEFAULT_TONE.summary,
    };
  } catch {
    return DEFAULT_TONE;
  }
}
