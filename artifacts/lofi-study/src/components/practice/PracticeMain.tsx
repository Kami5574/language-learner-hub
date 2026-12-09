import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Headphones, Mic, PenTool, ArrowLeft } from 'lucide-react';

import ListeningMode from './ListeningMode';
import SpeakingMode from './SpeakingMode';
import WritingMode from './WritingMode';

type PracticeMode = 'menu' | 'listening' | 'speaking' | 'writing';

export default function PracticeMain() {
  const [currentMode, setCurrentMode] = useState<PracticeMode>('menu');
  const [selectedLevel, setSelectedLevel] = useState<string>('ALL');

  const LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2", "ALL"];
  
  const renderContent = () => {
    switch (currentMode) {
      case 'listening':
        return <ListeningMode level={selectedLevel} />;
      case 'speaking':
        return <SpeakingMode level={selectedLevel} />;
      case 'writing':
        return <WritingMode level={selectedLevel} />;
      default:
        return null;
    }
  };

  if (currentMode !== 'menu') {
    return (
      <div className="w-full h-full flex flex-col">
        <div className="mb-4">
          <button
            onClick={() => setCurrentMode('menu')}
            className="flex items-center gap-2 text-white/50 hover:text-white transition-colors bg-white/5 hover:bg-white/10 px-4 py-2 rounded-xl backdrop-blur-md border border-white/10"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Practice Menu
          </button>
        </div>
        <div className="flex-1 flex items-center justify-center">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentMode}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="w-full"
            >
              {renderContent()}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    );
  }

  const modes = [
    {
      id: 'listening',
      title: 'Listening',
      description: 'Listen to the audio and choose or type the correct word.',
      icon: Headphones,
      color: 'text-sky-400',
      bg: 'bg-sky-500/10',
      border: 'border-sky-500/20',
      glow: 'bg-sky-500/20'
    },
    {
      id: 'speaking',
      title: 'Speaking',
      description: 'Listen to the pronunciation and repeat to get graded.',
      icon: Mic,
      color: 'text-amber-400',
      bg: 'bg-amber-500/10',
      border: 'border-amber-500/20',
      glow: 'bg-amber-500/20'
    },
    {
      id: 'writing',
      title: 'Writing',
      description: 'Write a full sentence using the given word and get AI feedback.',
      icon: PenTool,
      color: 'text-rose-400',
      bg: 'bg-rose-500/10',
      border: 'border-rose-500/20',
      glow: 'bg-rose-500/20'
    }
  ];

  return (
    <div className="w-full h-full flex flex-col items-center justify-center p-6">
      <div className="text-center mb-6">
        <h2 className="text-3xl font-bold text-white mb-3 tracking-tight">Practice Hub</h2>
        <p className="text-white/60">Choose a skill to focus on today.</p>
      </div>

      {/* Level Selection */}
      <div className="mb-10 w-full max-w-2xl bg-white/5 border border-white/10 rounded-2xl p-4 backdrop-blur-md">
        <h3 className="text-white/60 text-xs font-semibold uppercase tracking-wider mb-3 text-center">Select Difficulty Level</h3>
        <div className="flex flex-wrap justify-center gap-2">
          {LEVELS.map(lvl => (
            <button
              key={lvl}
              onClick={() => setSelectedLevel(lvl)}
              className={`px-4 py-1.5 rounded-full text-sm font-semibold transition-all border ${
                selectedLevel === lvl 
                  ? "bg-amber-500/20 border-amber-500/50 text-amber-300" 
                  : "bg-black/20 border-white/10 text-white/50 hover:bg-white/10 hover:text-white"
              }`}
            >
              {lvl === "ALL" ? "All Levels" : lvl}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full max-w-4xl">
        {modes.map((mode) => {
          const Icon = mode.icon;
          return (
            <button
              key={mode.id}
              onClick={() => setCurrentMode(mode.id as PracticeMode)}
              className={`relative group overflow-hidden rounded-3xl p-6 text-left transition-all hover:scale-[1.02] border backdrop-blur-xl ${mode.bg} ${mode.border}`}
            >
              <div className={`absolute -right-10 -top-10 w-32 h-32 rounded-full blur-3xl opacity-0 group-hover:opacity-100 transition-opacity ${mode.glow}`} />
              <div className="relative z-10 flex flex-col h-full">
                <div className={`p-4 rounded-2xl w-fit mb-6 ${mode.bg} border ${mode.border}`}>
                  <Icon className={`w-8 h-8 ${mode.color}`} />
                </div>
                <h3 className="text-xl font-bold text-white mb-2">{mode.title}</h3>
                <p className="text-white/50 text-sm leading-relaxed">{mode.description}</p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
