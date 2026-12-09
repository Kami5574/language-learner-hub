import { useState, useEffect } from "react";
import { VocabWord, getVocabularyByLevel, toggleWordLearned, toggleWordBookmark, updateCardFlipIndex } from "@/lib/firebaseService";
import { ChevronLeft, ChevronRight, Volume2, CheckCircle, Bookmark } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

const LEVELS = ["ALL", "A1", "A2", "B1", "B2", "C1", "C2", "BOOKMARKED"];

export default function CardFlipGame({ onBack }: { onBack: () => void }) {
  const { user, userProfile, refreshProfile } = useAuth();
  const [words, setWords] = useState<VocabWord[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [loading, setLoading] = useState(true);
  const [selectedLevel, setSelectedLevel] = useState("ALL");

  useEffect(() => {
    async function fetchWords() {
      setLoading(true);
      let w = [];
      if (selectedLevel === "BOOKMARKED") {
        if (userProfile?.bookmarkedWords && userProfile.bookmarkedWords.length > 0) {
          const all = await getVocabularyByLevel("ALL");
          w = all.filter(word => userProfile.bookmarkedWords!.includes(word.id));
        }
      } else {
        w = await getVocabularyByLevel(selectedLevel);
      }
      setWords(w);
      const savedIndex = userProfile?.cardFlipIndexes?.[selectedLevel] || 0;
      setCurrentIndex(savedIndex < w.length ? savedIndex : 0);
      setIsFlipped(false);
      setLoading(false);
    }
    fetchWords();
  }, [selectedLevel]);

  const handleNext = () => {
    setIsFlipped(false);
    setTimeout(() => {
      const nextIndex = (currentIndex + 1) % words.length;
      setCurrentIndex(nextIndex);
      if (user && userProfile) updateCardFlipIndex(user.uid, selectedLevel, nextIndex, userProfile.cardFlipIndexes || {});
    }, 150);
  };

  const handlePrev = () => {
    setIsFlipped(false);
    setTimeout(() => {
      const prevIndex = (currentIndex - 1 + words.length) % words.length;
      setCurrentIndex(prevIndex);
      if (user && userProfile) updateCardFlipIndex(user.uid, selectedLevel, prevIndex, userProfile.cardFlipIndexes || {});
    }, 150);
  };

  const playAudio = (e: React.MouseEvent) => {
    e.stopPropagation();
    const word = words[currentIndex];
    if (word?.audioUrl) {
      new Audio(word.audioUrl).play().catch(() => {});
    }
  };

  const handleToggleLearned = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!user || !userProfile || !words[currentIndex]) return;
    await toggleWordLearned(user.uid, words[currentIndex].id, userProfile.learnedWords || [], userProfile.score);
    await refreshProfile();
  };

  const handleToggleBookmark = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!user || !userProfile || !words[currentIndex]) return;
    await toggleWordBookmark(user.uid, words[currentIndex].id, userProfile.bookmarkedWords || []);
    await refreshProfile();
  };

  if (loading) {
    return <div className="flex h-full items-center justify-center text-white/50">Loading words...</div>;
  }

  return (
    <div className="flex flex-col h-full items-center p-4">
      <div className="w-full flex items-center justify-between mb-6">
        <button onClick={onBack} className="text-white/50 hover:text-white transition-colors text-sm px-3 py-1 bg-white/5 rounded-lg">
          ← Back
        </button>
        
        <div className="flex items-center gap-3">
          <select 
            value={selectedLevel}
            onChange={(e) => setSelectedLevel(e.target.value)}
            className="bg-black/20 text-amber-200 text-sm rounded-lg px-2 py-1 outline-none border border-white/10"
          >
            {LEVELS.map(l => (
              <option key={l} value={l} className="bg-amber-900 text-white">Level: {l}</option>
            ))}
          </select>
          <div className="text-amber-200/50 text-sm">
            {words.length > 0 ? `Card ${currentIndex + 1} of ${words.length}` : "0 Cards"}
          </div>
        </div>
      </div>

      {words.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center text-center">
          <p className="text-white/60 mb-4">No vocabulary words found for this level.</p>
        </div>
      ) : (
        <>
          <div className="flex-1 flex items-center justify-center w-full max-w-md perspective-1000 mt-4">
            <div 
              onClick={() => setIsFlipped(!isFlipped)}
              className={`relative w-full h-80 transition-all duration-500 transform-style-preserve-3d cursor-pointer ${
                isFlipped ? "rotate-y-180" : ""
              }`}
            >
              {/* Front */}
              <div className="absolute inset-0 backface-hidden bg-white/10 border border-white/20 rounded-3xl p-8 flex flex-col items-center justify-center shadow-xl backdrop-blur-md">
                <h2 className="text-5xl font-bold text-white mb-4 text-center">{words[currentIndex].word}</h2>
                <p className="text-amber-400/80 font-medium text-lg">Click to flip</p>
                
                {/* Learned Toggle Overlay Front */}
                <div className="absolute top-4 right-4 flex flex-col gap-2">
                  <BookmarkToggle 
                    isBookmarked={userProfile?.bookmarkedWords?.includes(words[currentIndex].id) || false} 
                    onClick={handleToggleBookmark} 
                  />
                  <LearnedToggle 
                    isLearned={userProfile?.learnedWords?.includes(words[currentIndex].id) || false} 
                    onClick={handleToggleLearned} 
                  />
                </div>
              </div>

              {/* Back */}
              <div className="absolute inset-0 backface-hidden rotate-y-180 bg-gradient-to-br from-amber-600/90 to-rose-700/90 border border-white/20 rounded-3xl p-8 flex flex-col items-center justify-center shadow-xl backdrop-blur-md text-center">
                <div className="absolute top-4 right-4 flex flex-col gap-2">
                  <BookmarkToggle 
                    isBookmarked={userProfile?.bookmarkedWords?.includes(words[currentIndex].id) || false} 
                    onClick={handleToggleBookmark} 
                  />
                  <LearnedToggle 
                    isLearned={userProfile?.learnedWords?.includes(words[currentIndex].id) || false} 
                    onClick={handleToggleLearned} 
                  />
                </div>
                
                <div className="flex items-center gap-3 mb-2">
                  <h2 className="text-3xl font-bold text-white capitalize">{words[currentIndex].word}</h2>
                  {words[currentIndex].audioUrl && (
                    <button onClick={playAudio} className="p-2 rounded-full bg-white/20 hover:bg-white/30 text-white transition-colors">
                      <Volume2 size={20} />
                    </button>
                  )}
                </div>
                
                <p className="text-white/80 font-medium mb-6 italic">{words[currentIndex].pronunciation}</p>
                
                <div className="bg-black/20 rounded-xl p-4 w-full">
                  <span className="text-xs uppercase tracking-wider text-amber-200/80 font-bold block mb-1">
                    {words[currentIndex].partOfSpeech}
                  </span>
                  <p className="text-xl text-white font-medium">{words[currentIndex].meaning_en}</p>
                </div>
                {words[currentIndex].level && (
                  <div className="mt-4 px-3 py-1 rounded-full bg-white/10 text-xs font-semibold text-white/90">
                    Level {words[currentIndex].level}
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="flex gap-4 mt-8 pb-4">
            <button 
              onClick={handlePrev}
              className="p-4 rounded-2xl bg-white/10 hover:bg-white/20 text-white transition-all backdrop-blur-sm border border-white/10 flex items-center justify-center"
            >
              <ChevronLeft size={24} />
            </button>
            <button 
              onClick={handleNext}
              className="p-4 rounded-2xl bg-white/10 hover:bg-amber-500/80 hover:border-amber-400/50 text-white transition-all backdrop-blur-sm border border-white/10 flex items-center justify-center group"
              style={{ width: "160px" }}
            >
              <span className="font-medium mr-2">Next Card</span>
              <ChevronRight size={20} className="group-hover:translate-x-1 transition-transform" />
            </button>
          </div>
        </>
      )}
      
      {/* Needed CSS for flipping */}
      <style>{`
        .perspective-1000 { perspective: 1000px; }
        .transform-style-preserve-3d { transform-style: preserve-3d; }
        .backface-hidden { backface-visibility: hidden; }
        .rotate-y-180 { transform: rotateY(180deg); }
      `}</style>
    </div>
  );
}

