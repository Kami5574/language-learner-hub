import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Mic, Play, RefreshCw, Volume2, ChevronRight, XCircle, CheckCircle, AlertTriangle } from 'lucide-react';
import { getRandomLSRContent, VocabWord, addGameScore } from '../../lib/firebaseService';
import { useSpeech } from '../../hooks/useSpeech';
import { useAuth } from '../../contexts/AuthContext';

export default function SpeakingMode({ level }: { level: string }) {
  const { user, userProfile } = useAuth();
  const [words, setWords] = useState<VocabWord[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [score, setScore] = useState<number | null>(null);
  const hasNotifiedRef = useRef(false);

  useEffect(() => {
    if (!hasNotifiedRef.current) {
      hasNotifiedRef.current = true;
      setTimeout(() => {
        window.dispatchEvent(new CustomEvent("app-notification", {
          detail: {
            title: "Notice",
            message: "The creator of this program didn't receive any response about speech API provider in time. So enjoy your +2xp in every word you listen to. We will fix this as soon as possible for your future experience. Thanks for your supports.",
            duration: 10000
          }
        }));
      }, 500);
    }
  }, []);

  // Anti-cheat states
  const [hasListened, setHasListened] = useState(false);
  const [hasSpoken, setHasSpoken] = useState(false);
  const [earnedPoints, setEarnedPoints] = useState(false);

  const {
    listen,
    stopListening,
    playAudioUrl,
    isListening,
    isSpeaking,
    transcript,
    calculatePronunciationScore
  } = useSpeech();

  const hasSpeechSupport = typeof window !== 'undefined' && !!(window.SpeechRecognition || (window as any).webkitSpeechRecognition);

  const loadWords = async () => {
    setIsLoading(true);
    resetStates();
    const newWords = await getRandomLSRContent(5, level);
    setWords(newWords);
    setCurrentIndex(0);
    setIsLoading(false);
  };

  const resetStates = () => {
    setScore(null);
    setHasListened(false);
    setHasSpoken(false);
    setEarnedPoints(false);
  };

  useEffect(() => {
    loadWords();
  }, []);

  useEffect(() => {
    resetStates();
  }, [currentIndex]);

  // Chấm điểm và check hasSpoken
  useEffect(() => {
    if (transcript && !isListening && words.length > 0) {
      const currentWord = words[currentIndex];
      const s = calculatePronunciationScore(currentWord.word, transcript);
      setScore(s);
      if (s >= 50) {
        setHasSpoken(true);
      }
    }
  }, [transcript, isListening, currentIndex, words, calculatePronunciationScore]);

  // Cộng điểm khi thỏa mãn anti-cheat
  useEffect(() => {
    // Nếu trình duyệt không hỗ trợ thu âm, tự động pass phần "hasSpoken"
    const canPass = hasListened;
    
    if (canPass && !earnedPoints && user) {
      addGameScore(user.uid, userProfile?.score || 0, 2);
      setEarnedPoints(true);
    }
  }, [hasListened, earnedPoints, user, userProfile]);

  const currentWord = words[currentIndex];

  const handleNext = () => {
    if (currentIndex < words.length - 1) {
      setCurrentIndex(prev => prev + 1);
    } else {
      loadWords();
    }
  };

  const handlePlayAudio = () => {
    if (currentWord) {
      playAudioUrl(currentWord.audioUrl, () => setHasListened(true));
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64 text-white">
        <RefreshCw className="animate-spin mr-2" /> Loading data...
      </div>
    );
  }

  if (words.length === 0) {
    return (
      <div className="text-center text-white/70 p-8 bg-white/5 rounded-2xl border border-white/10 backdrop-blur-md">
        Lesson data incomplete (requires audio, pronunciation, and meaning). Please add vocabulary first.
      </div>
    );
  }

  const isCompleted = earnedPoints || (hasListened && !hasSpeechSupport);

  return (
    <div className="max-w-2xl mx-auto w-full flex flex-col gap-6">
      
      {/* Header / Tiến độ */}
      <div className="flex justify-between items-center bg-white/5 p-4 rounded-2xl border border-white/10 backdrop-blur-md text-white">
        <h2 className="text-xl font-bold flex items-center gap-2">
          <Volume2 className="w-5 h-5 text-amber-400" />
          Speaking Practice
        </h2>
        <div className="flex items-center gap-3">
          {earnedPoints && (
            <motion.span 
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="text-amber-400 font-bold text-sm bg-amber-400/20 px-2 py-1 rounded-lg"
            >
              +2 XP
            </motion.span>
          )}
          <div className="bg-amber-500/20 px-3 py-1 rounded-full text-amber-300 text-sm font-medium">
            {currentIndex + 1} / {words.length}
          </div>
        </div>
      </div>



      {/* Khu vực chính */}
      <motion.div 
        key={currentWord.word}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -20 }}
        className="bg-white/10 p-8 rounded-3xl border border-white/20 backdrop-blur-xl flex flex-col items-center text-center relative overflow-hidden"
      >
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-amber-500/10 rounded-full blur-3xl pointer-events-none"></div>

        <p className="text-amber-300/80 font-medium mb-1 uppercase tracking-widest text-xs">{currentWord.partOfSpeech}</p>
        <h1 className="text-5xl font-extrabold text-white mb-2 tracking-tight drop-shadow-lg">
          {currentWord.word}
        </h1>
        <p className="text-amber-200/50 mb-4 font-mono text-lg">{currentWord.pronunciation}</p>
        <p className="text-xl text-white/80 mb-8 italic">
          "{currentWord.meaning_en}"
        </p>

        {/* Các nút hành động */}
        <div className="flex items-center gap-6 mb-8 z-10">
          <button
            onClick={handlePlayAudio}
            className={`p-4 rounded-full transition-all ${isSpeaking ? 'bg-amber-500 text-white shadow-[0_0_20px_rgba(245,158,11,0.5)] scale-110' : 'bg-white/10 text-white hover:bg-white/20 hover:scale-105'} border border-white/10 backdrop-blur-md`}
            title="Play audio"
          >
            <Play className={`w-8 h-8 ${isSpeaking ? 'animate-pulse' : ''} ml-1`} />
          </button>
        </div>
      </motion.div>

      {/* Footer controls */}
      <div className="flex justify-end">
        <button
          onClick={handleNext}
          disabled={!isCompleted}
          className={`flex items-center gap-2 px-6 py-3 rounded-xl transition-all border backdrop-blur-md font-semibold
            ${isCompleted 
              ? 'bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border-amber-500/30' 
              : 'bg-white/5 text-white/30 border-white/5 cursor-not-allowed'
            }`}
        >
            {!isCompleted ? 'Listen to continue' : (currentIndex < words.length - 1 ? 'Next' : 'Complete Lesson')}
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

    </div>
  );
}
