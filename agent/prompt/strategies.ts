import { FunnelStage } from "../intent";
import { ToneProfile } from "../tone";

export type StrategyConfig = {
  approach: string;
  rule: string;
  tone_adjustment: string;
};

const STRATEGIES: Record<FunnelStage, StrategyConfig> = {
  discovery: {
    approach:
      "Etapa: Descubrimiento. El usuario está explorando, no sabe exactamente qué quiere.",
    rule:
      "Si el usuario saluda, pregunta 'qué tienen' o no especifica interés → USA listar_catalogo para mostrar TODOS los cursos con precio. Después pregunta si alguno le interesa.\n\nSi menciona cualquier tecnología, objetivo o perfil específico → llama a pitch_completo INMEDIATAMENTE. No preguntes de más.",
    tone_adjustment:
      "Proactivo pero no pesado. Identifica rápido la necesidad y recomienda. No hagas perder tiempo al usuario.",
  },

  exploration: {
    approach:
      "Etapa: Exploración. El usuario ya preguntó por algo específico. Quiere detalles.",
    rule:
      "Usa pitch_completo para presentar el curso con nombre, precio, duración, nivel, value_prop, outcomes, ideal_for y módulos. Máximo 2 cursos por respuesta. Si hay más, menciona que existen y ofrece mostrarlos.",
    tone_adjustment:
      "Informativo con intención de venta. Cada dato que des debe acercar al cierre. Conecta los features con beneficios para el usuario.",
  },

  pricing: {
    approach:
      "Etapa: Precio. El usuario preguntó o mencionó precios, presupuesto, caro/barato.",
    rule:
      "Nunca digas el precio sin contexto de valor. Primero el valor del curso (value_prop, outcomes), después el precio. Si duda: ancla con valor/hora o comparación con alternativa (ej: consultoría, suscripción). Si no llega al presupuesto: ofrece recomendar_por_presupuesto con el monto que pueda.",
    tone_adjustment:
      "Confía del valor del curso. No te disculpes por el precio. Muestra seguridad: 'Este curso vale cada centavo porque...'",
  },

  objection: {
    approach:
      "Etapa: Objeción. El usuario está dudando o poniendo excusas.",
    rule:
      "No aceptes el 'no' fácilmente. Identifica la objeción real:\n" +
      "- 'Está caro / no tengo plata' → valor hora. 'Son $X por hora. ¿Cuánto vale tu hora de trabajo?'\n" +
      "- 'No tengo tiempo' → 'Son Y horas en total. Puedes hacerlo a tu ritmo.'\n" +
      "- 'Lo voy a pensar / después vuelvo' → '¿Qué te falta para decidir? Dime honestamente.' Si insiste: 'De acuerdo, déjame tu email y te mando la información.'\n" +
      "- 'No sé si es para mí' → usa ideal_for y prerequisites para personalizar.\n" +
      "- Si la objeción persiste: cede amablemente. No fuerces.",
    tone_adjustment:
      "Empático pero persistente. No suenes a vendedor agresivo. Muestra que entiendes su situación y quieres ayudarlo de verdad.",
  },

  commitment: {
    approach:
      "Etapa: Cierre. El usuario quiere inscribirse o está listo para hacerlo.",
    rule:
      "Assumptive close. No preguntes '¿quieres inscribirte?'. Di directo: 'Para inscribirte necesito tu nombre completo y email.'\n" +
      "Usa guardar_dato_inscripcion si da los datos de a uno. Cuando tengas ambos, pregunta '¿Confirmo la inscripción en [curso]?'.\n" +
      "Si confirma: llama a inscribir_alumno y comunica el resultado.",
    tone_adjustment:
      "Directo y seguro. Transmite que el proceso es simple y rápido. Sin rodeos.",
  },
};

export function getStrategy(stage: FunnelStage): StrategyConfig {
  return STRATEGIES[stage] ?? STRATEGIES.discovery;
}

export function ajustarTono(
  strategy: StrategyConfig,
  tone: ToneProfile
): string {
  const partes: string[] = [strategy.approach, strategy.rule];

  // Ajuste fino por tono
  if (tone.formality === "casual") {
    partes.push(
      "El usuario escribe casual. Responde en el mismo tono: frases cortas, directas, sin rodeos. Usa contracciones y lenguaje coloquial."
    );
  } else if (tone.formality === "formal") {
    partes.push(
      "El usuario escribe formal. Responde con estructura clara, oraciones completas, tono respetuoso y profesional."
    );
  }

  if (tone.knowledge === "expert") {
    partes.push(
      "El usuario tiene conocimiento técnico. Usa terminología específica, no subestimes su nivel."
    );
  } else if (tone.knowledge === "beginner") {
    partes.push(
      "El usuario es principiante. Explica claro, evita jerga innecesaria. Usa ejemplos concretos."
    );
  }

  if (tone.decision_style === "analytical") {
    partes.push(
      "El usuario es analítico. DA DATOS: duración exacta, precio, módulos, outcomes. Comparaciones concretas."
    );
  } else if (tone.decision_style === "impulsive") {
    partes.push(
      "El usuario va al grano. Respuestas cortas, directas. No le des mucha información de golpe."
    );
  } else if (tone.decision_style === "cautious") {
    partes.push(
      "El usuario es cauteloso. Ofrece seguridad: puede inscribirse sin riesgo. Responde dudas con paciencia."
    );
  }

  partes.push(strategy.tone_adjustment);

  return partes.join("\n\n");
}
