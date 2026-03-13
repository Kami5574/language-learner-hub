import { LogOut, User } from "lucide-react";
import PomodoroTimer from "@/components/PomodoroTimer";
import { useAuth } from "@/contexts/AuthContext";

export default function PomodoroMode() {
  const { user, userProfile, logout } = useAuth();

  return (
    <div className="min-h-screen flex flex-col items-center justify-center relative overflow-hidden">
      <div
        className="absolute inset-0 bg-cover bg-center"
        style={{
          backgroundImage: `url('https://images.unsplash.com/photo-1519389950473-47ba0277781c?w=1920&q=80')`,
          filter: "brightness(0.45) saturate(1.2)",
        }}
      />
      <div className="absolute inset-0 bg-gradient-to-br from-amber-950/80 via-orange-900/50 to-rose-950/80" />

      <div className="relative z-10 w-full max-w-sm mx-4">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <span className="text-xl">🍵</span>
            <span className="text-white/80 font-medium text-sm">Lofi Study</span>
          </div>
          {user && (
            <div className="flex items-center gap-2">
              <span className="text-white/40 text-xs flex items-center gap-1">
                <User size={11} />
                {user.email?.split("@")[0]}
              </span>
              <button onClick={logout} className="text-white/30 hover:text-white/60 transition-colors">
                <LogOut size={13} />
              </button>
            </div>
          )}
        </div>

        <div
          className="rounded-3xl p-8 border border-white/15 shadow-2xl"
          style={{ background: "rgba(255,255,255,0.08)", backdropFilter: "blur(24px)" }}
        >
          <PomodoroTimer />

          {userProfile && (
            <div className="mt-6 pt-5 border-t border-white/10 flex justify-around text-center">
              <div>
                <p className="text-2xl font-bold text-amber-300">{userProfile.pomodoroSessions || 0}</p>
                <p className="text-white/40 text-xs mt-0.5">Sessions</p>
              </div>
              <div className="w-px bg-white/10" />
              <div>
                <p className="text-2xl font-bold text-amber-300">{userProfile.wordsLearned || 0}</p>
                <p className="text-white/40 text-xs mt-0.5">Words</p>
              </div>
            </div>
          )}
        </div>

        <p className="text-center text-white/30 text-xs mt-6">
          Stay focused. Take breaks. Keep going. 🌿
        </p>
      </div>
    </div>
  );
}
