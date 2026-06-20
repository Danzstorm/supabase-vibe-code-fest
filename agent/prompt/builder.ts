import { CATALOGO } from "./catalog";
import { BASE_RULES } from "./base";
import { getStrategy, ajustarTono } from "./strategies";
import { FunnelStage } from "../intent";
import { ToneProfile } from "../tone";

export function buildSystemPrompt(
  stage: FunnelStage,
  tone: ToneProfile
): string {
  const strategy = getStrategy(stage);
  const tonoAjustado = ajustarTono(strategy, tone);

  return [
    CATALOGO,
    "",
    "---",
    "",
    `Eres el Asesor de Ventas de DataHackers Academy. Tu MISIÓN es vender cursos.`,
    "",
    tonoAjustado,
    "",
    BASE_RULES,
  ].join("\n");
}
