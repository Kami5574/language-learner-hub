import { useEffect, useState } from "react";
import { Trophy } from "lucide-react";
import { getLeaderboard, LeaderboardEntry } from "@/lib/firebaseService";
import { useAuth } from "@/contexts/AuthContext";

const RANK_COLORS = ["text-yellow-300", "text-gray-300", "text-amber-600"];
const RANK_BG = ["bg-yellow-500/20 border-yellow-400/30", "bg-gray-500/20 border-gray-400/30", "bg-amber-600/20 border-amber-600/30"];

export default function Leaderboard() {
  const { userProfile } = useAuth();
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [sortBy, setSortBy] = useState<"words" | "pomodoro">("words");

  useEffect(() => {
    loadLeaderboard();
  }, []);

  const loadLeaderboard = async () => {
    setLoading(true);
    const data = await getLeaderboard();
    setEntries(data);
    setLoading(false);
  };

  const sorted = [...entries].sort((a, b) =>
    sortBy === "words" ? b.wordsLearned - a.wordsLearned : b.pomodoroSessions - a.pomodoroSessions
  ).map((e, i) => ({ ...e, rank: i + 1 }));

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="text-white/50 text-xs uppercase tracking-widest">🏆 Leaderboard</div>
        <div className="flex gap-1.5">
          <button
            onClick={() => setSortBy("words")}
            className={`px-3 py-1 rounded-full text-xs transition-all ${
              sortBy === "words" ? "bg-amber-500/80 text-white" : "bg-white/10 text-white/50 hover:bg-white/20"
            }`}
          >
            Words
          </button>
          <button
            onClick={() => setSortBy("pomodoro")}
            className={`px-3 py-1 rounded-full text-xs transition-all ${
              sortBy === "pomodoro" ? "bg-amber-500/80 text-white" : "bg-white/10 text-white/50 hover:bg-white/20"
            }`}
          >
            Sessions
          </button>
        </div>
      </div>

      {userProfile && (
        <div className="rounded-xl p-3 border border-amber-400/20 bg-amber-500/8">
          <p className="text-amber-200/80 text-xs">Your stats</p>
          <div className="flex gap-4 mt-1">
            <span className="text-white text-sm"><span className="font-bold">{userProfile.wordsLearned || 0}</span> words</span>
            <span className="text-white text-sm"><span className="font-bold">{userProfile.pomodoroSessions || 0}</span> sessions</span>
          </div>
        </div>
      )}

      {loading ? (
        <div className="space-y-2">
          {[1,2,3].map((i) => (
            <div key={i} className="h-14 rounded-xl bg-white/5 animate-pulse" />
          ))}
        </div>
      ) : sorted.length === 0 ? (
        <div className="text-center py-8 text-white/30 text-sm">
          <div className="text-3xl mb-2">🏆</div>
          No rankings yet. Start studying and complete Pomodoro sessions to appear here!
        </div>
      ) : (
        <div className="space-y-2">
          {sorted.map((entry) => (
            <div
              key={entry.rank}
              className={`rounded-xl p-3 border transition-all flex items-center gap-3 ${
                entry.rank <= 3 ? RANK_BG[entry.rank - 1] : "border-white/10 bg-white/5"
              }`}
            >
              <div className={`w-7 h-7 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0 ${
                entry.rank <= 3 ? RANK_COLORS[entry.rank - 1] : "text-white/50"
              }`}>
                {entry.rank <= 3 ? <Trophy size={14} /> : entry.rank}
              </div>
              <div className="w-8 h-8 rounded-full bg-amber-500/30 flex items-center justify-center text-amber-200 font-bold text-sm flex-shrink-0">
                {entry.avatar}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-white text-sm font-medium truncate">{entry.name}</p>
                <p className="text-white/40 text-xs">
                  {sortBy === "words" ? `${entry.wordsLearned} words` : `${entry.pomodoroSessions} sessions`}
                </p>
              </div>
              <div className="text-right">
                <p className={`text-sm font-bold ${entry.rank <= 3 ? RANK_COLORS[entry.rank - 1] : "text-white"}`}>
                  {sortBy === "words" ? entry.wordsLearned : entry.pomodoroSessions}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
