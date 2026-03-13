import { useState, useRef } from "react";
import { Play, Pause, Music2 } from "lucide-react";
import { podcasts } from "@/lib/mockData";

const LEVEL_COLORS: Record<string, string> = {
  A1: "bg-green-500/20 text-green-300",
  A2: "bg-blue-500/20 text-blue-300",
  B1: "bg-purple-500/20 text-purple-300",
  B2: "bg-rose-500/20 text-rose-300",
};

export default function PodcastSection() {
  const [playingId, setPlayingId] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const handlePlay = (podcast: typeof podcasts[0]) => {
    if (playingId === podcast.id) {
      audioRef.current?.pause();
      setPlayingId(null);
      return;
    }

    if (audioRef.current) {
      audioRef.current.pause();
    }

    const audio = new Audio(podcast.audioUrl);
    audio.play().catch(() => {});
    audio.onended = () => setPlayingId(null);
    audioRef.current = audio;
    setPlayingId(podcast.id);
  };

  return (
    <div className="space-y-3">
      <div className="text-white/50 text-xs uppercase tracking-widest mb-1">🎧 English Podcasts</div>
      {podcasts.map((podcast) => (
        <div
          key={podcast.id}
          className={`rounded-2xl p-4 border transition-all ${
            playingId === podcast.id
              ? "border-amber-400/40 bg-amber-500/10"
              : "border-white/10 bg-white/5 hover:bg-white/8"
          }`}
        >
          <div className="flex items-start gap-3">
            <button
              onClick={() => handlePlay(podcast)}
              className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 transition-all ${
                playingId === podcast.id
                  ? "bg-amber-500/80 text-white"
                  : "bg-white/10 text-white/70 hover:bg-white/20"
              }`}
            >
              {playingId === podcast.id ? <Pause size={16} /> : <Play size={16} />}
            </button>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h4 className="text-white font-medium text-sm">{podcast.title}</h4>
                <span className={`text-xs px-1.5 py-0.5 rounded-full ${LEVEL_COLORS[podcast.level] || ""}`}>
                  {podcast.level}
                </span>
              </div>
              <p className="text-white/50 text-xs mt-0.5 line-clamp-2">{podcast.description}</p>
              <div className="flex items-center gap-2 mt-1.5">
                <Music2 size={10} className="text-white/30" />
                <span className="text-white/30 text-xs">{podcast.duration}</span>
                {playingId === podcast.id && (
                  <span className="text-amber-300 text-xs animate-pulse">▶ Playing</span>
                )}
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
