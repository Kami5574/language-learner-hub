import { useState, useEffect } from "react";
import { VocabWord, getVocabularyByLevel, addGameScore } from "@/lib/firebaseService";
import { CheckCircle2, RotateCcw, Timer, Trophy, Zap } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

type ItemType = {
  id: string; // The same id as the word for matching
  text: string;
  type: "word" | "meaning";
};

type GameMode = "menu" | "regular" | "speedrun";

export default function MatchingGame({ onBack }: { onBack: () => void }) {
  const { user, userProfile, refreshProfile } = useAuth();
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<GameMode>("menu");
  const [items, setItems] = useState<ItemType[]>([]);
  const [selected, setSelected] = useState<number[]>([]);
  const [matched, setMatched] = useState<number[]>([]); // stores indices now
  const [failed, setFailed] = useState<number[]>([]);
  const [words, setWords] = useState<VocabWord[]>([]);
  const [score, setScore] = useState(0);
  const [pairsMatched, setPairsMatched] = useState(0);
  const [timeLeft, setTimeLeft] = useState(60);
  const [isGameOver, setIsGameOver] = useState(false);

  // Load vocabulary
  useEffect(() => {
    async function fetchWords() {
      const w = await getVocabularyByLevel("ALL");
      setWords(w);
      setLoading(false);
    }
    fetchWords();
  }, []);

  // Timer for Speedrun
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (mode === "speedrun" && !isGameOver && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            setIsGameOver(true);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [mode, isGameOver, timeLeft]);

  // Win Condition for Regular Mode
  useEffect(() => {
    if (mode === "regular" && items.length > 0 && pairsMatched === items.length / 2 && !isGameOver) {
      setIsGameOver(true);
    }
  }, [pairsMatched, items, mode, isGameOver]);

  const startGame = (selectedMode: "regular" | "speedrun") => {
    setMode(selectedMode);
    setScore(0);
    setPairsMatched(0);
    setIsGameOver(false);
    if (selectedMode === "speedrun") {
      setTimeLeft(60);
    }
    initGame();
  };

  const initGame = () => {
    // Pick 6 random words (or less if not enough)
    const shuffledWords = [...words]
      .filter((w) => w.meaning_en) // ensure they have meaning
      .sort(() => 0.5 - Math.random())
      .slice(0, 6);
    
    const gameItems: ItemType[] = [];
    shuffledWords.forEach(w => {
      gameItems.push({ id: w.word, text: w.word, type: "word" });
      gameItems.push({ id: w.word, text: w.meaning_en, type: "meaning" });
    });
    
    // Shuffle all items
    gameItems.sort(() => 0.5 - Math.random());
    setItems(gameItems);
    setSelected([]);
    setMatched([]);
    setFailed([]);
  };

  const handleItemClick = async (index: number) => {
    if (isGameOver) return;
    if (selected.length === 2) return; // Prevent clicking more than 2
    if (selected.includes(index)) return; // Prevent clicking same item
    if (matched.includes(index)) return; // Prevent clicking matched item

    const newSelected = [...selected, index];
    setSelected(newSelected);

    if (newSelected.length === 2) {
      const i1 = newSelected[0];
      const i2 = newSelected[1];
      const item1 = items[i1];
      const item2 = items[i2];

      if (item1.id === item2.id && item1.type !== item2.type) {
        // Match!
        const matchExp = mode === "speedrun" ? 10 : 5;
        if (user && userProfile) {
          addGameScore(user.uid, userProfile.score, matchExp).then(() => refreshProfile());
        }

        setTimeout(() => {
          setMatched(prev => [...prev, i1, i2]);
          setSelected([]);
          setScore(s => s + matchExp);
          setPairsMatched(p => p + 1);

          if (mode === "speedrun") {
            setTimeLeft(prev => prev + 5); 
            
            // Speedrun: Replace matched items after fade out
            setTimeout(() => {
              setItems(prevItems => {
                 const newItems = [...prevItems];
                 const activeIds = new Set(newItems.map(item => item.id));
                 const inactiveWords = words.filter(w => !activeIds.has(w.word) && w.meaning_en);
                 let newWord = words[Math.floor(Math.random() * words.length)];
                 if (inactiveWords.length > 0) {
                   newWord = inactiveWords[Math.floor(Math.random() * inactiveWords.length)];
                 }
                 
                 newItems[i1] = { id: newWord.word, text: newItems[i1].type === "word" ? newWord.word : newWord.meaning_en, type: newItems[i1].type };
                 newItems[i2] = { id: newWord.word, text: newItems[i2].type === "word" ? newWord.word : newWord.meaning_en, type: newItems[i2].type };
                 return newItems;
              });
              setMatched(prev => prev.filter(idx => idx !== i1 && idx !== i2));
            }, 300); // Wait for CSS fade out to finish
          }
        }, mode === "speedrun" ? 200 : 400); // Shorter lock time in speedrun

      } else {
        // No match
        setFailed(newSelected);
        setTimeout(() => {
          setSelected([]);
          setFailed([]);
        }, 600);
      }
    }
  };

  const handleBack = () => {
    if (mode === "menu") onBack();
    else {
      setMode("menu");
      setIsGameOver(false);
    }
  };

  if (loading) {
    return <div className="flex h-full items-center justify-center text-white/50">Loading words...</div>;
  }

  if (words.length < 4) {
    return (
      <div className="flex h-full flex-col items-center justify-center p-6 text-center">
        <p className="text-white/60 mb-4">You need at least 4 vocabulary words to play the matching game.</p>
        <button onClick={onBack} className="px-4 py-2 bg-amber-600 hover:bg-amber-500 rounded-xl text-white font-medium">
          Back to Games
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full p-4 relative">
      <div className="w-full flex items-center justify-between mb-6">
        <button onClick={handleBack} className="text-white/50 hover:text-white transition-colors text-sm px-3 py-1 bg-white/5 rounded-lg">
          ← Back
        </button>
        {mode !== "menu" && (
          <div className="flex items-center gap-4">
            {mode === "speedrun" && (
              <div className={`flex items-center gap-2 font-bold px-3 py-1 rounded-lg border transition-colors ${timeLeft <= 10 ? 'text-red-400 bg-red-400/10 border-red-400/30 animate-pulse' : 'text-sky-300 bg-sky-400/10 border-sky-400/30'}`}>
                <Timer size={16} /> {timeLeft}s
              </div>
            )}
            <div className="text-amber-200/80 font-bold px-3 py-1 rounded-lg bg-black/20 flex items-center gap-2">
              <Trophy size={16} /> {score} EXP
            </div>
            <button onClick={() => startGame(mode)} className="text-white/60 hover:text-white p-1" title="Restart">
              <RotateCcw size={18} />
            </button>
          </div>
        )}
      </div>

      <div className="flex-1 flex flex-col items-center">
        {mode === "menu" ? (
          <div className="flex flex-col items-center justify-center h-full max-w-lg space-y-6">
            <h2 className="text-3xl font-bold text-white mb-4">Choose Mode</h2>
            
            <button 
              onClick={() => startGame("regular")}
              className="w-full group relative overflow-hidden rounded-3xl border border-white/10 bg-white/5 p-6 hover:bg-white/10 transition-all text-left"
            >
              <div className="absolute top-0 left-0 w-1 h-full bg-amber-400 group-hover:w-2 transition-all" />
              <div className="pl-4">
                <h3 className="text-xl font-bold text-white mb-2 flex items-center gap-2">
                   Regular Match <span className="text-sm font-normal text-amber-400/80 px-2 py-0.5 rounded-full bg-amber-400/10">+5 EXP</span>
                </h3>
                <p className="text-white/60 text-sm">Relaxing memory game. Match the definitions without any time pressure to earn experience.</p>
              </div>
            </button>

            <button 
              onClick={() => startGame("speedrun")}
              className="w-full group relative overflow-hidden rounded-3xl border border-white/10 bg-white/5 p-6 hover:bg-white/10 transition-all text-left"
            >
              <div className="absolute top-0 left-0 w-1 h-full bg-rose-500 group-hover:w-2 transition-all" />
              <div className="pl-4">
                <h3 className="text-xl font-bold text-white mb-2 flex items-center gap-2">
                   Speedrun <Zap size={20} className="text-rose-400" /> <span className="text-sm font-normal text-rose-400/80 px-2 py-0.5 rounded-full bg-rose-400/10">+10 EXP</span>
                </h3>
                <p className="text-white/60 text-sm">Race against the clock! 60 seconds limit. Match quickly to respawn new words and get +5s bonus time.</p>
              </div>
            </button>
          </div>
        ) : isGameOver ? (
          <div className="flex-1 flex flex-col items-center justify-center min-h-[300px] animate-in zoom-in duration-500 text-center">
            <div className="text-amber-400 mb-4">
              <Trophy size={64} className="mx-auto" />
            </div>
            <h2 className="text-4xl font-bold text-white mb-2">
              {mode === "speedrun" && timeLeft <= 0 ? "Time's Up!" : "Great Job!"}
            </h2>
            <p className="text-amber-200/80 mb-6 text-lg">You earned a total of <span className="font-bold text-amber-400">{score} EXP</span>!</p>
            <button 
              onClick={() => startGame(mode)}
              className="px-6 py-3 bg-amber-500 hover:bg-amber-400 text-white rounded-xl font-bold transition-all shadow-[0_0_15px_rgba(245,158,11,0.4)] flex items-center gap-2"
            >
              <RotateCcw size={18} /> Play Again
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3 w-full max-w-2xl px-2 auto-rows-fr">
            {items.map((item, index) => {
              const isSelected = selected.includes(index);
              const isMatched = matched.includes(index);
              const isFailed = failed.includes(index);
              
              let classes = "bg-white/10 border-white/10 text-white/90 hover:bg-white/15";
              if (isSelected && !isFailed) {
                // Neutral selection
                classes = "bg-sky-500/20 border-sky-400/50 text-sky-200 ring-2 ring-sky-400/50 shadow-[0_0_15px_rgba(56,189,248,0.2)]";
              } else if (isFailed) {
                // Wrong Match (Red & Shake)
                classes = "bg-red-500/20 border-red-500/50 text-red-200 ring-2 ring-red-500/50 mix-blend-screen animate-shake";
              } else if (isMatched) {
                // Correct Match (Green & Fade out)
                classes = "opacity-0 scale-90 pointer-events-none";
              }

              return (
                <button
                  key={index}
                  onClick={() => handleItemClick(index)}
                  disabled={isMatched || isFailed || selected.includes(index) || (selected.length === 2 && failed.length === 0)}
                  className={`relative p-4 md:p-5 rounded-2xl border transition-all duration-300 md:min-h-[100px] min-h-[80px] flex items-center justify-center text-center backdrop-blur-sm ${classes}`}
                >
                  <span className={`font-medium ${item.type === 'meaning' ? 'text-sm' : 'text-base md:text-lg'}`}>
                    {item.text}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <style>{`
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          25% { transform: translateX(-5px) rotate(-2deg); }
          50% { transform: translateX(5px) rotate(2deg); }
          75% { transform: translateX(-5px) rotate(-1deg); }
        }
        .animate-shake {
          animation: shake 0.4s cubic-bezier(.36,.07,.19,.97) both;
        }
      `}</style>
    </div>
  );
}
