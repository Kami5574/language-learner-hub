import { useState } from "react";
import { Gamepad2, RectangleHorizontal, Waypoints } from "lucide-react";
import CardFlipGame from "./CardFlipGame";
import MatchingGame from "./MatchingGame";

type GameMode = "menu" | "cardflip" | "matching";

export default function GamesSection() {
  const [activeMode, setActiveMode] = useState<GameMode>("menu");

  if (activeMode === "cardflip") {
    return <CardFlipGame onBack={() => setActiveMode("menu")} />;
  }

  if (activeMode === "matching") {
    return <MatchingGame onBack={() => setActiveMode("menu")} />;
  }

  return (
    <div className="flex flex-col h-full items-center p-6">
      <div className="flex flex-col items-center mb-10 mt-4">
        <Gamepad2 size={48} className="text-amber-500/50 mb-3" />
        <h2 className="text-2xl font-bold text-white mb-2">Learning Games</h2>
        <p className="text-white/50 text-center max-w-sm">Practice your vocabulary with our interactive games.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full max-w-2xl">
        <div 
          onClick={() => setActiveMode("cardflip")}
          className="group relative cursor-pointer overflow-hidden rounded-3xl border border-white/10 bg-white/5 p-6 hover:bg-white/10 transition-all"
        >
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-amber-400 to-orange-500 opacity-0 group-hover:opacity-100 transition-opacity" />
          <div className="mb-4 inline-flex items-center justify-center rounded-2xl bg-amber-500/20 p-3 text-amber-300">
            <RectangleHorizontal size={28} />
          </div>
          <h3 className="text-xl font-bold text-white mb-2 group-hover:text-amber-200 transition-colors">Card Flip</h3>
          <p className="text-white/60 text-sm">Review vocabulary with classic flashcards. Flip to see meaning and pronunciation.</p>
        </div>

        <div 
          onClick={() => setActiveMode("matching")}
          className="group relative cursor-pointer overflow-hidden rounded-3xl border border-white/10 bg-white/5 p-6 hover:bg-white/10 transition-all"
        >
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-rose-400 to-red-500 opacity-0 group-hover:opacity-100 transition-opacity" />
          <div className="mb-4 inline-flex items-center justify-center rounded-2xl bg-rose-500/20 p-3 text-rose-300">
            <Waypoints size={28} />
          </div>
          <h3 className="text-xl font-bold text-white mb-2 group-hover:text-rose-200 transition-colors">Matching Game</h3>
          <p className="text-white/60 text-sm">Test your memory by matching words to their correct meaning and earn score points.</p>
        </div>
      </div>
    </div>
  );
}
