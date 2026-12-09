import { useState, useEffect, useRef } from "react";
import { Cloud, Sun, CloudRain, Snowflake, CheckSquare, Trash2, MapPin, X, Plus } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/contexts/AuthContext";
import { useSpotify } from "@/contexts/SpotifyContext";
import { updateDynamicIslandData } from "@/lib/firebaseService";

export default function DynamicIsland() {
  const { user, userProfile, refreshProfile } = useAuth();
  const { currentTrack, isPlaying } = useSpotify();
  const [expanded, setExpanded] = useState(false);
  const [weather, setWeather] = useState<{ location: string; temperature: number; humidity: number; code: number } | null>(null);
  const [time, setTime] = useState("");
  const [date, setDate] = useState("");
  const [notes, setNotes] = useState<{ id: string; text: string }[]>(Array.isArray(userProfile?.dynamicNotes) ? userProfile.dynamicNotes : []);
  const [todos, setTodos] = useState<{ id: string; text: string; completed: boolean; deadline?: string }[]>(userProfile?.dynamicTodos || []);
  const [newNote, setNewNote] = useState("");
  const [newTodo, setNewTodo] = useState("");
  const [newDeadline, setNewDeadline] = useState("");
  const islandRef = useRef<HTMLDivElement>(null);

  // Sync state from profile on load
  useEffect(() => {
    if (userProfile) {
      setNotes(Array.isArray(userProfile.dynamicNotes) ? userProfile.dynamicNotes : []);
      setTodos(userProfile.dynamicTodos || []);
    }
  }, [userProfile]);

  // Handle outside click to collapse
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (islandRef.current && !islandRef.current.contains(event.target as Node)) {
        setExpanded(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Update UTC Time & Date
  useEffect(() => {
    const timer = setInterval(() => {
      const now = new Date();
      const h = String(now.getHours()).padStart(2, "0");
      const m = String(now.getMinutes()).padStart(2, "0");
      const s = String(now.getSeconds()).padStart(2, "0");
      setTime(`${h}:${m}:${s}`);

      const d = String(now.getDate()).padStart(2, "0");
      const mo = String(now.getMonth() + 1).padStart(2, "0");
      const y = now.getFullYear();
      setDate(`${d}-${mo}-${y}`);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Fetch Weather
  useEffect(() => {
    async function layThoiTietTheoInternet() {
      try {
        // Using geojs for HTTPS compatibility
        const ipResponse = await fetch("https://get.geojs.io/v1/ip/geo.json", { cache: "no-store" });
        const ipData = await ipResponse.json();
        
        const lat = ipData.latitude;
        const lon = ipData.longitude;
        const city = ipData.city;

        const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,weather_code`;
        const weatherResponse = await fetch(weatherUrl, { cache: "no-store" });
        const weatherData = await weatherResponse.json();
        const hienTai = weatherData.current;

        setWeather({
          location: city,
          temperature: hienTai.temperature_2m,
          humidity: hienTai.relative_humidity_2m,
          code: hienTai.weather_code
        });
      } catch (error) {
        console.error("Error fetching weather:", error);
      }
    }
    layThoiTietTheoInternet();
  }, []);

  const getWeatherIcon = (code: number) => {
    if (code === 0) return <Sun size={14} className="text-yellow-400" />;
    if (code >= 1 && code <= 3) return <Cloud size={14} className="text-gray-300" />;
    if (code >= 51 && code <= 67) return <CloudRain size={14} className="text-blue-400" />;
    if (code >= 71 && code <= 77) return <Snowflake size={14} className="text-white" />;
    return <Cloud size={14} className="text-gray-300" />;
  };

  const saveToFirebase = async (newNotes: any[], newTodos: any[]) => {
    if (!user) return;
    await updateDynamicIslandData(user.uid, {
      dynamicNotes: newNotes,
      dynamicTodos: newTodos
    });
    refreshProfile();
  };

  const addNote = () => {
    if (!newNote.trim()) return;
    const item = { id: Date.now().toString(), text: newNote };
    const updated = [...notes, item];
    setNotes(updated);
    setNewNote("");
    saveToFirebase(updated, todos);
  };

  const deleteNote = (id: string) => {
    const updated = notes.filter(n => n.id !== id);
    setNotes(updated);
    saveToFirebase(updated, todos);
  };

  const addTodo = () => {
    if (!newTodo.trim()) return;
    const item = { id: Date.now().toString(), text: newTodo, completed: false, deadline: newDeadline || undefined };
    const updated = [...todos, item];
    setTodos(updated);
    setNewTodo("");
    setNewDeadline("");
    saveToFirebase(notes, updated);
  };

  const toggleTodo = (id: string) => {
    const updated = todos.map(t => t.id === id ? { ...t, completed: !t.completed } : t);
    setTodos(updated);
    saveToFirebase(notes, updated);
  };

  const deleteTodo = (id: string) => {
    const updated = todos.filter(t => t.id !== id);
    setTodos(updated);
    saveToFirebase(notes, updated);
  };

  return (
    <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 flex justify-center items-start">
      <motion.div 
        layout
        ref={islandRef}
        onClick={() => {
          if (!expanded) {
            setExpanded(true);
          }
        }}
        className={`bg-black/60 backdrop-blur-xl border border-white/10 overflow-hidden shadow-2xl rounded-3xl ${
          expanded ? "w-[380px] p-5 cursor-default" : "h-10 px-4 cursor-pointer hover:bg-black/80 flex items-center justify-center"
        }`}
        transition={{ type: "spring", stiffness: 300, damping: 25 }}
      >
        <AnimatePresence mode="wait">
        {!expanded ? (
          <motion.div 
            key="collapsed"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="flex items-center gap-3 text-xs font-medium whitespace-nowrap"
          >
            {weather ? (
              <div className="flex items-center gap-1.5 text-amber-200">
                {getWeatherIcon(weather.code)}
                <span>{weather.temperature}°C</span>
              </div>
            ) : (
              <span className="text-white/40 text-[10px]">Weather...</span>
            )}
            <div className="w-px h-3 bg-white/20"></div>
            <span className="font-mono text-white tracking-wider">{time || "--:--:--"}</span>
            <div className="w-px h-3 bg-white/20"></div>
            <span className="text-white/70">{date || "--/--/----"}</span>
            {currentTrack && (
              <>
                <div className="w-px h-3 bg-white/20"></div>
                <span className="text-amber-200">
                  {isPlaying ? "Playing:" : "Paused:"} "{currentTrack.name}" by {currentTrack.artists.map(a => a.name).join(", ")}
                </span>
              </>
            )}
          </motion.div>
        ) : (
          <motion.div 
            key="expanded"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="w-full flex flex-col gap-4"
          >
            <div className="flex justify-between items-center border-b border-white/10 pb-2">
              <div className="flex items-center gap-2">
                {weather ? getWeatherIcon(weather.code) : <MapPin size={16} />}
                <div className="text-sm">
                  <span className="font-bold text-amber-200">{weather?.location || "Location"}</span>
                  <span className="text-white/50 text-xs ml-2">{weather?.temperature}°C</span>
                </div>
              </div>
              <div className="flex items-center gap-2 text-xs font-mono">
                <span>{time}</span>
                <button onClick={(e) => { e.stopPropagation(); setExpanded(false); }} className="p-1 hover:bg-white/10 rounded-full ml-2">
                  <X size={16} className="text-white/50" />
                </button>
              </div>
            </div>



            {/* Take Note */}
            <div>
              <p className="text-[10px] uppercase tracking-widest text-white/40 mb-1">Take Note</p>
              <div className="flex flex-col gap-2">
                <div className="flex flex-col gap-2 mb-2 p-2 bg-white/5 border border-white/10 rounded-xl">
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={newNote}
                      onChange={(e) => setNewNote(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && addNote()}
                      placeholder="Write something down..."
                      className="bg-transparent text-sm text-white placeholder-white/30 outline-none w-full"
                    />
                    <button onClick={addNote} className="bg-amber-500 text-black p-1.5 rounded-lg hover:bg-amber-400">
                      <Plus size={14} />
                    </button>
                  </div>
                </div>
                <div className="max-h-32 overflow-y-auto space-y-1 custom-scrollbar pr-1">
                  {notes.map(n => (
                    <div key={n.id} className="flex items-start gap-2 group p-2 hover:bg-white/5 rounded-lg border border-transparent hover:border-white/5">
                      <div className="flex-1 min-w-0">
                        <span className="text-sm text-white/90 break-words">{n.text}</span>
                      </div>
                      <button onClick={() => deleteNote(n.id)} className="opacity-0 group-hover:opacity-100 text-white/20 hover:text-red-400 p-1 flex-shrink-0">
                        <Trash2 size={12} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Todo List */}
            <div>
              <p className="text-[10px] uppercase tracking-widest text-white/40 mb-1">To-do List</p>
              <div className="flex flex-col gap-2">
                <div className="flex flex-col gap-2 mb-2 p-2 bg-white/5 border border-white/10 rounded-xl">
                  <input
                    type="text"
                    value={newTodo}
                    onChange={(e) => setNewTodo(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && addTodo()}
                    placeholder="New task..."
                    className="bg-transparent text-sm text-white placeholder-white/30 outline-none w-full"
                  />
                  <div className="flex items-center gap-2">
                    <input
                      type="datetime-local"
                      value={newDeadline}
                      onChange={(e) => setNewDeadline(e.target.value)}
                      className="bg-black/30 border border-white/10 rounded-lg text-xs text-white/70 p-1 w-full outline-none"
                    />
                    <button onClick={addTodo} className="bg-amber-500 text-black p-1.5 rounded-lg hover:bg-amber-400">
                      <Plus size={14} />
                    </button>
                  </div>
                </div>

                <div className="max-h-32 overflow-y-auto space-y-1 custom-scrollbar pr-1">
                  {todos.map(todo => (
                    <div key={todo.id} className="flex items-start gap-2 group p-1.5 hover:bg-white/5 rounded-lg">
                      <button onClick={() => toggleTodo(todo.id)} className={`mt-0.5 flex-shrink-0 ${todo.completed ? "text-amber-400" : "text-white/30 hover:text-white/50"}`}>
                        <CheckSquare size={14} />
                      </button>
                      <div className="flex-1 min-w-0 flex flex-col">
                        <span className={`text-sm break-words ${todo.completed ? "line-through text-white/30" : "text-white/90"}`}>
                          {todo.text}
                        </span>
                        {todo.deadline && (
                          <div className="mt-0.5">
                            <CountdownTimer deadline={todo.deadline} completed={todo.completed} />
                          </div>
                        )}
                      </div>
                      <button onClick={() => deleteTodo(todo.id)} className="opacity-0 group-hover:opacity-100 text-white/20 hover:text-red-400 p-1">
                        <Trash2 size={12} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}

function CountdownTimer({ deadline, completed }: { deadline: string; completed: boolean }) {
  const [timeLeft, setTimeLeft] = useState("");

  useEffect(() => {
    if (completed) {
      setTimeLeft("");
      return;
    }

    const target = new Date(deadline).getTime();
    
    const updateTimer = () => {
      const now = new Date().getTime();
      const diff = target - now;
      
      if (diff <= 0) {
        setTimeLeft("⚠️ Overdue");
      } else {
        const d = Math.floor(diff / (1000 * 60 * 60 * 24));
        const h = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        const m = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        const s = Math.floor((diff % (1000 * 60)) / 1000);
        let text = "🔥 ";
        if (d > 0) text += `${d}d `;
        if (h > 0 || d > 0) text += `${h}h `;
        text += `${m}m ${s}s left`;
        setTimeLeft(text);
      }
    };

    updateTimer(); // Initial call
    const timer = setInterval(updateTimer, 1000);
    return () => clearInterval(timer);
  }, [deadline, completed]);

  if (!timeLeft) return null;

  return (
    <span className={`text-[10px] font-mono ${timeLeft === "⚠️ Overdue" ? "text-red-400 font-bold" : "text-amber-400"}`}>
      {timeLeft}
    </span>
  );
}
