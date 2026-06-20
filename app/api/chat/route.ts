import { NextRequest } from "next/server";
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
    return new Response(
      `data: ${JSON.stringify({ type: "error", content: "message requerido" })}\n\n`,
      {
        status: 200,
        headers: { "Content-Type": "text/event-stream", "Cache-Control": "no-cache" },
      }
    );
  }

  const recentHistory = history.slice(-10);
  const messages = [
    ...recentHistory.map((m) =>
      m.role === "user" ? new HumanMessage(m.content) : new AIMessage(m.content)
    ),
    new HumanMessage(message),
  ];

  const stream = new ReadableStream({
    async start(controller) {
      const encoder = new TextEncoder();
      const send = (data: object) => {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));
      };

      try {
        send({ type: "status", content: "Analizando consulta..." });

        const streamResult = await agent.stream(
          { messages },
          { streamMode: "values" }
        );

        let contentSent = false;
        for await (const snapshot of streamResult) {
          const msgs = snapshot.messages;
          if (!msgs || msgs.length === 0) continue;

          const last = msgs[msgs.length - 1];

          if (!last || typeof last !== "object") continue;

          const msg = last as unknown as { _getType?: () => string; content?: unknown };
          const isAi = msg._getType ? msg._getType() === "ai" : "content" in msg;

          if (isAi && msg.content) {
            const raw = msg.content;
            const text = typeof raw === "string"
              ? raw
              : JSON.stringify(raw);

            if (text.trim() && text !== "[]" && text !== "{}") {
              send({ type: "token", content: text });
              contentSent = true;
            }
          }

          if (!("_enTema" in snapshot)) continue;
          if (snapshot._enTema === false && !contentSent) {
            send({ type: "token", content: "...permíteme redirigirte." });
            contentSent = true;
          }
        }

        if (!contentSent) {
          send({ type: "token", content: "Disculpa, no pude procesar tu consulta. ¿Podrías reformularla?" });
        }

        send({ type: "done" });
      } catch (err) {
        console.error("Agent stream error:", err);
        send({ type: "error", content: "Error al procesar tu mensaje. Intenta de nuevo." });
      } finally {
        try { controller.close(); } catch {}
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}
