import { useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import AuthPage from "@/pages/AuthPage";
import PomodoroMode from "@/pages/PomodoroMode";
import StudyMode from "@/pages/StudyMode";

const queryClient = new QueryClient();

function AppContent() {
  const { user, loading } = useAuth();
  const [mode, setMode] = useState<"pomodoro" | "study">("pomodoro");

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "#1a0e06" }}>
        <div className="text-center">
          <div className="text-5xl mb-4 animate-pulse">🍵</div>
          <p className="text-amber-200/60 text-sm">Loading your study space...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <AuthPage />;
  }

  return (
    <div className="relative">
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50">
        <div
          className="flex rounded-2xl p-1 gap-1 border border-white/20 shadow-2xl"
          style={{ background: "rgba(20,10,5,0.8)", backdropFilter: "blur(20px)" }}
        >
          <button
            onClick={() => setMode("pomodoro")}
            className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
              mode === "pomodoro"
                ? "bg-amber-500/80 text-white"
                : "text-white/50 hover:text-white hover:bg-white/10"
            }`}
          >
            🍅 Pomodoro
          </button>
          <button
            onClick={() => setMode("study")}
            className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
              mode === "study"
                ? "bg-amber-500/80 text-white"
                : "text-white/50 hover:text-white hover:bg-white/10"
            }`}
          >
            📚 Study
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
        <AppContent />
      </AuthProvider>
    </QueryClientProvider>
  );
}