function LearnedToggle({ isLearned, onClick }: { isLearned: boolean; onClick: (e: React.MouseEvent) => void }) {
  return (
    <button
      onClick={onClick}
      title={isLearned ? "Marked as Learned" : "Mark as Learned"}
      className={`p-2 rounded-full transition-all border ${
        isLearned 
          ? "bg-green-500/20 text-green-300 border-green-400/50 shadow-[0_0_10px_rgba(74,222,128,0.2)]" 
          : "bg-black/20 text-white/30 border-white/10 hover:text-white/80 hover:bg-white/10"
      }`}
    >
      <CheckCircle size={20} />
    </button>
  );
}

function BookmarkToggle({ isBookmarked, onClick }: { isBookmarked: boolean; onClick: (e: React.MouseEvent) => void }) {
  return (
    <button
      onClick={onClick}
      title={isBookmarked ? "Remove Bookmark" : "Add Bookmark"}
      className={`p-2 rounded-full transition-all border ${
        isBookmarked 
          ? "bg-amber-500/20 text-amber-300 border-amber-400/50 shadow-[0_0_10px_rgba(251,191,36,0.2)]" 
          : "bg-black/20 text-white/30 border-white/10 hover:text-amber-400/80 hover:bg-white/10"
      }`}
    >
      <Bookmark size={20} fill={isBookmarked ? "currentColor" : "none"} />
    </button>
  );
}
