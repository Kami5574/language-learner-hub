import { useState, useRef } from "react";
import { Upload, CheckCircle, AlertCircle, FileSpreadsheet } from "lucide-react";
import * as XLSX from "xlsx";
import { importVocabularyFromExcel } from "@/lib/firebaseService";

interface ParsedWord {
  word: string;
  pronunciation: string;
  meaning_vi: string;
  example: string;
  level: string;
}

export default function ImportVocab() {
  const [result, setResult] = useState<{ success: number; skipped: number } | null>(null);
  const [preview, setPreview] = useState<ParsedWord[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError("");
    setResult(null);

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const data = new Uint8Array(evt.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: "array" });
        const sheet = workbook.Sheets[workbook.SheetNames[0]];
        const rows = XLSX.utils.sheet_to_json<Record<string, string>>(sheet);

        const words: ParsedWord[] = rows
          .filter((row) => row.word)
          .map((row) => ({
            word: String(row.word || "").toLowerCase().trim(),
            pronunciation: String(row.pronunciation || ""),
            meaning_vi: String(row.meaning_vi || ""),
            example: String(row.example || ""),
            level: String(row.level || "A1").toUpperCase().trim(),
          }));

        setPreview(words.slice(0, 5));
        if (words.length === 0) {
          setError("No valid words found. Make sure columns are: word, pronunciation, meaning_vi, example, level");
          return;
        }
      } catch {
        setError("Failed to parse Excel file. Please check the format.");
      }
    };
    reader.readAsArrayBuffer(file);
  };

  const handleImport = async () => {
    const file = fileRef.current?.files?.[0];
    if (!file) return;
    setLoading(true);
    setError("");

    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        const data = new Uint8Array(evt.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: "array" });
        const sheet = workbook.Sheets[workbook.SheetNames[0]];
        const rows = XLSX.utils.sheet_to_json<Record<string, string>>(sheet);

        const words: ParsedWord[] = rows
          .filter((row) => row.word)
          .map((row) => ({
            word: String(row.word || "").toLowerCase().trim(),
            pronunciation: String(row.pronunciation || ""),
            meaning_vi: String(row.meaning_vi || ""),
            example: String(row.example || ""),
            level: String(row.level || "A1").toUpperCase().trim(),
          }));

        const res = await importVocabularyFromExcel(words);
        setResult(res);
      } catch {
        setError("Import failed. Please try again.");
      } finally {
        setLoading(false);
      }
    };
    reader.readAsArrayBuffer(file);
  };

  return (
    <div className="space-y-5">
      <div className="text-white/50 text-xs uppercase tracking-widest">📥 Import Vocabulary</div>

      <div
        className="border-2 border-dashed border-white/20 rounded-2xl p-8 text-center hover:border-amber-400/40 transition-colors cursor-pointer"
        onClick={() => fileRef.current?.click()}
      >
        <FileSpreadsheet className="mx-auto text-amber-300/60 mb-3" size={36} />
        <p className="text-white/70 text-sm">Upload Excel (.xlsx) file</p>
        <p className="text-white/30 text-xs mt-1">Columns: word, pronunciation, meaning_vi, example, level</p>
        <input ref={fileRef} type="file" accept=".xlsx,.xls" onChange={handleFile} className="hidden" />
      </div>

      {error && (
        <div className="flex items-center gap-2 text-red-300 text-sm bg-red-900/20 rounded-xl p-3 border border-red-400/20">
          <AlertCircle size={16} />
          {error}
        </div>
      )}

      {preview.length > 0 && (
        <div className="space-y-2">
          <p className="text-white/50 text-xs">Preview (first 5 rows):</p>
          <div className="space-y-1.5 max-h-48 overflow-y-auto">
            {preview.map((w, i) => (
              <div key={i} className="flex items-center gap-3 rounded-xl px-3 py-2 bg-white/5 text-sm">
                <span className="text-white font-medium">{w.word}</span>
                <span className="text-amber-200/60">{w.meaning_vi}</span>
                <span className="text-white/30 ml-auto">{w.level}</span>
              </div>
            ))}
          </div>
          <button
            onClick={handleImport}
            disabled={loading}
            className="w-full py-2.5 rounded-xl bg-amber-500/80 hover:bg-amber-500 text-white font-medium transition-all disabled:opacity-50 flex items-center justify-center gap-2"
          >
            <Upload size={16} />
            {loading ? "Importing..." : "Import to Firestore"}
          </button>
        </div>
      )}

      {result && (
        <div className="flex items-center gap-2 text-green-300 text-sm bg-green-900/20 rounded-xl p-3 border border-green-400/20">
          <CheckCircle size={16} />
          Imported {result.success} words. Skipped {result.skipped} duplicates.
        </div>
      )}

      <div className="rounded-xl p-4 bg-white/5 border border-white/10 text-xs space-y-1.5">
        <p className="text-white/60 font-medium mb-2">Excel file format example:</p>
        <div className="grid grid-cols-5 gap-1 text-white/40 font-mono text-[10px]">
          <span>word</span><span>pronunciation</span><span>meaning_vi</span><span>example</span><span>level</span>
          <span className="text-white/60">hello</span><span>/həˈloʊ/</span><span>xin chào</span><span>Hello!</span><span>A1</span>
        </div>
      </div>
    </div>
  );
}
