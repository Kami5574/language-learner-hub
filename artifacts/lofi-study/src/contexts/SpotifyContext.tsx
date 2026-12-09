import React, { createContext, useContext, useState, useEffect, useRef, ReactNode } from "react";
import { SpotifyTrack } from "@/lib/spotify";

interface SpotifyContextProps {
  currentTrack: SpotifyTrack | null;
  setCurrentTrack: (track: SpotifyTrack | null) => void;
  lineup: SpotifyTrack[];
  setLineup: (tracks: SpotifyTrack[]) => void;
  addToLineup: (track: SpotifyTrack) => void;
  removeFromLineup: (id: string) => void;
  isPlaying: boolean;
  setIsPlaying: (playing: boolean) => void;
  isLooping: boolean;
  setIsLooping: (looping: boolean) => void;
  playNextInLineup: () => void;
  spotifyController: any;
  setSpotifyController: (controller: any) => void;
  attachPlayer: (containerId: string) => void;
}

const SpotifyContext = createContext<SpotifyContextProps | undefined>(undefined);

export function SpotifyProvider({ children }: { children: ReactNode }) {
  const [currentTrack, setCurrentTrack] = useState<SpotifyTrack | null>(null);
  const [lineup, setLineup] = useState<SpotifyTrack[]>([]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLooping, setIsLooping] = useState(false);
  const [spotifyController, setSpotifyController] = useState<any>(null);

  const addToLineup = (track: SpotifyTrack) => {
    setLineup(prev => {
      if (prev.find(t => t.id === track.id)) return prev;
      return [...prev, track];
    });
  };

  const removeFromLineup = (id: string) => {
    setLineup(prev => prev.filter(t => t.id !== id));
  };

  const playNextInLineup = () => {
    if (lineup.length > 0) {
      const nextTrack = lineup[0];
      setLineup(prev => prev.slice(1));
      setCurrentTrack(nextTrack);
    } else if (!isLooping) {
      setCurrentTrack(null);
    }
  };

  const attachPlayer = (containerId: string) => {
    const container = document.getElementById(containerId);
    const wrapper = document.getElementById("spotify-persistent-wrapper");
    if (container && wrapper) {
      container.appendChild(wrapper);
    }
  };

  useEffect(() => {
    (window as any).onSpotifyIframeApiReady = (IFrameAPI: any) => {
      (window as any).SpotifyIframeApi = IFrameAPI;
    };
    if (!document.getElementById("spotify-iframe-api")) {
      const script = document.createElement("script");
      script.id = "spotify-iframe-api";
      script.src = "https://open.spotify.com/embed/iframe-api/v1";
      script.async = true;
      document.body.appendChild(script);
    }
    
    // Create persistent wrapper if not exists
    if (!document.getElementById("spotify-persistent-wrapper")) {
      const wrapper = document.createElement("div");
      wrapper.id = "spotify-persistent-wrapper";
      wrapper.style.width = "100%";
      wrapper.style.height = "100%";
      document.body.appendChild(wrapper); // Attach to body initially
    }
  }, []);

  const playNextRef = useRef(playNextInLineup);
  const isLoopingRef = useRef(isLooping);
  const currentTrackRef = useRef(currentTrack);

  useEffect(() => {
    playNextRef.current = playNextInLineup;
    isLoopingRef.current = isLooping;
    currentTrackRef.current = currentTrack;
  }, [lineup, isLooping, currentTrack]);

  useEffect(() => {
    if (!currentTrack) {
      if (spotifyController) {
        spotifyController.destroy();
        setSpotifyController(null);
      }
      setIsPlaying(false);
      return;
    }

    if (spotifyController) {
      spotifyController.loadUri(currentTrack.uri);
      setTimeout(() => {
        spotifyController.play();
      }, 500); // Đợi load uri xong rồi play
      return;
    }

    let isCancelled = false;
    const tryInit = () => {
      if (isCancelled) return;
      const IFrameAPI = (window as any).SpotifyIframeApi;
      if (!IFrameAPI) {
        setTimeout(tryInit, 200);
        return;
      }

      const wrapper = document.getElementById("spotify-persistent-wrapper");
      if (!wrapper) return;
      
      wrapper.innerHTML = `<div id="spotify-iframe"></div>`;
      const element = document.getElementById("spotify-iframe");

      const options = { uri: currentTrack.uri, width: "100%", height: "80", theme: "0" };
      IFrameAPI.createController(element, options, (EmbedController: any) => {
        if (isCancelled) {
          EmbedController.destroy();
          return;
        }
        setSpotifyController(EmbedController);
        
        let lastPosition = 0;
        let lastDuration = 0;

        EmbedController.addListener("playback_update", (e: any) => {
          setIsPlaying(!e.data.isPaused);
          
          // Auto-play next logic
          const { position, duration, isPaused } = e.data;
          
          // If we reached the end (position resets to 0 after being near the end)
          if (isPaused && position === 0 && lastPosition > 0 && lastDuration > 0 && (lastDuration - lastPosition < 2000 || lastDuration === 30000)) {
            // Track ended!
            if (isLoopingRef.current && currentTrackRef.current) {
               EmbedController.play();
            } else {
               playNextRef.current();
            }
          }
          
          if (position > 0) {
            lastPosition = position;
            lastDuration = duration;
          }
        });
      });
    };

    tryInit();

    return () => {
      isCancelled = true;
    };
  }, [currentTrack]);

  return (
    <SpotifyContext.Provider
      value={{
        currentTrack,
        setCurrentTrack,
        lineup,
        setLineup,
        addToLineup,
        removeFromLineup,
        isPlaying,
        setIsPlaying,
        isLooping,
        setIsLooping,
        playNextInLineup,
        spotifyController,
        setSpotifyController,
        attachPlayer,
      }}
    >
      {children}
    </SpotifyContext.Provider>
  );
}

export const useSpotify = () => {
  const context = useContext(SpotifyContext);
  if (!context) throw new Error("useSpotify must be used within a SpotifyProvider");
  return context;
};
