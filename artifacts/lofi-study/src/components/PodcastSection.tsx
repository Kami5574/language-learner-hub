import { useState, useEffect } from "react";
import { Search, Plus, Bookmark, Play, Repeat, Trash2, ListMusic } from "lucide-react";
import { searchSpotify, SpotifyTrack } from "@/lib/spotify";
import { useSpotify } from "@/contexts/SpotifyContext";
import { useAuth } from "@/contexts/AuthContext";
import { updateDynamicIslandData } from "@/lib/firebaseService";

export default function PodcastSection({ onMusicStateChange }: { onMusicStateChange?: (isActive: boolean) => void }) {
  const { user, userProfile } = useAuth();
  const { 
    currentTrack, setCurrentTrack, 
    lineup, addToLineup, removeFromLineup, 
    isPlaying, isLooping, setIsLooping, 
    attachPlayer 
  } = useSpotify();

  const [query, setQuery] = useState("");
  const [spotifyResults, setSpotifyResults] = useState<SpotifyTrack[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [offset, setOffset] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  
  const [bookmarkedTracks, setBookmarkedTracks] = useState<SpotifyTrack[]>([]);
  const [activeTab, setActiveTab] = useState<"search" | "bookmarks">("search");

  useEffect(() => {
    if (userProfile?.bookmarkedSpotifyTracks) {
      setBookmarkedTracks(userProfile.bookmarkedSpotifyTracks);
    }
  }, [userProfile]);

  useEffect(() => {
    onMusicStateChange?.(isPlaying);
  }, [isPlaying, onMusicStateChange]);

  useEffect(() => {
    attachPlayer("spotify-player-container-main");
  }, [attachPlayer]);

  const saveBookmarksToFirebase = async (tracks: SpotifyTrack[]) => {
    if (!user) return;
    await updateDynamicIslandData(user.uid, {
      bookmarkedSpotifyTracks: tracks
    });
  };

  const toggleBookmark = (track: SpotifyTrack) => {
    let updated: SpotifyTrack[];
    if (bookmarkedTracks.find(t => t.id === track.id)) {
      updated = bookmarkedTracks.filter(t => t.id !== track.id);
    } else {
      updated = [...bookmarkedTracks, track];
    }
    setBookmarkedTracks(updated);
    saveBookmarksToFirebase(updated);
  };

  const handleSearch = async () => {
    if (!query.trim()) return;
    setLoading(true);
    setOffset(0);
    const tracks = await searchSpotify(query, 0, 10);
    setSpotifyResults(tracks);
    setHasMore(tracks.length === 10);
    setLoading(false);
    setActiveTab("search");
  };

  const handleLoadMore = async () => {
    if (loadingMore || !hasMore || !query.trim() || activeTab === "bookmarks") return;
    setLoadingMore(true);
    const nextOffset = offset + 10;
    const moreTracks = await searchSpotify(query, nextOffset, 10);
    if (moreTracks.length > 0) {
      setSpotifyResults(prev => [...prev, ...moreTracks]);
      setOffset(nextOffset);
    }
    setHasMore(moreTracks.length === 10);
    setLoadingMore(false);
  };

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const { scrollTop, clientHeight, scrollHeight } = e.currentTarget;
    if (scrollHeight - scrollTop <= clientHeight + 50) {
      handleLoadMore();
    }
  };

  const displayedTracks = activeTab === "search" ? spotifyResults : bookmarkedTracks;

  return (
    <div className="space-y-4">
      {/* Spotify Media Player (Top) */}
      <div className={`rounded-xl overflow-hidden shadow-2xl bg-black/40 transition-all duration-300 ${currentTrack ? "h-[80px]" : "h-0"}`}>
        <div id="spotify-player-container-main" className="w-full h-full"></div>
      </div>
      
      {currentTrack && (
        <div className="flex justify-end mb-2">
          <button 
            onClick={() => setIsLooping(!isLooping)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
              isLooping ? "bg-amber-500 text-black" : "bg-white/10 text-white/70 hover:bg-white/20"
            }`}
          >
            <Repeat size={14} /> Loop {isLooping ? "ON" : "OFF"}
          </button>
        </div>
      )}

      {/* Two Column Layout */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Left Column: Search & Results */}
        <div className="space-y-4">
          <div className="flex gap-2">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSearch()}
              placeholder="Search Spotify..."
              className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder-white/40 focus:outline-none focus:border-amber-500/50 transition-colors"
            />
            <button
              onClick={handleSearch}
              disabled={loading}
              className="bg-amber-500/80 hover:bg-amber-500 text-white px-4 rounded-xl transition-colors flex items-center justify-center disabled:opacity-50"
            >
              <Search size={16} />
            </button>
          </div>

          <div className="flex gap-2 border-b border-white/10 pb-2">
            <button 
              onClick={() => setActiveTab("search")}
              className={`text-xs font-bold px-3 py-1.5 rounded-lg transition-colors ${activeTab === "search" ? "bg-white/10 text-white" : "text-white/50 hover:text-white"}`}
            >
              Results
            </button>
            <button 
              onClick={() => setActiveTab("bookmarks")}
              className={`text-xs font-bold px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1 ${activeTab === "bookmarks" ? "bg-white/10 text-white" : "text-white/50 hover:text-white"}`}
            >
              <Bookmark size={12} /> Bookmarks
            </button>
          </div>

          <div 
            className="space-y-2 max-h-[360px] overflow-y-auto custom-scrollbar pr-1 pb-6" 
            onScroll={handleScroll}
          >
            {loading && activeTab === "search" && <p className="text-white/50 text-xs text-center py-2">Searching...</p>}
            {!loading && displayedTracks.length === 0 && (
              <p className="text-white/50 text-xs text-center py-2">
                {activeTab === "search" ? (query ? "No results found" : "Type to search") : "No bookmarks yet"}
              </p>
            )}
            
            {displayedTracks.map((track) => (
              <div key={track.id} className="w-full flex items-center gap-3 p-2 rounded-xl transition-all border border-white/10 bg-white/5 hover:bg-white/10 group">
                <button 
                  onClick={() => setCurrentTrack(track)}
                  className="relative flex-shrink-0 cursor-pointer"
                >
                  {track.album?.images?.[0]?.url ? (
                    <img src={track.album.images[0].url} alt="" className="w-12 h-12 rounded-md object-cover" />
                  ) : (
                    <div className="w-12 h-12 rounded-md bg-white/10 flex items-center justify-center">
                      <ListMusic size={20} className="text-white/30" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center rounded-md transition-opacity">
                    <Play size={20} className="text-white" />
                  </div>
                </button>
                
                <div className="flex-1 overflow-hidden">
                  <p className="text-sm font-medium text-white truncate">{track.name}</p>
                  <p className="text-xs text-white/50 truncate">
                    {track.artists.map(a => a.name).join(", ")}
                  </p>
                </div>

                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button 
                    onClick={() => toggleBookmark(track)}
                    className="p-2 bg-white/5 hover:bg-white/20 rounded-lg text-amber-200 transition-colors"
                    title={bookmarkedTracks.find(t => t.id === track.id) ? "Remove Bookmark" : "Add Bookmark"}
                  >
                    <Bookmark size={14} className={bookmarkedTracks.find(t => t.id === track.id) ? "fill-amber-200" : ""} />
                  </button>
                  <button 
                    onClick={() => addToLineup(track)}
                    className="p-2 bg-amber-500/20 hover:bg-amber-500/40 text-amber-400 rounded-lg transition-colors"
                    title="Add to Lineup"
                  >
                    <Plus size={14} />
                  </button>
                </div>
              </div>
            ))}
            {loadingMore && activeTab === "search" && <p className="text-white/40 text-xs text-center py-2">Loading more...</p>}
          </div>
        </div>

        {/* Right Column: Lineup */}
        <div className="bg-white/5 border border-white/10 rounded-2xl p-4 flex flex-col h-[500px]">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-white flex items-center gap-2 uppercase tracking-widest">
              <ListMusic size={16} className="text-amber-400" /> Lineup
            </h3>
            <div className="flex items-center gap-2">
              {lineup.length > 0 && (
                <button
                  onClick={() => playNextInLineup()}
                  className="bg-amber-500 hover:bg-amber-400 text-black text-xs font-bold px-3 py-1.5 rounded-lg flex items-center gap-1 transition-colors"
                >
                  <Play size={12} fill="currentColor" /> Play Lineup
                </button>
              )}
              <span className="text-xs bg-white/10 px-2 py-1 rounded-full text-white/70">
                {lineup.length} tracks
              </span>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto custom-scrollbar space-y-2 pr-1">
            {lineup.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-white/30 text-xs text-center gap-2">
                <ListMusic size={32} className="opacity-20 mb-2" />
                <p>Lineup is empty.</p>
                <p>Click + on a track to queue it here.</p>
              </div>
            ) : (
              lineup.map((track, idx) => (
                <div key={track.id + idx} className="flex items-center gap-3 p-2 rounded-xl border border-white/5 bg-black/20 group hover:bg-white/5 transition-colors">
                  <span className="text-xs text-white/30 w-4 font-mono">{idx + 1}</span>
                  <div 
                    className="flex-1 overflow-hidden cursor-pointer" 
                    onClick={() => {
                      setCurrentTrack(track);
                      removeFromLineup(track.id);
                    }}
                  >
                    <p className="text-sm font-medium text-white truncate group-hover:text-amber-200 transition-colors">{track.name}</p>
                    <p className="text-[10px] text-white/50 truncate">
                      {track.artists.map(a => a.name).join(", ")}
                    </p>
                  </div>
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      removeFromLineup(track.id);
                    }}
                    className="opacity-0 group-hover:opacity-100 p-1.5 hover:bg-white/10 text-white/40 hover:text-red-400 rounded-md transition-all"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
