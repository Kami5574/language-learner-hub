import { useState } from "react";
import { BookOpen, Headphones, Quote, Trophy, Upload, LogOut, User, Loader2, Bot, Gamepad2, Mic } from "lucide-react";
import VocabularySection from "@/components/VocabularySection";
import DailyQuote from "@/components/DailyQuote";
import PodcastSection from "@/components/PodcastSection";
import Leaderboard from "@/components/Leaderboard";
import ImportVocab from "@/components/ImportVocab";
import LearningAgent from "@/components/LearningAgent";
import PomodoroTimer from "@/components/PomodoroTimer";
import GamesSection from "@/components/GamesSection";
import PracticeMain from "@/components/practice/PracticeMain";
import { useAuth } from "@/contexts/AuthContext";

const TABS = [
  { id: "vocab", label: "Vocabulary", icon: BookOpen },
  { id: "quote", label: "Daily Quote", icon: Quote },
  { id: "podcast", label: "Podcast/Music", icon: Headphones },
  { id: "leaderboard", label: "Leaderboard", icon: Trophy },
  { id: "agent", label: "Learning Agent", icon: Bot },
  { id: "games", label: "Games", icon: Gamepad2 },
  { id: "lsr", label: "Practice", icon: Mic },
  { id: "import", label: "Import", icon: Upload },
];

export default function StudyMode() {
  const { user, userProfile, logout } = useAuth();
  const [activeTab, setActiveTab] = useState("vocab");
  const [hasActiveMusic, setHasActiveMusic] = useState(false);
  const [isImporting, setIsImporting] = useState(false);

  return (
    <div className="min-h-screen flex flex-col relative overflow-hidden">
      <div
        className="absolute inset-0 bg-cover bg-center"
        style={{
          backgroundImage: `url('https://images.unsplash.com/photo-1486312338219-ce68d2c6f44d?w=1920&q=80')`,
          filter: "brightness(0.5) saturate(1.3)",
        }}
      />
      <div className="absolute inset-0 bg-gradient-to-b from-amber-950/70 via-orange-950/60 to-rose-950/70" />

      <div className="relative z-10 flex flex-col min-h-screen">
        <header className="flex items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <span className="material-symbols-outlined text-amber-500/80" style={{ fontSize: "28px" }}>local_cafe</span>
            <span className="text-white font-bold text-lg">ZenLingo</span>
          </div>
          <div className="flex items-center gap-3">
            {user && (
              <div className="flex items-center gap-2 text-white/60 text-sm">
                <User size={14} />
                <span className="hidden sm:block">{user.email?.split("@")[0]}</span>
                {userProfile && (
                  <span className="text-amber-300">
                    · {userProfile.wordsLearned || 0}w / {userProfile.pomodoroSessions || 0}p
                  </span>
                )}
              </div>
            )}
            <button
              onClick={logout}
              className="text-white/40 hover:text-white/80 transition-colors"
            >
              <LogOut size={16} />
            </button>
          </div>
        </header>

        <div className="flex-1 flex flex-col lg:flex-row gap-6 px-4 sm:px-6 pb-6">
          <div className="w-full lg:w-72 xl:w-80 flex-shrink-0">
            <div
              className="rounded-3xl p-6 border border-white/15 h-full"
              style={{ background: "rgba(255,255,255,0.08)", backdropFilter: "blur(20px)" }}
            >
              <PomodoroTimer />
            </div>
          </div>

          <div className="flex-1 flex flex-col gap-4">
            <div
              className="rounded-2xl border border-white/15 overflow-x-auto"
              style={{ background: "rgba(255,255,255,0.06)", backdropFilter: "blur(12px)" }}
            >
              <div className="flex p-1.5 gap-1 min-w-max w-full">
                {TABS.map(({ id, label, icon: Icon }) => (
                  <button
                    key={id}
                    onClick={() => setActiveTab(id)}
                    className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all whitespace-nowrap ${id === "import" ? "ml-auto" : ""} ${
                      activeTab === id
                        ? "bg-amber-500/80 text-white shadow-sm"
                        : id === "import" && isImporting
                        ? "bg-amber-500/20 text-amber-300 border border-amber-500/30 shadow-[0_0_10px_rgba(245,158,11,0.3)] animate-pulse"
                        : id === "podcast" && hasActiveMusic
                        ? "bg-sky-500/20 text-sky-300 border border-sky-500/30 shadow-[0_0_10px_rgba(14,165,233,0.3)] animate-pulse"
                        : "text-white/60 hover:text-white hover:bg-white/10"
                    }`}
                  >
                    {id === "import" && isImporting ? (
                      <Loader2 size={15} className="animate-spin" />
                    ) : (
                      <Icon size={15} />
                    )}
                    {label.toLowerCase()}
                  </button>
                ))}
              </div>
            </div>

            <div
              className="rounded-3xl p-6 border border-white/15 flex-1 overflow-y-auto"
              style={{ background: "rgba(255,255,255,0.08)", backdropFilter: "blur(20px)" }}
            >
              {activeTab === "vocab" && <VocabularySection />}
              {activeTab === "quote" && <DailyQuote />}
              <div className={activeTab === "podcast" ? "block" : "hidden"}>
                <PodcastSection onMusicStateChange={setHasActiveMusic} />
              </div>
              {activeTab === "leaderboard" && <Leaderboard />}
              <div className={activeTab === "import" ? "block" : "hidden"}>
                <ImportVocab onImportingChange={setIsImporting} />
              </div>
              <div className={activeTab === "games" ? "h-full" : "hidden"}>
                <GamesSection />
              </div>
              <div className={activeTab === "lsr" ? "h-full w-full" : "hidden"}>
                <PracticeMain />
              </div>
              <div className={activeTab === "agent" ? "relative h-full w-full" : "hidden"}>
                <div className="absolute inset-0">
                  <LearningAgent />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
