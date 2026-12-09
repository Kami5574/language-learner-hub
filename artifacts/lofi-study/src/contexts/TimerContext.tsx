import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from "react";
import { useAuth } from "./AuthContext";
import { updatePomodoroSessions } from "@/lib/firebaseService";

interface TimerContextType {
  studyMins: number;
  breakMins: number;
  timeLeft: number;
  isRunning: boolean;
  isBreak: boolean;
  sessions: number;
  showSettings: boolean;
  tempStudy: number;
  tempBreak: number;
  totalTime: number;
  progress: number;
  minutes: number;
  seconds: number;
  setTempStudy: (mins: number) => void;
  setTempBreak: (mins: number) => void;
  setShowSettings: (show: boolean) => void;
  toggle: () => void;
  skip: () => void;
  saveSettings: () => void;
}

const TimerContext = createContext<TimerContextType | undefined>(undefined);

export function TimerProvider({ children }: { children: React.ReactNode }) {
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
      await updatePomodoroSessions(user.uid, (userProfile.pomodoroSessions || 0) + 1, userProfile.wordsLearned || 0, userProfile.score || 0);
      await refreshProfile();
    }
    setIsBreak(true);
    setTimeLeft(breakMins * 60);
    // Keep isRunning true to auto-continue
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
              // Auto continue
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

  return (
    <TimerContext.Provider
      value={{
        studyMins, breakMins, timeLeft, isRunning, isBreak, sessions,
        showSettings, tempStudy, tempBreak, totalTime, progress, minutes, seconds,
        setTempStudy, setTempBreak, setShowSettings, toggle, skip, saveSettings
      }}
    >
      {children}
    </TimerContext.Provider>
  );
}

export function useTimer() {
  const context = useContext(TimerContext);
  if (context === undefined) {
    throw new Error("useTimer must be used within a TimerProvider");
  }
  return context;
}
