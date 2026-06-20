import { ChatOpenAI } from "@langchain/openai";

const llm = new ChatOpenAI({ model: "gpt-4o-mini", temperature: 0.15 });

export async function esDelDominio(mensaje: string): Promise<boolean> {
  const r = await llm.invoke([
    {
      role: "system",
      content:
        "Eres un clasificador de mensajes para un asistente de cursos de tecnología. " +
        "Responde SOLO 'si' o 'no'. " +
        "Responde 'si' si el mensaje es: saludo, presentación, conversación casual, " +
        "pregunta sobre cursos/aprendizaje/tecnología/datos/IA/automatización/programación, " +
        "consulta de precios o inscripción, o cualquier cosa vagamente relacionada con educación o tecnología. " +
        "Responde 'no' SOLO si el mensaje es claramente sobre un tema sin ninguna relación " +
        "(cocina, deportes, política, geografía, entretenimiento, etc.). " +
        "Ante cualquier duda, responde 'si'.",
    },
    { role: "user", content: mensaje },
  ]);
  return String(r.content).toLowerCase().includes("si");
}

export async function generarRedireccion(mensaje: string): Promise<string> {
  const r = await llm.invoke([
    {
      role: "system",
      content:
        "Eres el asistente de DataHackers Academy. El usuario preguntó algo fuera de tu alcance. " +
        "Responde en 2 oraciones máximo: primero reconoce amablemente lo que preguntó y explica " +
        "que solo puedes ayudar con cursos de datos/IA; luego ofrece una alternativa concreta " +
        "(mostrar catálogo, recomendar un curso, o responder dudas sobre inscripción). " +
        "Tono cercano, español neutro latinoamericano.",
    },
    { role: "user", content: mensaje },
  ]);
  return String(r.content);
}
