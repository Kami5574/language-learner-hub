import { useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { TimerProvider } from "@/contexts/TimerContext";
import { SpotifyProvider } from "@/contexts/SpotifyContext";
import AuthPage from "@/pages/AuthPage";
import PomodoroMode from "@/pages/PomodoroMode";
import StudyMode from "@/pages/StudyMode";
import DynamicIsland from "@/components/DynamicIsland";
import NotificationManager from "@/components/NotificationManager";

const queryClient = new QueryClient();

function AppContent() {
  const { user, loading } = useAuth();
  const [mode, setMode] = useState<"pomodoro" | "study">("pomodoro");

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "#1a0e06" }}>
        <div className="text-center">
          <div className="mb-4 animate-pulse flex justify-center">
            <span className="material-symbols-outlined text-amber-500/80" style={{ fontSize: "48px" }}>local_cafe</span>
          </div>
          <p className="text-amber-200/60 text-sm">hold on, im doing my best for ur study space. wait a moment, it will be ready soon</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <AuthPage />;
  }

  return (
    <div className="relative">
      <DynamicIsland />
      <NotificationManager />
      
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50">
        <div
          className="flex rounded-2xl p-1 gap-1 border border-white/20 shadow-2xl"
          style={{ background: "rgba(20,10,5,0.8)", backdropFilter: "blur(20px)" }}
        >
          <button
            onClick={() => setMode("pomodoro")}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all ${mode === "pomodoro"
              ? "bg-amber-500/80 text-white"
              : "text-white/50 hover:text-white hover:bg-white/10"
              }`}
          >
            <span className="material-symbols-outlined text-[18px]">timer</span> pomodoro
          </button>
          <button
            onClick={() => setMode("study")}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all ${mode === "study"
              ? "bg-amber-500/80 text-white"
              : "text-white/50 hover:text-white hover:bg-white/10"
              }`}
          >
            <span className="material-symbols-outlined text-[18px]">menu_book</span> study
          </button>
        </div>
      </div>

      {mode === "pomodoro" ? <PomodoroMode /> : <StudyMode />}
    </div>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <SpotifyProvider>
          <TimerProvider>
            <div className="min-h-screen text-white dark:bg-[#0f0e0c] bg-[#1a1814] font-sans relative">
              <div className="pointer-events-none fixed inset-0 z-0 bg-noise opacity-[0.03]"></div>
              <div className="pointer-events-none fixed inset-0 z-0 bg-[radial-gradient(circle_at_50%_0%,rgba(180,83,9,0.1),transparent_50%)]"></div>
              <AppContent />
            </div>
          </TimerProvider>
        </SpotifyProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}
