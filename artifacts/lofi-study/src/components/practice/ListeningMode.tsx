import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Headphones, Play, RefreshCw, ChevronRight, CheckCircle, XCircle } from 'lucide-react';
import { getRandomLSRContent, getVocabularyByLevel, VocabWord, addGameScore } from '../../lib/firebaseService';
import { useSpeech } from '../../hooks/useSpeech';
import { useAuth } from '../../contexts/AuthContext';

type ListeningType = 'select' | 'dictation';

export default function ListeningMode({ level }: { level: string }) {
  const { user, userProfile } = useAuth();
  
  // Game state
  const [words, setWords] = useState<VocabWord[]>([]);
  const [allWords, setAllWords] = useState<VocabWord[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [mode, setMode] = useState<ListeningType | null>(null);

  // Interaction state
  const [options, setOptions] = useState<string[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [hasAnswered, setHasAnswered] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);

  const { playAudioUrl, isSpeaking } = useSpeech();

  const loadData = async () => {
    setIsLoading(true);
    const [randomWords, fullVocab] = await Promise.all([
      getRandomLSRContent(5, level),
      getVocabularyByLevel(level)
    ]);
    setWords(randomWords);
    setAllWords(fullVocab);
    setCurrentIndex(0);
    setIsLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  const generateOptions = (currentWord: VocabWord) => {
    if (allWords.length < 4) return [currentWord.word];
    const choices = new Set<string>();
    choices.add(currentWord.word);
    
    while(choices.size < 4) {
      const randomW = allWords[Math.floor(Math.random() * allWords.length)].word;
      if (randomW) choices.add(randomW);
    }
    
    return Array.from(choices).sort(() => 0.5 - Math.random());
  };

  useEffect(() => {
    if (mode === 'select' && words.length > 0) {
      setOptions(generateOptions(words[currentIndex]));
    }
    setHasAnswered(false);
    setIsCorrect(false);
    setSelectedOption(null);
    setInputValue("");
  }, [currentIndex, mode, words]);

  const handleNext = () => {
    if (currentIndex < words.length - 1) {
      setCurrentIndex(prev => prev + 1);
    } else {
      loadData();
      setMode(null); // Reset to menu after finishing 5 words
    }
  };

  const handlePlayAudio = () => {
    const currentWord = words[currentIndex];
    if (currentWord) {
      playAudioUrl(currentWord.audioUrl);
    }
  };

  const checkSelectAnswer = (opt: string) => {
    if (hasAnswered) return;
    setSelectedOption(opt);
    setHasAnswered(true);
    
    const correct = opt.toLowerCase() === words[currentIndex].word.toLowerCase();
    setIsCorrect(correct);
    if (correct && user) {
      addGameScore(user.uid, userProfile?.score || 0, 2); // Trắc nghiệm +2 điểm
    }
  };

  const checkDictationAnswer = () => {
    if (hasAnswered || !inputValue.trim()) return;
    setHasAnswered(true);
    
    const correct = inputValue.trim().toLowerCase() === words[currentIndex].word.toLowerCase();
    setIsCorrect(correct);
    if (correct && user) {
      addGameScore(user.uid, userProfile?.score || 0, 10); // Điền từ +10 điểm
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

  // Nếu chưa chọn sub-mode
  if (!mode) {
    return (
      <div className="max-w-xl mx-auto w-full flex flex-col gap-6">
        <div className="text-center mb-6">
          <h2 className="text-2xl font-bold text-white mb-2">Listening Options</h2>
          <p className="text-white/60">Choose how you want to practice your listening skills.</p>
        </div>

        <button 
          onClick={() => setMode('select')}
          className="bg-white/5 hover:bg-white/10 border border-sky-500/30 hover:border-sky-500/60 p-6 rounded-3xl text-left transition-all group"
        >
          <div className="flex justify-between items-center mb-2">
            <h3 className="text-xl font-bold text-white">Option 1: Multiple Choice</h3>
            <span className="bg-sky-500/20 text-sky-300 text-xs px-2 py-1 rounded-md font-bold">+2 XP</span>
          </div>
          <p className="text-white/50 text-sm">Listen to the audio and choose the correct word from 4 options.</p>
        </button>

        <button 
          onClick={() => setMode('dictation')}
          className="bg-white/5 hover:bg-white/10 border border-indigo-500/30 hover:border-indigo-500/60 p-6 rounded-3xl text-left transition-all group"
        >
          <div className="flex justify-between items-center mb-2">
            <h3 className="text-xl font-bold text-white">Option 2: Dictation</h3>
            <span className="bg-indigo-500/20 text-indigo-300 text-xs px-2 py-1 rounded-md font-bold">+10 XP</span>
          </div>
          <p className="text-white/50 text-sm">Listen to the audio and type exactly what you hear. Harder, but more rewarding!</p>
        </button>
      </div>
    );
  }

  const currentWord = words[currentIndex];

  return (
    <div className="max-w-2xl mx-auto w-full flex flex-col gap-6">
      <div className="flex justify-between items-center bg-white/5 p-4 rounded-2xl border border-white/10 backdrop-blur-md text-white">
        <div className="flex items-center gap-4">
           <button onClick={() => setMode(null)} className="text-white/40 hover:text-white transition-colors text-xs font-semibold uppercase tracking-wider bg-white/5 px-2 py-1 rounded-md">
             Change Mode
           </button>
           <h2 className="text-lg font-bold flex items-center gap-2">
             <Headphones className={`w-5 h-5 ${mode === 'select' ? 'text-sky-400' : 'text-indigo-400'}`} />
             {mode === 'select' ? 'Multiple Choice' : 'Dictation'}
           </h2>
        </div>
        <div className="flex items-center gap-3">
          {hasAnswered && isCorrect && (
            <motion.span 
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="text-amber-400 font-bold text-sm bg-amber-400/20 px-2 py-1 rounded-lg"
            >
              +{mode === 'select' ? 2 : 10} XP
            </motion.span>
          )}
          <div className={`px-3 py-1 rounded-full text-sm font-medium ${mode === 'select' ? 'bg-sky-500/20 text-sky-300' : 'bg-indigo-500/20 text-indigo-300'}`}>
            {currentIndex + 1} / {words.length}
          </div>
        </div>
      </div>

      <motion.div 
        key={currentWord.id + mode}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white/10 p-8 rounded-3xl border border-white/20 backdrop-blur-xl flex flex-col items-center text-center relative overflow-hidden"
      >
        <div className={`absolute top-0 left-1/2 -translate-x-1/2 w-64 h-64 rounded-full blur-3xl pointer-events-none -translate-y-1/2 ${mode === 'select' ? 'bg-sky-500/10' : 'bg-indigo-500/10'}`}></div>

        <button
          onClick={handlePlayAudio}
          className={`p-6 rounded-full transition-all mb-8 z-10 border backdrop-blur-md
            ${isSpeaking 
              ? (mode === 'select' ? 'bg-sky-500 text-white shadow-[0_0_20px_rgba(14,165,233,0.5)] scale-110' : 'bg-indigo-500 text-white shadow-[0_0_20px_rgba(99,102,241,0.5)] scale-110') 
              : 'bg-white/10 text-white hover:bg-white/20 border-white/10 hover:scale-105'
            }`}
          title="Play audio"
        >
          <Play className={`w-10 h-10 ${isSpeaking ? 'animate-pulse' : ''} ml-1`} />
        </button>

        <p className="text-white/50 text-sm mb-6 z-10">Click to listen to the audio</p>

        {/* Option 1: Multiple Choice */}
        {mode === 'select' && (
          <div className="grid grid-cols-2 gap-4 w-full z-10 mt-2">
            {options.map((opt, i) => {
              const isSelected = selectedOption === opt;
              const isActuallyCorrect = opt === currentWord.word;
              
              let btnClass = "bg-white/5 border-white/10 hover:bg-white/10 text-white";
              if (hasAnswered) {
                if (isActuallyCorrect) btnClass = "bg-green-500/20 border-green-500/50 text-green-300";
                else if (isSelected) btnClass = "bg-rose-500/20 border-rose-500/50 text-rose-300";
                else btnClass = "bg-white/5 border-white/5 text-white/30";
              }

              return (
                <button
                  key={i}
                  disabled={hasAnswered}
                  onClick={() => checkSelectAnswer(opt)}
                  className={`p-4 rounded-2xl border transition-all font-semibold text-lg ${btnClass}`}
                >
                  {opt}
                </button>
              )
            })}
          </div>
        )}

        {/* Option 2: Dictation */}
        {mode === 'dictation' && (
          <div className="w-full z-10 flex flex-col gap-4 mt-2">
            <input 
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              disabled={hasAnswered}
              onKeyDown={(e) => e.key === 'Enter' && checkDictationAnswer()}
              placeholder="Type what you hear..."
              className="w-full bg-black/20 border border-white/10 rounded-2xl px-6 py-4 text-white text-center text-xl font-medium focus:outline-none focus:border-indigo-500/50 disabled:opacity-80"
            />
            {!hasAnswered ? (
              <button
                onClick={checkDictationAnswer}
                disabled={!inputValue.trim()}
                className="w-full bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-300 font-semibold py-3 rounded-xl transition-all border border-indigo-500/30 disabled:opacity-50"
              >
                Check Answer
              </button>
            ) : (
              <div className={`p-4 rounded-xl border flex items-center justify-center gap-2 font-semibold text-lg ${isCorrect ? 'bg-green-500/20 border-green-500/30 text-green-400' : 'bg-rose-500/20 border-rose-500/30 text-rose-400'}`}>
                {isCorrect ? (
                  <><CheckCircle className="w-6 h-6" /> Correct!</>
                ) : (
                  <div className="flex flex-col items-center gap-1">
                    <div className="flex items-center gap-2"><XCircle className="w-6 h-6" /> Incorrect</div>
                    <span className="text-sm text-white/60 font-normal">The correct answer is: <strong className="text-white">{currentWord.word}</strong></span>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

      </motion.div>

      <div className="flex justify-end">
        <button
          onClick={handleNext}
          disabled={!hasAnswered}
          className={`px-6 py-3 rounded-xl transition-all border backdrop-blur-md font-semibold
            ${hasAnswered 
              ? (mode === 'select' 
                  ? 'bg-sky-500/20 hover:bg-sky-500/30 text-sky-300 border-sky-500/30'
                  : 'bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-300 border-indigo-500/30')
              : 'bg-white/5 text-white/30 border-white/5 cursor-not-allowed'
            }`}
        >
          {currentIndex < words.length - 1 ? 'Next Question' : 'Complete Lesson'}
        </button>
      </div>
    </div>
  );
}
