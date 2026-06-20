"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { PaperPlaneRight } from "@phosphor-icons/react";

type Message = { role: "user" | "assistant"; content: string };

function renderMarkdown(text: string) {
  const lines = text.split("\n");
  return lines.map((line, i) => {
    if (!line.trim()) return <br key={i} />;

    let html = line
      .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
      .replace(/\*(.+?)\*/g, "<em>$1</em>");

    if (/^[→\-*]\s/.test(html)) {
      return (
        <div key={i} className="flex gap-2 text-gray-200 text-sm ml-2">
          <span className="text-orange-400 shrink-0">•</span>
          <span dangerouslySetInnerHTML={{ __html: html.replace(/^[→\-*]\s/, "") }} />
        </div>
      );
    }

    return (
      <div key={i} className="text-sm leading-relaxed" dangerouslySetInnerHTML={{ __html: html }} />
    );
  });
}

function ChatMessage({ msg, index }: { msg: Message; index: number }) {
  const isUser = msg.role === "user";
  return (
    <div
      className={`flex ${isUser ? "justify-end" : "justify-start"}`}
      style={{ animationDelay: `${index * 50}ms` }}
    >
      <div
        className={`max-w-[85%] rounded-2xl px-4 py-3 ${
          isUser
            ? "bg-orange-500 text-white rounded-br-sm"
            : "bg-gray-800 text-gray-200 rounded-bl-sm"
        }`}
      >
        {isUser ? (
          <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
        ) : (
          <div className="prose prose-invert prose-sm max-w-none">
            {renderMarkdown(msg.content)}
          </div>
        )}
      </div>
    </div>
  );
}

function TypingIndicator() {
  return (
    <div className="flex justify-start">
      <div className="bg-gray-800 rounded-2xl rounded-bl-sm px-4 py-3 flex gap-1.5">
        <span className="w-2 h-2 bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
        <span className="w-2 h-2 bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
        <span className="w-2 h-2 bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
      </div>
    </div>
  );
}

export default function ChatPage() {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      content:
        "Hola! Soy el asesor de **DataHackers Academy**.\n\nDime qué quieres lograr, qué tecnología te interesa o si quieres ver todos los cursos disponibles.",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [streamingContent, setStreamingContent] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, streamingContent]);

  const send = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      const text = input.trim();
      if (!text || loading) return;

      setMessages((prev) => [...prev, { role: "user", content: text }]);
      setInput("");
      setLoading(true);
      setStreamingContent("");
      let lastContent = "";

      try {
        const history = messages.map((m) => ({
          role: m.role,
          content: m.content,
        }));

        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message: text, history }),
        });

        if (!res.body) {
          setMessages((prev) => [
            ...prev,
            { role: "assistant", content: "Error de conexión. Intenta de nuevo." },
          ]);
          return;
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const events = buffer.split("\n\n");
          buffer = events.pop() ?? "";

          for (const event of events) {
            const dataLine = event.trim();
            if (!dataLine.startsWith("data: ")) continue;

            try {
              const data = JSON.parse(dataLine.slice(6));
              switch (data.type) {
                case "status":
                  setStreamingContent(`_${data.content}_`);
                  break;
                case "token":
                  lastContent = data.content;
                  setStreamingContent(data.content);
                  break;
                case "done":
                  if (lastContent) {
                    setMessages((prev) => [
                      ...prev,
                      { role: "assistant", content: lastContent },
                    ]);
                    lastContent = "";
                  }
                  setStreamingContent("");
                  break;
                case "error":
                  setMessages((prev) => [
                    ...prev,
                    { role: "assistant", content: data.content },
                  ]);
                  setStreamingContent("");
                  break;
              }
            } catch {
              // ignore
            }
          }
        }

        if (lastContent) {
          setMessages((prev) => [
            ...prev,
            { role: "assistant", content: lastContent },
          ]);
        }
      } catch {
        setMessages((prev) => [
          ...prev,
          { role: "assistant", content: "Error de conexión. Intenta de nuevo." },
        ]);
      } finally {
        setLoading(false);
        setStreamingContent("");
      }
    },
    [input, loading, messages]
  );

  return (
    <div className="max-w-2xl mx-auto px-4 py-6 flex flex-col min-h-[100dvh]">
      <div className="shrink-0 mb-4">
        <h1 className="text-xl font-bold text-white">Asistente DataHackers</h1>
        <p className="text-gray-500 text-sm mt-0.5">
          Asesoría personalizada para encontrar el curso ideal
        </p>
      </div>

      <div className="flex-1 overflow-y-auto space-y-4 mb-4 pr-1 scroll-smooth">
        {messages.map((m, i) => (
          <div key={i} className="animate-fade-in">
            <ChatMessage msg={m} index={i} />
          </div>
        ))}

        {streamingContent && (
          <div className="flex justify-start animate-fade-in">
            <div className="bg-gray-800 rounded-2xl rounded-bl-sm px-4 py-3 text-gray-200 text-sm max-w-[85%]">
              {streamingContent.startsWith("_") && streamingContent.endsWith("_") ? (
                <span className="text-gray-400 italic">
                  {streamingContent.slice(1, -1)}
                  <span className="animate-pulse">...</span>
                </span>
              ) : (
                <div className="prose prose-invert prose-sm max-w-none">
                  {renderMarkdown(streamingContent)}
                  <span className="inline-block w-1.5 h-4 bg-orange-400 ml-0.5 animate-pulse align-text-bottom" />
                </div>
              )}
            </div>
          </div>
        )}

        {loading && !streamingContent && <TypingIndicator />}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={send} className="flex gap-3 shrink-0 pb-4">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ej: quiero aprender automatización..."
          disabled={loading}
          className="flex-1 bg-gray-900 border border-gray-700 rounded-xl px-4 py-3 text-white placeholder-gray-600 focus:outline-none focus:border-orange-500 transition-colors disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="bg-orange-500 hover:bg-orange-400 disabled:bg-gray-700 disabled:text-gray-500 text-white font-semibold px-5 py-3 rounded-xl transition-all active:scale-[0.97] shrink-0 flex items-center justify-center"
        >
          {loading ? (
            <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          ) : (
            <PaperPlaneRight className="w-5 h-5" weight="bold" />
          )}
        </button>
      </form>
    </div>
  );
}
