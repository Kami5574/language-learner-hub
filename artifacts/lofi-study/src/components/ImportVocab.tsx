import { useState, useRef } from "react";
import { CheckCircle, AlertCircle, FileSpreadsheet, Loader2 } from "lucide-react";
import * as XLSX from "xlsx";
import { importVocabularyFromExcel, VocabWord } from "@/lib/firebaseService";

export default function ImportVocab({ onImportingChange }: { onImportingChange?: (loading: boolean) => void }) {
  const [result, setResult] = useState<{ success: number; skipped: number; updated: number; aborted?: boolean } | null>(null);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState({ current: 0, total: 0 });
  const [error, setError] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef(false);

  const [manualWord, setManualWord] = useState({
    word: "",
    pronunciation: "",
    audioUrl: "",
    meaning_en: "",
    partOfSpeech: "noun",
    level: "A1"
  });

  const handleManualSubmit = async () => {
    if (!manualWord.word.trim()) {
      setError("Word is required for manual import.");
      return;
    }
    setLoading(true);
    setError("");
    setResult(null);
    if (onImportingChange) onImportingChange(true);
    
    try {
      const res = await importVocabularyFromExcel([{
        word: manualWord.word.toLowerCase().trim(),
        pronunciation: manualWord.pronunciation.toLowerCase().trim(),
        audioUrl: manualWord.audioUrl.trim() || "Updating...",
        meaning_en: manualWord.meaning_en.toLowerCase().trim(),
        partOfSpeech: manualWord.partOfSpeech.toLowerCase().trim(),
        level: manualWord.level.toUpperCase().trim()
      }]);
      setResult(res);
      setManualWord({ word: "", pronunciation: "", audioUrl: "", meaning_en: "", partOfSpeech: "noun", level: "A1" });
    } catch {
      setError("Failed to manual import.");
    } finally {
      setLoading(false);
      if (onImportingChange) onImportingChange(false);
    }
  };

  const handleCancel = () => {
    abortRef.current = true;
  };

  const processFile = (file: File) => {
    setError("");
    setResult(null);
    setLoading(true);
    abortRef.current = false;
    if (onImportingChange) onImportingChange(true);
    setProgress({ current: 0, total: 0 });

    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        const data = new Uint8Array(evt.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: "array" });
        const sheet = workbook.Sheets[workbook.SheetNames[0]];
        const rows = XLSX.utils.sheet_to_json<any[]>(sheet, { header: 1 });

        const dataRows = rows.slice(1); // skip header
        const words: Omit<VocabWord, "id">[] = dataRows
          .filter((row) => row[0]) // Column A must exist
          .map((row) => {
            let audio = String(row[2] || "Updating...").trim();
            let meaning = String(row[3] || "").trim();
            let pos = String(row[4] || "noun").toLowerCase().trim();
            let level = String(row[5] || "A1").toUpperCase().trim();

            const rawPos = String(row[4] || "").trim();
            const rawLevel = String(row[5] || "").trim();
            const isLevel = (s: string) => ["A1", "A2", "B1", "B2", "C1", "C2"].includes(s.toUpperCase());

            // Check if they skipped Audio column (leaving 5 columns), Level lands in Column E (index 4)
            if (isLevel(rawPos) && !rawLevel) {
              level = rawPos.toUpperCase();
              pos = String(row[3] || "noun").toLowerCase().trim();
              meaning = String(row[2] || "").trim();
              audio = "Updating...";
            }

            return {
              word: String(row[0] || "").toLowerCase().trim(),
              pronunciation: String(row[1] || "").toLowerCase().trim(),
              audioUrl: audio,
              meaning_en: meaning.toLowerCase(),
              partOfSpeech: pos,
              level: level,
            };
          });

        if (words.length === 0) {
          setError("No valid words found in the Excel file.");
          setLoading(false);
          if (onImportingChange) onImportingChange(false);
          return;
        }

        setProgress({ current: 0, total: words.length });

        const res = await importVocabularyFromExcel(words, (current, total) => {
          setProgress({ current, total });
        }, () => abortRef.current);
        setResult(res);
      } catch {
        setError("Failed to parse Excel file or import to Firestore.");
      } finally {
        setLoading(false);
        if (onImportingChange) onImportingChange(false);
        if (fileRef.current) fileRef.current.value = ""; // reset file input
      }
    };
    reader.readAsArrayBuffer(file);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (loading) return;
    
    const file = e.dataTransfer.files?.[0];
    if (file) {
      if (!file.name.match(/\.(xlsx|xls)$/i)) {
        setError("Please drop a valid Excel file (.xlsx, .xls)");
        return;
      }
      processFile(file);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2 text-white/50 text-xs uppercase tracking-widest">
        <span className="material-symbols-outlined text-[16px]">download</span> Auto-Sync Vocabulary
      </div>

      <div
        className={`border-2 border-dashed rounded-2xl p-8 text-center transition-all cursor-pointer relative group ${
          isDragging ? "border-amber-400 bg-amber-500/10 scale-[1.02]" : "border-white/20 hover:border-amber-400/40"
        }`}
        onClick={() => !loading && fileRef.current?.click()}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        {loading ? (
          <div className="flex flex-col items-center justify-center w-full max-w-sm mx-auto">
             <Loader2 className="mx-auto text-amber-500 mb-4 animate-spin" size={36} />
             <p className="text-amber-500 font-medium mb-3">Syncing to Firestore...</p>
             {progress.total > 0 && (
               <div className="w-full space-y-2">
                 <div className="flex justify-between text-xs text-amber-400/80 font-medium px-1">
                   <span>{Math.round((progress.current / progress.total) * 100)}%</span>
                   <span>{progress.current} / {progress.total} words</span>
                 </div>
                 <div className="w-full h-2 bg-amber-900/40 rounded-full overflow-hidden border border-amber-500/20">
                   <div 
                     className="h-full bg-gradient-to-r from-amber-500 to-amber-300 transition-all duration-300 ease-out"
                     style={{ width: `${(progress.current / Math.max(progress.total, 1)) * 100}%` }}
                   />
                 </div>
                 <button
                   onClick={(e) => { e.stopPropagation(); handleCancel(); }}
                   className="mt-4 w-full py-2 rounded-xl border border-red-500/30 text-red-400 hover:bg-red-500/10 hover:border-red-400/50 hover:text-red-300 text-sm font-medium transition-all"
                 >
                   Cancel & Undo
                 </button>
               </div>
             )}
          </div>
        ) : (
          <>
            <FileSpreadsheet className="mx-auto text-amber-300/60 mb-3 group-hover:scale-110 transition-transform" size={36} />
            <p className="text-white/70 font-medium">Click or Drag & Drop to Upload Excel (.xlsx)</p>
            <p className="text-white/40 text-xs mt-2">Col A: Word | Col B: Pronunciation | Col C: Audio Link</p>
            <p className="text-white/40 text-xs mt-1">Col D: Meaning (EN) | Col E: Part of Speech | Col F: Level</p>
          </>
        )}
        <input ref={fileRef} type="file" accept=".xlsx,.xls" onChange={handleFileChange} className="hidden" />
      </div>

      <div className="mt-8 border border-white/10 bg-white/5 rounded-2xl p-6">
        <h3 className="text-white/80 font-semibold mb-4 text-sm uppercase tracking-wider">Manual Import</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="block text-white/50 text-xs mb-1">Word *</label>
            <input 
              type="text" 
              value={manualWord.word} 
              onChange={e => setManualWord({...manualWord, word: e.target.value})}
              className="w-full bg-black/20 border border-white/10 rounded-xl px-3 py-2 text-white text-sm focus:outline-none focus:border-amber-500/50" 
              placeholder="e.g. apple"
            />
          </div>
          <div>
            <label className="block text-white/50 text-xs mb-1">Pronunciation</label>
            <input 
              type="text" 
              value={manualWord.pronunciation} 
              onChange={e => setManualWord({...manualWord, pronunciation: e.target.value})}
              className="w-full bg-black/20 border border-white/10 rounded-xl px-3 py-2 text-white text-sm focus:outline-none focus:border-amber-500/50" 
              placeholder="e.g. /ˈæp.əl/"
            />
          </div>
          <div>
            <label className="block text-white/50 text-xs mb-1">Audio Link</label>
            <input 
              type="text" 
              value={manualWord.audioUrl} 
              onChange={e => setManualWord({...manualWord, audioUrl: e.target.value})}
              className="w-full bg-black/20 border border-white/10 rounded-xl px-3 py-2 text-white text-sm focus:outline-none focus:border-amber-500/50" 
              placeholder="e.g. https://..."
            />
          </div>
          <div>
            <label className="block text-white/50 text-xs mb-1">Meaning (EN)</label>
            <input 
              type="text" 
              value={manualWord.meaning_en} 
              onChange={e => setManualWord({...manualWord, meaning_en: e.target.value})}
              className="w-full bg-black/20 border border-white/10 rounded-xl px-3 py-2 text-white text-sm focus:outline-none focus:border-amber-500/50" 
              placeholder="e.g. A fruit..."
            />
          </div>
          <div>
            <label className="block text-white/50 text-xs mb-1">Part of Speech</label>
            <select
              value={manualWord.partOfSpeech}
              onChange={e => setManualWord({...manualWord, partOfSpeech: e.target.value})}
              className="w-full bg-black/20 border border-white/10 rounded-xl px-3 py-2 text-white text-sm focus:outline-none focus:border-amber-500/50 appearance-none"
            >
              <option value="noun" className="bg-neutral-900">Noun</option>
              <option value="verb" className="bg-neutral-900">Verb</option>
              <option value="adjective" className="bg-neutral-900">Adjective</option>
              <option value="adverb" className="bg-neutral-900">Adverb</option>
              <option value="pronoun" className="bg-neutral-900">Pronoun</option>
              <option value="preposition" className="bg-neutral-900">Preposition</option>
              <option value="conjunction" className="bg-neutral-900">Conjunction</option>
              <option value="interjection" className="bg-neutral-900">Interjection</option>
            </select>
          </div>
          <div>
            <label className="block text-white/50 text-xs mb-1">Level</label>
            <select
              value={manualWord.level}
              onChange={e => setManualWord({...manualWord, level: e.target.value})}
              className="w-full bg-black/20 border border-white/10 rounded-xl px-3 py-2 text-white text-sm focus:outline-none focus:border-amber-500/50 appearance-none"
            >
              <option value="A1" className="bg-neutral-900">A1</option>
              <option value="A2" className="bg-neutral-900">A2</option>
              <option value="B1" className="bg-neutral-900">B1</option>
              <option value="B2" className="bg-neutral-900">B2</option>
              <option value="C1" className="bg-neutral-900">C1</option>
              <option value="C2" className="bg-neutral-900">C2</option>
            </select>
          </div>
        </div>
        <button 
          onClick={handleManualSubmit}
          disabled={loading}
          className="mt-5 w-full bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 font-medium py-2 rounded-xl transition-all border border-amber-500/30 disabled:opacity-50"
        >
          {loading ? 'Saving...' : 'Save Word'}
        </button>
      </div>

      {error && (
        <div className="flex items-center gap-2 text-red-300 text-sm bg-red-900/20 rounded-xl p-3 border border-red-400/20">
          <AlertCircle size={16} />
          {error}
        </div>
      )}

      {result && result.aborted && (
        <div className="flex items-center gap-2 text-amber-300 text-sm bg-amber-900/20 rounded-xl p-3 border border-amber-400/20 animate-in fade-in duration-300">
          <AlertCircle className="flex-shrink-0" size={16} />
          <span>Upload canceled! Any imported words have been successfully undone.</span>
        </div>
      )}

      {result && !result.aborted && (
        <div className="flex flex-col gap-2 text-green-300 text-sm bg-green-900/20 rounded-xl p-4 border border-green-400/20 animate-in fade-in duration-300">
          <div className="flex items-center gap-2 font-medium">
            <CheckCircle className="flex-shrink-0" size={18} />
            <span>Successfully synced!</span>
          </div>
          <ul className="list-disc pl-7 text-green-200/80 space-y-0.5 mt-1 text-xs">
            <li><b>{result.success}</b> new words added.</li>
            <li><b>{result.updated}</b> existing words updated.</li>
            <li><b>{result.skipped}</b> rows skipped/failed.</li>
          </ul>
        </div>
      )}
    </div>
  );
}
