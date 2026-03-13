import { useEffect, useState } from "react";
import { dailyQuotes } from "@/lib/mockData";

export default function DailyQuote() {
  const [quote, setQuote] = useState({ en: "", vi: "" });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadQuote();
  }, []);

  const loadQuote = async () => {
    setLoading(true);
    const dayIndex = new Date().getDay();
    const localQuote = dailyQuotes[dayIndex % dailyQuotes.length];

    try {
      const res = await fetch("https://api.quotable.io/random?tags=inspirational,wisdom&maxLength=120");
      if (res.ok) {
        const data = await res.json();
        setQuote({ en: data.content, vi: localQuote.vi });
        setLoading(false);
        return;
      }
    } catch {}

    setQuote(localQuote);
    setLoading(false);
  };

  if (loading) {
    return (
      <div className="rounded-2xl p-5 border border-white/10 bg-white/5 animate-pulse">
        <div className="h-4 bg-white/10 rounded w-3/4 mb-2"></div>
        <div className="h-3 bg-white/10 rounded w-1/2"></div>
      </div>
    );
  }

  return (
    <div className="rounded-2xl p-5 border border-amber-400/20" style={{ background: "rgba(251,191,36,0.06)" }}>
      <div className="text-amber-300/60 text-xs uppercase tracking-widest mb-3">✨ Quote of the Day</div>
      <blockquote className="text-white font-medium text-base leading-relaxed">
        "{quote.en}"
      </blockquote>
      <p className="text-white/50 text-sm mt-2 italic">{quote.vi}</p>
    </div>
  );
}
