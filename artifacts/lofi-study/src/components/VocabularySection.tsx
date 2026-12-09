import { useState, useEffect } from "react";
import { Search, Volume2, BookOpen, CheckCircle } from "lucide-react";
import { getVocabularyByLevelPaginated, searchVocabulary, toggleWordLearned, VocabWord } from "@/lib/firebaseService";
import { useAuth } from "@/contexts/AuthContext";

const LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2", "ALL"];
const LEVEL_COLORS: Record<string, string> = {
  A1: "bg-green-500/20 text-green-300 border-green-400/30",
  A2: "bg-blue-500/20 text-blue-300 border-blue-400/30",
  B1: "bg-purple-500/20 text-purple-300 border-purple-400/30",
  B2: "bg-rose-500/20 text-rose-300 border-rose-400/30",
  C1: "bg-yellow-500/20 text-yellow-300 border-yellow-400/30",
  C2: "bg-indigo-500/20 text-indigo-300 border-indigo-400/30",
  ALL: "bg-sky-500/20 text-sky-300 border-sky-400/30",
};

export default function VocabularySection() {
  const { user, userProfile, refreshProfile } = useAuth();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedLevel, setSelectedLevel] = useState("A1");
  const [words, setWords] = useState<VocabWord[]>([]);
  const [searchResults, setSearchResults] = useState<VocabWord[]>([]);
  const [dictResult, setDictResult] = useState<null | {
    word: string; phonetic: string; meaning: string; example: string;
  }>(null);
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState<"sets" | "search">("sets");

  const [lastDoc, setLastDoc] = useState<any>(null);
  const [hasMore, setHasMore] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  useEffect(() => {
    loadWords(selectedLevel);
  }, [selectedLevel]);

  const loadWords = async (level: string) => {
    setLoading(true);
    const { words: newWords, lastDoc: newLastDoc, hasMore: more } = await getVocabularyByLevelPaginated(level, 30, null);
    setWords(newWords);
    setLastDoc(newLastDoc);
    setHasMore(more);
    setLoading(false);
  };

  const loadMoreWords = async () => {
    if (isLoadingMore || !hasMore) return;
    setIsLoadingMore(true);
    const { words: newWords, lastDoc: newLastDoc, hasMore: more } = await getVocabularyByLevelPaginated(selectedLevel, 30, lastDoc);
    setWords(prev => [...prev, ...newWords]);
    setLastDoc(newLastDoc);
    setHasMore(more);
    setIsLoadingMore(false);
  };

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const { scrollTop, clientHeight, scrollHeight } = e.currentTarget;
    if (scrollHeight - scrollTop <= clientHeight + 50) {
      loadMoreWords();
    }
  };

  const handleSearch = async () => {
    if (!searchQuery.trim()) return;
    setLoading(true);
    setDictResult(null);

    const local = await searchVocabulary(searchQuery);
    setSearchResults(local);

    try {
      const res = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${searchQuery.trim()}`);
      if (res.ok) {
        const data = await res.json();
        const entry = data[0];
        const def = entry?.meanings?.[0]?.definitions?.[0];
        setDictResult({
          word: entry.word,
          phonetic: entry.phonetic || entry.phonetics?.[0]?.text || "",
          meaning: def?.definition || "",
          example: def?.example || "",
        });
      }
    } catch {}

    setLoading(false);
  };

  const handleLearnWord = async (wordId: string) => {
    if (!user || !userProfile) return;
    await toggleWordLearned(user.uid, wordId, userProfile.learnedWords || [], userProfile.score || 0);
    await refreshProfile();
  };

  const isLearned = (wordId: string) => userProfile?.learnedWords?.includes(wordId) ?? false;

  const speak = (wordObj: VocabWord | string) => {
    if (typeof wordObj === "string") {
      const utterance = new SpeechSynthesisUtterance(wordObj);
      utterance.lang = "en-US";
      window.speechSynthesis.speak(utterance);
      return;
    }

    if (wordObj.audioUrl && wordObj.audioUrl !== "Updating...") {
      new Audio(wordObj.audioUrl).play().catch(() => {
        const utterance = new SpeechSynthesisUtterance(wordObj.word);
        utterance.lang = "en-US";
        window.speechSynthesis.speak(utterance);
      });
    } else {
      const utterance = new SpeechSynthesisUtterance(wordObj.word);
      utterance.lang = "en-US";
      window.speechSynthesis.speak(utterance);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex gap-2">
        {(["sets", "search"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`flex items-center gap-1.5 px-4 py-1.5 rounded-full text-sm font-medium transition-all ${
              tab === t ? "bg-amber-500/80 text-white" : "bg-white/10 text-white/70 hover:bg-white/20"
            }`}
          >
            {t === "sets" ? (
              <><span className="material-symbols-outlined text-[16px]">menu_book</span> Vocab Sets</>
            ) : (
              <><span className="material-symbols-outlined text-[16px]">search</span> Search</>
            )}
          </button>
        ))}
      </div>

      {tab === "search" && (
        <div className="space-y-4">
          <div className="flex gap-2">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSearch()}
              placeholder="Search for a word..."
              className="flex-1 px-4 py-2.5 rounded-xl bg-white/10 text-white placeholder-white/40 border border-white/20 focus:outline-none focus:border-amber-400/60"
            />
            <button
              onClick={handleSearch}
              className="px-4 py-2.5 rounded-xl bg-amber-500/80 text-white hover:bg-amber-500 transition-all"
            >
              <Search size={18} />
            </button>
          </div>

          {dictResult && (
            <div className="rounded-2xl p-4 border border-amber-400/20" style={{ background: "rgba(251,191,36,0.08)" }}>
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-white font-bold text-xl">{dictResult.word.toLowerCase()}</h3>
                  <p className="text-amber-300/80 text-sm">{dictResult.phonetic.toLowerCase()}</p>
                </div>
                <button onClick={() => speak(dictResult.word)} className="text-white/50 hover:text-amber-300 transition-colors">
                  <Volume2 size={20} />
                </button>
              </div>
              <p className="text-white/80 mt-2">{dictResult.meaning.toLowerCase()}</p>
              {dictResult.example && <p className="text-white/50 text-sm mt-1 italic">"{dictResult.example.toLowerCase()}"</p>}
            </div>
          )}

          {searchResults.length > 0 && (
            <div className="space-y-2">
              <p className="text-white/50 text-sm">From vocabulary sets:</p>
              {searchResults.map((word) => (
                <WordCard key={word.id} word={word} isLearned={isLearned(word.id)} onLearn={() => handleLearnWord(word.id)} onSpeak={() => speak(word)} />
              ))}
            </div>
          )}

          {loading && <p className="text-white/50 text-center text-sm">Searching...</p>}
        </div>
      )}

      {tab === "sets" && (
        <div className="space-y-4">
          <div className="flex gap-2 flex-wrap">
            {LEVELS.map((level) => (
              <button
                key={level}
                onClick={() => setSelectedLevel(level)}
                className={`px-4 py-1.5 rounded-full text-sm font-semibold border transition-all ${
                  selectedLevel === level ? LEVEL_COLORS[level] : "bg-white/5 text-white/50 border-white/10 hover:border-white/30"
                }`}
              >
                {level}
              </button>
            ))}
          </div>

          {loading ? (
            <p className="text-white/50 text-center text-sm py-4">Loading vocabulary...</p>
          ) : (
            <div 
              className="space-y-3 max-h-80 overflow-y-auto pr-1 pb-6" 
              onScroll={handleScroll}
              style={{ maskImage: 'linear-gradient(to bottom, black 85%, transparent 100%)', WebkitMaskImage: 'linear-gradient(to bottom, black 85%, transparent 100%)' }}
            >
              <div className="flex items-center justify-between text-xs text-white/40 px-1 border-b border-white/5 pb-2">
                <span className="uppercase tracking-wider font-semibold">
                  {selectedLevel === "ALL" ? "Total Vocabulary" : `Level ${selectedLevel}`}
                </span>
                <span className="bg-white/10 px-2 py-0.5 rounded-full">{words.length} words loaded</span>
              </div>
              <div className="space-y-2">
                {words.map((word) => (
                  <WordCard key={word.id} word={word} isLearned={isLearned(word.id)} onLearn={() => handleLearnWord(word.id)} onSpeak={() => speak(word)} />
                ))}
              </div>
              {isLoadingMore && (
                <div className="text-center py-2 text-white/40 text-sm">Loading more...</div>
              )}
              {!hasMore && words.length > 0 && (
                <div className="text-center py-2 text-white/30 text-xs">You've reached the end of the list.</div>
              )}
              {words.length === 0 && (
                <p className="text-white/40 text-sm text-center py-4">No vocabulary found for this level. Import from Excel!</p>
              )}
            </div>
          )}

          {userProfile && (
            <div className="text-right text-xs text-white/40">
              {userProfile.wordsLearned || 0} words learned total
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function WordCard({ word, isLearned, onLearn, onSpeak }: {
  word: VocabWord; isLearned: boolean;
  onLearn: () => void; onSpeak: () => void;
}) {
  const LEVEL_COLORS: Record<string, string> = {
    A1: "bg-green-500/20 text-green-300",
    A2: "bg-blue-500/20 text-blue-300",
    B1: "bg-purple-500/20 text-purple-300",
    B2: "bg-rose-500/20 text-rose-300",
  };

  return (
    <div className={`rounded-xl p-3 border transition-all ${
      isLearned ? "border-green-400/30 bg-green-500/5" : "border-white/10 bg-white/5 hover:bg-white/8"
    }`}>
      <div className="flex items-start justify-between">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-white font-medium">{word.word.toLowerCase()}</span>
            <span className="text-white/40 text-xs">{word.pronunciation.toLowerCase()}</span>
            <span className="text-amber-200/50 italic text-[10px] px-1.5 py-0.5 rounded-full border border-amber-200/20 uppercase">
              {word.partOfSpeech || "noun"}
            </span>
            <span className={`text-xs px-1.5 py-0.5 rounded-full ${LEVEL_COLORS[word.level] || "bg-gray-500/20 text-gray-300"}`}>
              {word.level}
            </span>
          </div>
          <p className="text-amber-100/90 text-sm">{word.meaning_en.toLowerCase()}</p>
        </div>
        <div className="flex gap-2 ml-2 flex-shrink-0 items-center">
          {word.audioUrl === "Updating..." ? (
            <span className="text-white/20 text-[10px] font-bold tracking-wider px-2 border border-white/10 rounded-md py-1">Updating...</span>
          ) : (
            <button onClick={onSpeak} className="text-amber-400 hover:text-amber-300 transition-colors p-1.5 hover:bg-white/5 rounded-lg">
              <Volume2 size={16} />
            </button>
          )}
          <button
            onClick={onLearn}
            className={`transition-colors p-1.5 rounded-lg ${isLearned ? "text-green-400 bg-green-400/10" : "text-white/30 hover:text-green-400 hover:bg-white/5"}`}
          >
            <CheckCircle size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
