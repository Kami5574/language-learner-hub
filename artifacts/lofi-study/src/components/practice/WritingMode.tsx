import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { PenTool, RefreshCw, Send, CheckCircle, XCircle } from 'lucide-react';
import { getRandomLSRContent, VocabWord, addGameScore } from '../../lib/firebaseService';
import { gradeWritingSentence } from '../../lib/gemini';
import { useAuth } from '../../contexts/AuthContext';

export default function WritingMode({ level }: { level: string }) {
  const { user, userProfile } = useAuth();
  const [words, setWords] = useState<VocabWord[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  
  const [input, setInput] = useState("");
  const [isGrading, setIsGrading] = useState(false);
  const [result, setResult] = useState<{ score: number, feedback: string } | null>(null);

  const loadWords = async () => {
    setIsLoading(true);
    const newWords = await getRandomLSRContent(5, level);
    setWords(newWords);
    setCurrentIndex(0);
    resetState();
    setIsLoading(false);
  };

  useEffect(() => {
    loadWords();
  }, []);

  const resetState = () => {
    setInput("");
    setResult(null);
    setIsGrading(false);
  };

  const handleNext = () => {
    if (currentIndex < words.length - 1) {
      setCurrentIndex(prev => prev + 1);
      resetState();
    } else {
      loadWords();
    }
  };

  const handleSubmit = async () => {
    if (!input.trim() || isGrading || result) return;
    
    setIsGrading(true);
    const currentWord = words[currentIndex];
    
    const grade = await gradeWritingSentence(currentWord.word, input);
    setIsGrading(false);

    if (grade.error) {
      window.alert(`Error calling AI: ${grade.error}\nPlease try again!`);
      return;
    }

    setResult(grade);

    if (grade.score >= 5 && user) {
      // Đạt yêu cầu (>= 5/10), cộng 10 điểm
      addGameScore(user.uid, userProfile?.score || 0, 10);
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
        Not enough lesson data. Please add some vocabulary first.
      </div>
    );
  }

  const currentWord = words[currentIndex];

  return (
    <div className="max-w-2xl mx-auto w-full flex flex-col gap-6">
      <div className="flex justify-between items-center bg-white/5 p-4 rounded-2xl border border-white/10 backdrop-blur-md text-white">
        <h2 className="text-xl font-bold flex items-center gap-2">
          <PenTool className="w-5 h-5 text-rose-400" />
          Writing Practice
        </h2>
        <div className="flex items-center gap-3">
          {result && result.score >= 5 && (
            <motion.span 
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="text-amber-400 font-bold text-sm bg-amber-400/20 px-2 py-1 rounded-lg"
            >
              +10 XP
            </motion.span>
          )}
          <div className="bg-rose-500/20 px-3 py-1 rounded-full text-rose-300 text-sm font-medium">
            {currentIndex + 1} / {words.length}
          </div>
        </div>
      </div>

      <motion.div 
        key={currentWord.word}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white/10 p-8 rounded-3xl border border-white/20 backdrop-blur-xl flex flex-col relative overflow-hidden"
      >
        <div className="absolute top-0 right-0 w-64 h-64 bg-rose-500/10 rounded-full blur-3xl pointer-events-none -translate-y-1/2 translate-x-1/4"></div>

        <div className="mb-6 z-10">
          <h3 className="text-white/60 text-sm uppercase tracking-wider mb-2 font-semibold">Prompt:</h3>
          <p className="text-xl text-white font-medium">Write a complete English sentence containing the following word:</p>
          <div className="mt-4 bg-white/5 border border-white/10 rounded-2xl p-6 text-center">
             <h1 className="text-4xl font-extrabold text-rose-300 tracking-tight">{currentWord.word}</h1>
             <p className="text-white/50 mt-2 italic">({currentWord.meaning_en})</p>
          </div>
        </div>

        <div className="z-10 relative">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={!!result || isGrading}
            placeholder="Type your sentence here..."
            className="w-full bg-black/20 border border-white/10 rounded-2xl p-4 text-white placeholder-white/30 focus:outline-none focus:border-rose-500/50 resize-none min-h-[120px]"
          />
          {!result && (
            <button
              onClick={handleSubmit}
              disabled={!input.trim() || isGrading}
              className="absolute right-3 bottom-3 bg-rose-500/80 hover:bg-rose-500 text-white p-2 rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isGrading ? <RefreshCw className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
            </button>
          )}
        </div>

        <AnimatePresence>
          {result && (
            <motion.div 
              initial={{ opacity: 0, height: 0, marginTop: 0 }}
              animate={{ opacity: 1, height: 'auto', marginTop: 24 }}
              className="bg-black/30 rounded-2xl p-5 border border-white/5 z-10"
            >
              <div className="flex items-start gap-4">
                <div className={`mt-1 p-2 rounded-full ${result.score >= 5 ? 'bg-green-500/20 text-green-400' : 'bg-rose-500/20 text-rose-400'}`}>
                   {result.score >= 5 ? <CheckCircle className="w-6 h-6" /> : <XCircle className="w-6 h-6" />}
                </div>
                <div className="flex-1">
                  <div className="flex justify-between items-center mb-1">
                    <h4 className="text-white font-bold text-lg">AI Feedback</h4>
                    <span className={`text-xl font-bold ${result.score >= 8 ? 'text-green-400' : result.score >= 5 ? 'text-amber-400' : 'text-rose-400'}`}>
                      {result.score}/10
                    </span>
                  </div>
                  <p className="text-white/70 leading-relaxed text-sm">
                    {result.feedback}
                  </p>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      <div className="flex justify-end">
        <button
          onClick={handleNext}
          disabled={!result}
          className={`px-6 py-3 rounded-xl transition-all border backdrop-blur-md font-semibold
            ${result 
              ? 'bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border-rose-500/30' 
              : 'bg-white/5 text-white/30 border-white/5 cursor-not-allowed'
            }`}
        >
          {currentIndex < words.length - 1 ? 'Next Question' : 'Complete Lesson'}
        </button>
      </div>
    </div>
  );
}
