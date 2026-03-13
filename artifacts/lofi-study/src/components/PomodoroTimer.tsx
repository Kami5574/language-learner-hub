import { useState, useEffect, useRef, useCallback } from "react";
import { Play, Pause, SkipForward, Settings } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { updatePomodoroSessions } from "@/lib/firebaseService";

interface PomodoroTimerProps {
  compact?: boolean;
}

export default function PomodoroTimer({ compact = false }: PomodoroTimerProps) {
  const { user, userProfile, refreshProfile } = useAuth();
  const [studyMins, setStudyMins] = useState(25);
  const [breakMins, setBreakMins] = useState(5);
  const [timeLeft, setTimeLeft] = useState(25 * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [isBreak, setIsBreak] = useState(false);
  const [sessions, setSessions] = useState(0);
  const [showSettings, setShowSettings] = useState(false);
  const [tempStudy, setTempStudy] = useState(25);
  const [tempBreak, setTempBreak] = useState(5);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const totalTime = isBreak ? breakMins * 60 : studyMins * 60;
  const progress = ((totalTime - timeLeft) / totalTime) * 100;
  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;

  const handleSessionComplete = useCallback(async () => {
    const newSessions = sessions + 1;
    setSessions(newSessions);
    if (user && userProfile) {
      await updatePomodoroSessions(user.uid, (userProfile.pomodoroSessions || 0) + 1);
      await refreshProfile();
    }
    setIsBreak(true);
    setTimeLeft(breakMins * 60);
    setIsRunning(false);
  }, [sessions, user, userProfile, breakMins, refreshProfile]);

  useEffect(() => {
    if (isRunning) {
      intervalRef.current = setInterval(() => {
        setTimeLeft((t) => {
          if (t <= 1) {
            clearInterval(intervalRef.current!);
            if (!isBreak) {
              handleSessionComplete();
            } else {
              setIsBreak(false);
              setTimeLeft(studyMins * 60);
              setIsRunning(false);
            }
            return 0;
          }
          return t - 1;
        });
      }, 1000);
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current);
    }
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [isRunning, isBreak, studyMins, handleSessionComplete]);

  const toggle = () => setIsRunning((r) => !r);

  const skip = () => {
    setIsRunning(false);
    if (isBreak) {
      setIsBreak(false);
      setTimeLeft(studyMins * 60);
    } else {
      handleSessionComplete();
    }
  };

  const saveSettings = () => {
    setStudyMins(tempStudy);
    setBreakMins(tempBreak);
    setTimeLeft(isBreak ? tempBreak * 60 : tempStudy * 60);
    setIsRunning(false);
    setShowSettings(false);
  };

  const radius = compact ? 60 : 90;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (progress / 100) * circumference;

  return (
    <div className="flex flex-col items-center">
      <div className={`${isBreak ? "text-green-300" : "text-amber-300"} text-sm font-medium mb-4 tracking-wider uppercase`}>
        {isBreak ? "☕ Break Time" : "📚 Study Time"}
      </div>

      <div className="relative" style={{ width: compact ? 160 : 240, height: compact ? 160 : 240 }}>
        <svg
          width={compact ? 160 : 240}
          height={compact ? 160 : 240}
          className="rotate-[-90deg]"
        >
          <circle
            cx={compact ? 80 : 120}
            cy={compact ? 80 : 120}
            r={radius}
            fill="none"
            stroke="rgba(255,255,255,0.1)"
            strokeWidth={compact ? 6 : 8}
          />
          <circle
            cx={compact ? 80 : 120}
            cy={compact ? 80 : 120}
            r={radius}
            fill="none"
            stroke={isBreak ? "#86efac" : "#fbbf24"}
            strokeWidth={compact ? 6 : 8}
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            className="transition-all duration-1000"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className={`font-bold text-white tabular-nums ${compact ? "text-3xl" : "text-5xl"}`}>
            {String(minutes).padStart(2, "0")}:{String(seconds).padStart(2, "0")}
          </span>
          {!compact && (
            <span className="text-white/50 text-xs mt-1">{sessions} sessions</span>
          )}
        </div>
      </div>

      <div className="flex items-center gap-4 mt-6">
        <button
          onClick={toggle}
          className="w-12 h-12 rounded-full bg-amber-500/80 hover:bg-amber-500 text-white flex items-center justify-center transition-all shadow-lg"
        >
          {isRunning ? <Pause size={20} /> : <Play size={20} />}
        </button>
        <button
          onClick={skip}
          className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-all"
        >
          <SkipForward size={16} />
        </button>
        <button
          onClick={() => { setTempStudy(studyMins); setTempBreak(breakMins); setShowSettings(true); }}
          className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-all"
        >
          <Settings size={16} />
        </button>
      </div>

      {showSettings && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/60" onClick={() => setShowSettings(false)} />
          <div
            className="relative rounded-2xl p-6 w-80 border border-white/20 shadow-2xl"
            style={{ background: "rgba(30,20,10,0.9)", backdropFilter: "blur(20px)" }}
          >
            <h3 className="text-white font-semibold text-lg mb-5">Timer Settings</h3>
            <div className="space-y-4">
              <div>
                <label className="text-amber-200/80 text-sm block mb-2">Study Time (minutes)</label>
                <input
                  type="number"
                  min={1}
                  max={60}
                  value={tempStudy}
                  onChange={(e) => setTempStudy(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg bg-white/10 text-white border border-white/20 focus:outline-none focus:border-amber-400/60"
                />
              </div>
              <div>
                <label className="text-amber-200/80 text-sm block mb-2">Break Time (minutes)</label>
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={tempBreak}
                  onChange={(e) => setTempBreak(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg bg-white/10 text-white border border-white/20 focus:outline-none focus:border-amber-400/60"
                />
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setShowSettings(false)}
                className="flex-1 py-2 rounded-lg bg-white/10 text-white hover:bg-white/20 transition-all"
              >
                Cancel
              </button>
              <button
                onClick={saveSettings}
                className="flex-1 py-2 rounded-lg bg-amber-500/80 text-white hover:bg-amber-500 transition-all"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
