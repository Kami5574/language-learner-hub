import { useState, useRef, useEffect } from "react";
import { Send, Bot, User, Loader2 } from "lucide-react";

interface Message {
  role: "user" | "assistant" | "system";
  content: string;
}

const API_KEY = "AIzaSyBg96reMdqssYZlANX0gmEBKSm7TyWuqOo";

let lastAgentRequestTime = 0;

export default function LearningAgent() {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "system",
      content: "you are a friendly, encouraging english learning assistant for zenlingo. keep answers concise, helpful, and match the relaxed vibe. use lowercase text primarily and emojis sparsely to match the user's preference for lowercase lofi aesthetics.",
    },
    { role: "assistant", content: "hi there! need help with any vocabulary or grammar rules while you upload your sets?" },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || loading) return;
    
    const userMsg: Message = { role: "user", content: input.trim() };
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setInput("");
    setLoading(true);

    try {
      const now = Date.now();
      const timeSinceLastRequest = now - lastAgentRequestTime;
      if (timeSinceLastRequest < 2000) {
        await new Promise(resolve => setTimeout(resolve, 2000 - timeSinceLastRequest));
      }
      lastAgentRequestTime = Date.now();

      const systemMessage = newMessages.find(m => m.role === "system");
      const chatHistory = newMessages.filter(m => m.role !== "system").map(m => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.content }]
      }));

      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${API_KEY}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          systemInstruction: systemMessage ? { parts: [{ text: systemMessage.content }] } : undefined,
          contents: chatHistory,
          generationConfig: {
            temperature: 0.7,
          }
        }),
      });

      if (!res.ok) {
        if (res.status === 429) throw new Error("rate_limit");
        throw new Error("failed to fetch response from agent");
      }

      const data = await res.json();
      const reply = data.candidates[0].content.parts[0].text;
      setMessages((prev) => [...prev, { role: "assistant", content: reply }]);
    } catch (err: any) {
      let errorMsg = "oops, i had a little trouble thinking. could you try asking again?";
      if (err.message === "rate_limit") {
        errorMsg = "it looks like the gemini api key has hit a rate limit or run out of quota (error 429). please check your google cloud billing dashboard.";
      }
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: errorMsg },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const displayMessages = messages.filter((m) => m.role !== "system");

  return (
    <div className="flex flex-col h-full rounded-2xl border border-amber-500/20 bg-white/5 overflow-hidden">
      <div className="flex items-center gap-2 px-4 py-3 border-b border-white/10 bg-amber-900/20">
        <span className="material-symbols-outlined text-amber-400 text-[18px]">smart_toy</span>
        <span className="text-amber-200/80 text-sm font-medium uppercase tracking-widest">Learning Agent</span>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {displayMessages.map((msg, i) => (
          <div key={i} className={`flex gap-3 ${msg.role === "user" ? "flex-row-reverse" : "flex-row"}`}>
            <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${msg.role === "user" ? "bg-amber-600/30 text-amber-200" : "bg-white/10 text-white/60"}`}>
              {msg.role === "user" ? <User size={14} /> : <Bot size={14} />}
            </div>
            <div className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm ${msg.role === "user" ? "bg-amber-500/20 text-white rounded-tr-sm" : "bg-white/10 text-white/90 rounded-tl-sm"}`}>
              {msg.content}
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex gap-3 flex-row">
            <div className="flex-shrink-0 w-8 h-8 rounded-full bg-white/10 text-white/60 flex items-center justify-center">
              <Bot size={14} />
            </div>
            <div className="max-w-[75%] rounded-2xl px-4 py-2.5 bg-white/10 text-white/50 text-sm rounded-tl-sm flex items-center">
              <Loader2 size={14} className="animate-spin mr-2" /> typing...
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      <div className="p-3 border-t border-white/10 bg-black/20">
        <div className="relative">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="ask agent anything..."
            className="w-full bg-white/10 border border-white/10 rounded-xl pl-4 pr-12 py-3 text-sm text-white placeholder-white/30 focus:outline-none focus:border-amber-500/40 resize-none overflow-hidden"
            rows={1}
            style={{ minHeight: "44px" }}
          />
          <button
            onClick={handleSend}
            disabled={!input.trim() || loading}
            className="absolute right-2 bottom-2 p-1.5 rounded-lg bg-amber-500/80 text-white hover:bg-amber-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
          >
            <Send size={15} />
          </button>
        </div>
      </div>
    </div>
  );
}
