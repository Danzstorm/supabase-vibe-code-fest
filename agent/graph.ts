import { Annotation, END, MessagesAnnotation, StateGraph } from "@langchain/langgraph";
import { ChatOpenAI } from "@langchain/openai";
import { createReactAgent } from "@langchain/langgraph/prebuilt";
import { tools } from "./tools";
import { SYSTEM_PROMPT } from "./prompt";
import { esDelDominio, generarRedireccion } from "./guardrail";

// Estado extendido para guardar la bandera del guardrail
const AgentState = Annotation.Root({
  ...MessagesAnnotation.spec,
  _enTema: Annotation<boolean>({ default: () => true, reducer: (_, v) => v }),
});

const reactAgent = createReactAgent({
  llm: new ChatOpenAI({ model: "gpt-4o-mini", temperature: 0 }),
  tools,
  stateModifier: SYSTEM_PROMPT,
});

async function nodoGuardrail(state: typeof AgentState.State) {
  const ultimo = state.messages[state.messages.length - 1];
  const enTema = await esDelDominio(String(ultimo.content));
  return { _enTema: enTema };
}

async function nodoRedirige(state: typeof AgentState.State) {
  const ultimo = state.messages[state.messages.length - 1];
  const respuesta = await generarRedireccion(String(ultimo.content));
  return { messages: [{ role: "assistant", content: respuesta }] };
}

async function nodoAgente(state: typeof AgentState.State) {
  return await reactAgent.invoke(state);
}

const grafo = new StateGraph(AgentState)
  .addNode("guardrail", nodoGuardrail)
  .addNode("redirige", nodoRedirige)
  .addNode("agente", nodoAgente)
  .addEdge("__start__", "guardrail")
  .addConditionalEdges("guardrail", (s) => (s._enTema ? "agente" : "redirige"))
  .addEdge("redirige", END)
  .addEdge("agente", END);

export const agent = grafo.compile();
