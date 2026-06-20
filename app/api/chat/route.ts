import { NextRequest, NextResponse } from "next/server";
import { HumanMessage, AIMessage } from "@langchain/core/messages";
import { agent } from "@/agent/graph";

export const runtime = "nodejs";

type HistoryItem = { role: "user" | "assistant"; content: string };

export async function POST(req: NextRequest) {
  const { message, history = [] } = await req.json() as {
    message: string;
    history?: HistoryItem[];
  };

  if (!message) {
    return NextResponse.json({ error: "message requerido" }, { status: 400 });
  }

  // Últimos 10 mensajes del historial para no explotar el contexto
  const recentHistory = history.slice(-10);

  const messages = [
    ...recentHistory.map((m) =>
      m.role === "user" ? new HumanMessage(m.content) : new AIMessage(m.content)
    ),
    new HumanMessage(message),
  ];

  const result = await agent.invoke({ messages });
  const last = result.messages[result.messages.length - 1];
  return NextResponse.json({ reply: last.content });
}
