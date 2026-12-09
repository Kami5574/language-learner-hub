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
    const now = new Date();
    const todayUTC = `${now.getUTCFullYear()}-${now.getUTCMonth() + 1}-${now.getUTCDate()}`;
    
    const storedDate = localStorage.getItem("dailyQuoteDate");
    const storedQuoteStr = localStorage.getItem("dailyQuoteData");
    
    if (storedDate === todayUTC && storedQuoteStr) {
      try {
        setQuote(JSON.parse(storedQuoteStr));
        setLoading(false);
        return;
      } catch (e) {
        // Fallback if parse fails
      }
    }
    
    const randomQuote = dailyQuotes[Math.floor(Math.random() * dailyQuotes.length)];
    setQuote(randomQuote);
    localStorage.setItem("dailyQuoteDate", todayUTC);
    localStorage.setItem("dailyQuoteData", JSON.stringify(randomQuote));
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
      <div className="flex items-center gap-1.5 text-amber-300/60 text-xs uppercase tracking-widest mb-3">
        <span className="material-symbols-outlined text-[14px]">auto_awesome</span> Quote of the Day
      </div>
      <blockquote className="text-white font-medium text-base leading-relaxed">
        "{quote.en}"
      </blockquote>
      <p className="text-white/50 text-sm mt-2 italic">{quote.vi}</p>
      <p className="text-amber-200/30 text-[10px] mt-4 italic text-right">Daily quote resets everyday at 00:00 (UTC)</p>
    </div>
  );
}
