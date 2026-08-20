import React from 'react';
import { motion } from 'motion/react';
import { BoardTheme, OverlayMode } from './GameBoard';
import {
  Settings,
  Volume2,
  VolumeX,
  Palette,
  Eye,
  Clock,
  Sparkles,
  Zap,
  X,
  RefreshCw,
} from 'lucide-react';
import { soundFx } from '../engine/sound';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  soundEnabled: boolean;
  onToggleSound: (enabled: boolean) => void;
  theme: BoardTheme;
  onSelectTheme: (t: BoardTheme) => void;
  overlayMode: OverlayMode;
  onSelectOverlay: (m: OverlayMode) => void;
  aiDelay: number;
  onSelectAiDelay: (delay: number) => void;
  continuousLearning: boolean;
  onToggleContinuousLearning: (val: boolean) => void;
  showBestHint: boolean;
  onToggleBestHint: (val: boolean) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  soundEnabled,
  onToggleSound,
  theme,
  onSelectTheme,
  overlayMode,
  onSelectOverlay,
  aiDelay,
  onSelectAiDelay,
  continuousLearning,
  onToggleContinuousLearning,
  showBestHint,
  onToggleBestHint,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
      <motion.div
        initial={{ scale: 0.94, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.94, opacity: 0 }}
        className="w-full max-w-lg bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
      >
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400">
              <Settings className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-white">
                Game & Engine Settings
              </h2>
              <p className="text-xs text-slate-400">
                Customize visuals, RL overlays, audio feedback, and learning behavior.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-4 text-xs">
          {/* Sound & Audio */}
          <div className="p-3.5 bg-slate-950/40 rounded-xl border border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              {soundEnabled ? (
                <Volume2 className="w-4 h-4 text-cyan-400" />
              ) : (
                <VolumeX className="w-4 h-4 text-slate-500" />
              )}
              <div>
                <div className="font-bold text-white">Web Audio Synthesizer</div>
                <div className="text-[11px] text-slate-400">Crisp dynamic pitch sound effects</div>
              </div>
            </div>
            <button
              onClick={() => {
                const next = !soundEnabled;
                onToggleSound(next);
                soundFx.enabled = next;
                if (next) soundFx.playClick();
              }}
              className={`px-3 py-1.5 rounded-lg font-bold transition-all ${
                soundEnabled
                  ? 'bg-cyan-500 text-slate-950 shadow-sm'
                  : 'bg-slate-800 text-slate-400'
              }`}
            >
              {soundEnabled ? 'Enabled' : 'Muted'}
            </button>
          </div>

          {/* Board Theme */}
          <div className="p-3.5 bg-slate-950/40 rounded-xl border border-slate-800 space-y-2.5">
            <div className="flex items-center gap-2">
              <Palette className="w-4 h-4 text-purple-400" />
              <span className="font-bold text-white">Board Aesthetic Theme</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  { id: 'slate', name: 'Slate Dark (Modern)', desc: 'Cyan & Rose on Slate' },
                  { id: 'cyberpunk', name: 'Cyberpunk Neon', desc: 'Glow Magenta & Blue' },
                  { id: 'emerald', name: 'Emerald Classic', desc: 'Tactical Board Green' },
                  { id: 'minimal', name: 'Minimal Light', desc: 'Clean High Contrast' },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  onClick={() => {
                    onSelectTheme(t.id);
                    soundFx.playClick();
                  }}
                  className={`p-2.5 rounded-xl border text-left transition-all ${
                    theme === t.id
                      ? 'bg-cyan-500/10 border-cyan-400 text-white'
                      : 'bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  <div className="font-bold">{t.name}</div>
                  <div className="text-[10px] text-slate-400">{t.desc}</div>
                </button>
              ))}
            </div>
          </div>

          {/* RL Overlay Mode */}
          <div className="p-3.5 bg-slate-950/40 rounded-xl border border-slate-800 space-y-2.5">
            <div className="flex items-center gap-2">
              <Eye className="w-4 h-4 text-cyan-400" />
              <span className="font-bold text-white">Live Board RL Overlay</span>
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {(
                [
                  { id: 'q_value', label: 'Q-Value' },
                  { id: 'probability', label: 'Prob %' },
                  { id: 'heatmap', label: 'Heatmap' },
                  { id: 'none', label: 'Clean' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  onClick={() => {
                    onSelectOverlay(m.id);
                    soundFx.playClick();
                  }}
                  className={`py-2 px-1 rounded-lg text-center font-bold border transition-all ${
                    overlayMode === m.id
                      ? 'bg-cyan-500 text-slate-950 border-cyan-400 shadow-sm'
                      : 'bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {/* AI Move Delay */}
          <div className="p-3.5 bg-slate-950/40 rounded-xl border border-slate-800 space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-amber-400" />
                <span className="font-bold text-white">AI Response Pace</span>
              </div>
              <span className="font-mono text-cyan-400">{aiDelay} ms</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {[
                { delay: 50, label: 'Instant (50ms)' },
                { delay: 350, label: 'Natural (350ms)' },
                { delay: 700, label: 'Deliberate (700ms)' },
              ].map((d) => (
                <button
                  key={d.delay}
                  onClick={() => {
                    onSelectAiDelay(d.delay);
                    soundFx.playClick();
                  }}
                  className={`py-1.5 rounded-lg border text-center font-semibold transition-all ${
                    aiDelay === d.delay
                      ? 'bg-cyan-500/20 border-cyan-400 text-cyan-300'
                      : 'bg-slate-900 border-slate-800 text-slate-400 hover:bg-slate-800'
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>

          {/* Continuous Online Learning Toggle */}
          <div className="p-3.5 bg-slate-950/40 rounded-xl border border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <RefreshCw className={`w-4 h-4 ${continuousLearning ? 'text-cyan-400' : 'text-slate-500'}`} />
              <div>
                <div className="font-bold text-white">Continuous Online Learning</div>
                <div className="text-[11px] text-slate-400">
                  AI updates Q-table weights directly from human match results
                </div>
              </div>
            </div>
            <button
              onClick={() => {
                onToggleContinuousLearning(!continuousLearning);
                soundFx.playClick();
              }}
              className={`px-3 py-1.5 rounded-lg font-bold transition-all ${
                continuousLearning
                  ? 'bg-cyan-500 text-slate-950'
                  : 'bg-slate-800 text-slate-400'
              }`}
            >
              {continuousLearning ? 'ON' : 'OFF'}
            </button>
          </div>

          {/* Best Hint Assist Toggle */}
          <div className="p-3.5 bg-slate-950/40 rounded-xl border border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Sparkles className="w-4 h-4 text-amber-400" />
              <div>
                <div className="font-bold text-white">Best Move Recommendation</div>
                <div className="text-[11px] text-slate-400">
                  Highlight the optimal RL action on the board
                </div>
              </div>
            </div>
            <button
              onClick={() => {
                onToggleBestHint(!showBestHint);
                soundFx.playClick();
              }}
              className={`px-3 py-1.5 rounded-lg font-bold transition-all ${
                showBestHint ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-400'
              }`}
            >
              {showBestHint ? 'ON' : 'OFF'}
            </button>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-950/60 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold"
          >
            Save & Close
          </button>
        </div>
      </motion.div>
    </div>
  );
};
