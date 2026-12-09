import { useEffect, useState } from "react";
import { Trophy, Flame } from "lucide-react";
import { getLeaderboard, LeaderboardEntry } from "@/lib/firebaseService";
import { useAuth } from "@/contexts/AuthContext";

const RANK_COLORS = ["text-yellow-300", "text-gray-300", "text-amber-600"];
const RANK_BG = ["bg-yellow-500/20 border-yellow-400/30", "bg-gray-500/20 border-gray-400/30", "bg-amber-600/20 border-amber-600/30"];

export default function Leaderboard() {
  const { userProfile } = useAuth();
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadLeaderboard();
  }, []);

  const loadLeaderboard = async () => {
    setLoading(true);
    const data = await getLeaderboard();
    // Since Firebase sorts by Score descending natively, we don't need frontend sort logic.
    setEntries(data);
    setLoading(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="text-white/50 text-xs uppercase tracking-widest flex items-center gap-1.5">
          <Trophy size={14} className="text-amber-400" />
          Leaderboard
        </div>
        <div className="text-amber-200/50 text-[10px] italic bg-amber-500/10 px-2 py-1 rounded-full">
          Score = Words + Sessions
        </div>
      </div>

      {userProfile && (
        <div className="rounded-xl p-3 border border-amber-400/20 bg-amber-500/8 flex items-center justify-between">
          <div>
            <p className="text-amber-200/80 text-xs mb-1">Your Progress</p>
            <div className="flex gap-3 text-white/70 text-xs">
              <span><b>{userProfile.wordsLearned || 0}</b> words</span>
              <span><b>{userProfile.pomodoroSessions || 0}</b> sessions</span>
            </div>
          </div>
          <div className="text-right">
            <p className="text-amber-400 text-xl font-bold">
              {userProfile.score || 0} <span className="text-[10px] font-normal text-amber-400/60 uppercase">pts</span>
            </p>
          </div>
        </div>
      )}

      {loading ? (
        <div className="space-y-2">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-14 rounded-xl bg-white/5 animate-pulse" />
          ))}
        </div>
      ) : entries.length === 0 ? (
        <div className="text-center py-8 text-white/30 text-sm">
          <div className="text-3xl mb-2">🏆</div>
          No rankings yet. Keep learning!
        </div>
      ) : (
        <div className="space-y-2">
          {entries.map((entry) => (
            <div
              key={entry.rank}
              className={`rounded-xl p-3 border transition-all flex items-center gap-3 ${
                entry.rank <= 3 ? RANK_BG[entry.rank - 1] : "border-white/10 bg-white/5 hover:bg-white/10"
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
                <p className="text-white/40 text-[10px] mt-0.5">
                  {entry.wordsLearned} words · {entry.pomodoroSessions} sessions
                </p>
              </div>
              <div className="text-right flex items-center gap-1">
               <Flame size={14} className={entry.rank <= 3 ? "text-amber-400" : "text-white/30"} />
                <p className={`text-base font-bold ${entry.rank <= 3 ? RANK_COLORS[entry.rank - 1] : "text-white"}`}>
                  {entry.score}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
