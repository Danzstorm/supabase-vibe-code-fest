import { Annotation, END, MessagesAnnotation, StateGraph } from "@langchain/langgraph";
import { SystemMessage } from "@langchain/core/messages";
import { ChatOpenAI } from "@langchain/openai";
import { createReactAgent } from "@langchain/langgraph/prebuilt";
import * as agentTools from "./tools/index";
import { buildSystemPrompt } from "./prompt/builder";
import { esDelDominio, generarRedireccion } from "./guardrail";
import { analizarTono, ToneProfile } from "./tone";
import { clasificarIntencion, FunnelStage } from "./intent";

const tools = Object.values(agentTools);

const AgentState = Annotation.Root({
  ...MessagesAnnotation.spec,
  _enTema: Annotation<boolean>({ default: () => true, reducer: (_, v) => v }),
  _tone: Annotation<ToneProfile>({
    default: () => ({
      formality: "neutral",
      knowledge: "intermediate",
      decision_style: "analytical",
      summary: "tono neutral",
    }),
    reducer: (_, v) => v,
  }),
  _stage: Annotation<FunnelStage>({
    default: () => "discovery",
    reducer: (_, v) => v,
  }),
  _mensajesTono: Annotation<number>({
    default: () => 0,
    reducer: (prev) => prev + 1,
  }),
});

const reactAgent = createReactAgent({
  llm: new ChatOpenAI({ model: "gpt-4o-mini", temperature: 0.35 }),
  tools,
});

async function nodoGuardrail(state: typeof AgentState.State) {
  if (state.messages.length > 1) return { _enTema: true };
  const ultimo = state.messages[state.messages.length - 1];
  const enTema = await esDelDominio(String(ultimo.content));
  return { _enTema: enTema };
}

async function nodoRedirige(state: typeof AgentState.State) {
  const ultimo = state.messages[state.messages.length - 1];
  const respuesta = await generarRedireccion(String(ultimo.content));
  return { messages: [{ role: "assistant", content: respuesta }] };
}

async function nodoTone(state: typeof AgentState.State) {
  if (state._mensajesTono % 5 !== 0) return {};
  const mensajesUsuario = state.messages
    .filter((m) => m._getType() === "human")
    .map((m) => String(m.content));
  const tone = await analizarTono(mensajesUsuario.slice(-2));
  return { _tone: tone, _mensajesTono: 0 };
}

async function nodoIntent(state: typeof AgentState.State) {
  const ultimo = state.messages[state.messages.length - 1];
  const intent = await clasificarIntencion(String(ultimo.content), state.messages.length);
  return { _stage: intent.stage };
}

async function nodoAgent(state: typeof AgentState.State) {
  const systemPrompt = buildSystemPrompt(state._stage, state._tone);
  const messagesConSistema = [
    new SystemMessage({ content: systemPrompt }),
    ...state.messages,
  ];
  return await reactAgent.invoke({ messages: messagesConSistema });
}

const grafo = new StateGraph(AgentState)
  .addNode("guardrail", nodoGuardrail)
  .addNode("redirige", nodoRedirige)
  .addNode("tone", nodoTone)
  .addNode("intent", nodoIntent)
  .addNode("agent", nodoAgent)
  .addEdge("__start__", "guardrail")
  .addConditionalEdges("guardrail", (s) => (s._enTema ? "tone" : "redirige"))
  .addEdge("tone", "intent")
  .addEdge("intent", "agent")
  .addEdge("redirige", END)
  .addEdge("agent", END);

export const agent = grafo.compile();
